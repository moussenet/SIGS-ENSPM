from django.contrib.auth.password_validation import validate_password
from django.core import signing
from django.core.exceptions import ValidationError
from django.db import transaction
from rest_framework import status
from rest_framework.response import Response

from accounts.models import Role, User
from candidates.activation import (
    PSEUDO_RE,
    VALIDITE_SECONDES,
    ActivationBase,
    erreur_generique,
)

from .models import Enseignant

SALT = 'activation-enseignant'


class VerifierEmailView(ActivationBase):
    """Étape 1 : l'email figurant dans la liste du département."""

    def post(self, request):
        email = str(request.data.get('email', '')).strip().lower()

        enseignant = (
            Enseignant.objects.select_related('departement')
            .filter(email__iexact=email, retire=False, utilisateur__isnull=True)
            .first()
        )
        if enseignant is None or User.objects.filter(
            email__iexact=enseignant.email
        ).exists():
            return erreur_generique()

        jeton = signing.dumps({'enseignant': enseignant.id}, salt=SALT)
        return Response(
            {
                'jeton': jeton,
                'nom': enseignant.nom,
                'prenom': enseignant.prenom,
                'email': enseignant.email,
                'grade': enseignant.grade,
                'departement': enseignant.departement.nom,
            }
        )


class CreerCompteEnseignantView(ActivationBase):
    """Étape 2 : pseudo et mot de passe ; identité et email viennent de la liste."""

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

        pseudo = str(request.data.get('pseudo', '')).strip()
        password = request.data.get('password', '')
        confirmation = request.data.get('password2', '')

        with transaction.atomic():
            enseignant = (
                Enseignant.objects.select_for_update()
                .filter(
                    id=donnees['enseignant'],
                    retire=False,
                    utilisateur__isnull=True,
                )
                .first()
            )
            if enseignant is None or User.objects.filter(
                email__iexact=enseignant.email
            ).exists():
                return erreur_generique()

            erreurs = {}

            if not PSEUDO_RE.match(pseudo):
                erreurs['pseudo'] = [
                    'Pseudo invalide : 3 à 30 caractères (lettres, chiffres, point, tiret, souligné).'
                ]
            elif User.objects.filter(pseudo__iexact=pseudo).exists():
                erreurs['pseudo'] = ['Ce pseudo est déjà pris.']

            if password != confirmation:
                erreurs['password2'] = ['Les deux mots de passe ne correspondent pas.']
            else:
                essai = User(
                    email=enseignant.email,
                    first_name=enseignant.prenom,
                    last_name=enseignant.nom,
                )
                try:
                    validate_password(password, essai)
                except ValidationError as e:
                    erreurs['password'] = list(e.messages)

            if erreurs:
                return Response(erreurs, status=status.HTTP_400_BAD_REQUEST)

            utilisateur = User.objects.create_user(
                email=enseignant.email,
                password=password,
                first_name=enseignant.prenom,
                last_name=enseignant.nom,
                pseudo=pseudo,
                role=Role.ENSEIGNANT,
            )
            enseignant.utilisateur = utilisateur
            enseignant.save(update_fields=['utilisateur'])

        return Response({'detail': 'Compte créé.'}, status=status.HTTP_201_CREATED)