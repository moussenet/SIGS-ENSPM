import re
from datetime import date

from django.contrib.auth.password_validation import validate_password
from django.core import signing
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from accounts.models import Role, User

from .models import Candidat

SALT = 'activation-etudiant'
VALIDITE_SECONDES = 15 * 60
MESSAGE_GENERIQUE = 'Informations incorrectes, ou compte déjà activé.'
PSEUDO_RE = re.compile(r'^[\w.-]{3,30}$')


def erreur_generique():
    return Response(
        {'detail': MESSAGE_GENERIQUE}, status=status.HTTP_400_BAD_REQUEST
    )


def lire_date_naissance(texte):
    """Retourne (date, message_erreur)."""
    try:
        valeur = date.fromisoformat(str(texte).strip())
    except ValueError:
        return None, 'Date de naissance invalide.'
    if valeur >= date.today() or valeur.year < 1950:
        return None, 'Date de naissance invalide.'
    return valeur, None


class ActivationBase(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'activation'


class VerifierMatriculeView(ActivationBase):
    """Étape 1 : le matricule seul."""

    def post(self, request):
        matricule = str(request.data.get('matricule', '')).strip().upper()

        candidat = (
            Candidat.objects.select_related('filiere')
            .filter(matricule=matricule, retire=False, utilisateur__isnull=True)
            .first()
        )
        if candidat is None:
            return erreur_generique()

        jeton = signing.dumps({'candidat': candidat.id}, salt=SALT)
        return Response(
            {
                'jeton': jeton,
                'nom': candidat.nom,
                'prenom': candidat.prenom,
                'filiere': candidat.filiere.nom,
                'niveau': candidat.niveau,
            }
        )


class CreerCompteView(ActivationBase):
    """Étape 2 : email, pseudo, date de naissance et mot de passe."""

    def post(self, request):
        try:
            donnees = signing.loads(
                request.data.get('jeton', ''),
                salt=SALT,
                max_age=VALIDITE_SECONDES,
            )
        except signing.SignatureExpired:
            return Response(
                {'detail': 'La vérification a expiré. Recommencez depuis le début.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except signing.BadSignature:
            return erreur_generique()

        email = str(request.data.get('email', '')).strip().lower()
        pseudo = str(request.data.get('pseudo', '')).strip()
        password = request.data.get('password', '')
        confirmation = request.data.get('password2', '')

        with transaction.atomic():
            candidat = (
                Candidat.objects.select_for_update()
                .filter(
                    id=donnees['candidat'], retire=False, utilisateur__isnull=True
                )
                .first()
            )
            if candidat is None:
                return erreur_generique()

            erreurs = {}

            try:
                validate_email(email)
            except ValidationError:
                erreurs['email'] = ['Adresse email invalide.']
            else:
                if User.objects.filter(email__iexact=email).exists():
                    erreurs['email'] = ['Cette adresse email est déjà utilisée.']

            if not PSEUDO_RE.match(pseudo):
                erreurs['pseudo'] = [
                    'Pseudo invalide : 3 à 30 caractères (lettres, chiffres, point, tiret, souligné).'
                ]
            elif User.objects.filter(pseudo__iexact=pseudo).exists():
                erreurs['pseudo'] = ['Ce pseudo est déjà pris.']

            naissance, message_date = lire_date_naissance(
                request.data.get('date_naissance', '')
            )
            if message_date:
                erreurs['date_naissance'] = [message_date]

            if password != confirmation:
                erreurs['password2'] = ['Les deux mots de passe ne correspondent pas.']
            else:
                essai = User(
                    email=email,
                    first_name=candidat.prenom,
                    last_name=candidat.nom,
                )
                try:
                    validate_password(password, essai)
                except ValidationError as e:
                    erreurs['password'] = list(e.messages)

            if erreurs:
                return Response(erreurs, status=status.HTTP_400_BAD_REQUEST)

            utilisateur = User.objects.create_user(
                email=email,
                password=password,
                first_name=candidat.prenom,
                last_name=candidat.nom,
                pseudo=pseudo,
                role=Role.ETUDIANT,
            )
            candidat.utilisateur = utilisateur
            candidat.date_naissance = naissance
            candidat.save(update_fields=['utilisateur', 'date_naissance'])

        return Response({'detail': 'Compte créé.'}, status=status.HTTP_201_CREATED)