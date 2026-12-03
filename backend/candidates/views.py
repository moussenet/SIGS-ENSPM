import csv
import io
import unicodedata

from django.db import transaction
from openpyxl import load_workbook
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsChefDepartement

from .models import Candidat
from .serializers import CandidatSerializer
from django.contrib.auth import get_user_model
from rest_framework.permissions import AllowAny

TAILLE_MAX = 2 * 1024 * 1024  # 2 Mo (ENF-07)
COLONNES_OBLIGATOIRES = ['matricule', 'nom', 'prenom', 'filiere', 'niveau']


def departement_du_chef(user):
    return user.departements_diriges.first()


def normaliser(texte):
    texte = unicodedata.normalize('NFKD', str(texte or ''))
    texte = ''.join(c for c in texte if not unicodedata.combining(c))
    return texte.strip().lower()


def lire_fichier(fichier):
    """Retourne (entete, lignes) ; chaque ligne est (numero, dict)."""
    nom = fichier.name.lower()

    if nom.endswith('.csv'):
        contenu = fichier.read()
        try:
            texte = contenu.decode('utf-8-sig')
        except UnicodeDecodeError:
            texte = contenu.decode('cp1252')
        premiere = texte.splitlines()[0] if texte else ''
        separateur = ';' if ';' in premiere else ','
        brut = list(csv.reader(io.StringIO(texte), delimiter=separateur))
    elif nom.endswith('.xlsx'):
        classeur = load_workbook(fichier, read_only=True, data_only=True)
        brut = [list(ligne) for ligne in classeur.active.iter_rows(values_only=True)]
    else:
        raise ValueError(
            'Format non pris en charge : utilisez un fichier .xlsx ou .csv.'
        )

    if not brut:
        raise ValueError('Le fichier est vide.')

    entete = [normaliser(c) for c in brut[0]]
    lignes = []
    for numero, valeurs in enumerate(brut[1:], start=2):
        if not any(str(v or '').strip() for v in valeurs):
            continue
        lignes.append((numero, dict(zip(entete, valeurs))))
    return entete, lignes


class CandidatListView(ListAPIView):
    serializer_class = CandidatSerializer
    permission_classes = [IsChefDepartement]

    def get_queryset(self):
        departement = departement_du_chef(self.request.user)
        if departement is None:
            return Candidat.objects.none()
        return Candidat.objects.filter(
            filiere__departement=departement
        ).select_related('filiere')


class ImportCandidatsView(APIView):
    permission_classes = [IsChefDepartement]
    parser_classes = [MultiPartParser]

    def post(self, request):
        departement = departement_du_chef(request.user)
        if departement is None:
            return Response(
                {'detail': "Aucun département ne vous est attribué. Contactez l'administrateur."},
                status=status.HTTP_403_FORBIDDEN,
            )

        apercu = request.data.get('apercu') == 'true'
        synchroniser = request.data.get('synchroniser') == 'true'

        fichier = request.FILES.get('fichier')
        if fichier is None:
            return Response(
                {'detail': 'Aucun fichier envoyé.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if fichier.size > TAILLE_MAX:
            return Response(
                {'detail': 'Fichier trop volumineux (2 Mo maximum).'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            entete, lignes = lire_fichier(fichier)
        except ValueError as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response(
                {'detail': 'Fichier illisible.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        manquantes = [c for c in COLONNES_OBLIGATOIRES if c not in entete]
        if manquantes:
            return Response(
                {'detail': 'Colonnes manquantes : ' + ', '.join(manquantes)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not lignes:
            return Response(
                {'detail': 'Aucun étudiant dans le fichier.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        filieres = {f.code.upper(): f for f in departement.filieres.all()}
        erreurs = []
        a_traiter = []
        vus = set()

        for numero, d in lignes:
            matricule = str(d.get('matricule') or '').strip().upper()
            nom = str(d.get('nom') or '').strip()
            prenom = str(d.get('prenom') or '').strip()
            niveau = str(d.get('niveau') or '').strip()
            code = str(d.get('filiere') or '').strip().upper()

            if not (matricule and nom and prenom and niveau and code):
                erreurs.append({'ligne': numero, 'message': 'Champ obligatoire manquant.'})
                continue
            if len(matricule) > 20:
                erreurs.append({'ligne': numero, 'message': 'Matricule trop long (20 caractères maximum).'})
                continue
            if matricule in vus:
                erreurs.append({'ligne': numero, 'message': 'Matricule en double dans le fichier.'})
                continue
            vus.add(matricule)

            filiere = filieres.get(code)
            if filiere is None:
                erreurs.append({'ligne': numero, 'message': f'Filière « {code} » inconnue dans votre département.'})
                continue

            existant = (
                Candidat.objects.select_related('filiere', 'utilisateur')
                .filter(matricule=matricule)
                .first()
            )
            if existant and existant.filiere.departement_id != departement.id:
                erreurs.append({'ligne': numero, 'message': 'Matricule déjà enregistré dans un autre département.'})
                continue

            a_traiter.append((existant, matricule, nom, prenom, niveau, filiere))

        if erreurs:
            return Response(
                {
                    'detail': "Import annulé : aucun étudiant n'a été enregistré. Corrigez le fichier puis réessayez.",
                    'erreurs': erreurs[:50],
                    'total_erreurs': len(erreurs),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Classement de chaque ligne du fichier
        a_creer, a_mettre_a_jour, a_reactiver, inchanges = [], [], [], 0
        for ligne in a_traiter:
            existant = ligne[0]
            if existant is None:
                a_creer.append(ligne)
            elif existant.retire:
                a_reactiver.append(ligne)
            elif existant.utilisateur_id is not None:
                inchanges += 1  # compte déjà activé : on ne modifie rien
            else:
                a_mettre_a_jour.append(ligne)

        # Étudiants actuellement dans la liste mais absents du fichier
        total_actifs = Candidat.objects.filter(
            filiere__departement=departement, retire=False
        ).count()
        absents = []
        if synchroniser:
            absents = list(
                Candidat.objects.filter(
                    filiere__departement=departement, retire=False
                )
                .exclude(matricule__in=vus)
                .select_related('utilisateur')
            )
        a_supprimer = [c for c in absents if c.utilisateur_id is None]
        a_desactiver = [c for c in absents if c.utilisateur_id is not None]

        resume = {
            'crees': len(a_creer),
            'mis_a_jour': len(a_mettre_a_jour),
            'reactives': len(a_reactiver),
            'inchanges': inchanges,
            'fiches_supprimees': len(a_supprimer),
            'comptes_desactives': len(a_desactiver),
            'synchroniser': synchroniser,
            'alerte': total_actifs > 0 and len(absents) * 2 > total_actifs,
            'exemples_retires': [
                f'{c.matricule} - {c.nom} {c.prenom}' for c in absents[:10]
            ],
        }

        if apercu:
            return Response({'apercu': True, **resume})

        with transaction.atomic():
            for _, matricule, nom, prenom, niveau, filiere in a_creer:
                Candidat.objects.create(
                    matricule=matricule,
                    nom=nom,
                    prenom=prenom,
                    niveau=niveau,
                    filiere=filiere,
                )

            for existant, _, nom, prenom, niveau, filiere in a_mettre_a_jour:
                existant.nom = nom
                existant.prenom = prenom
                existant.niveau = niveau
                existant.filiere = filiere
                existant.save()

            for existant, _, nom, prenom, niveau, filiere in a_reactiver:
                existant.nom = nom
                existant.prenom = prenom
                existant.niveau = niveau
                existant.filiere = filiere
                existant.retire = False
                existant.save()
                if existant.utilisateur_id is not None:
                    existant.utilisateur.is_active = True
                    existant.utilisateur.save(update_fields=['is_active'])

            for candidat in a_supprimer:
                candidat.delete()

            for candidat in a_desactiver:
                candidat.retire = True
                candidat.save(update_fields=['retire'])
                candidat.utilisateur.is_active = False
                candidat.utilisateur.save(update_fields=['is_active'])

        return Response({'apercu': False, **resume})

def _candidat_activable(matricule):
    matricule = str(matricule or '').strip().upper()
    return Candidat.objects.select_related('utilisateur').filter(
        matricule=matricule, retire=False
    ).first()


class ActivationVerifierView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        candidat = _candidat_activable(request.data.get('matricule'))
        if candidat is None:
            return Response(
                {'detail': 'Matricule introuvable. Contactez votre chef de département.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        if candidat.utilisateur_id:
            return Response(
                {'detail': 'Un compte existe déjà pour ce matricule.'},
                status=status.HTTP_409_CONFLICT,
            )
        return Response({
            'matricule': candidat.matricule,
            'nom': candidat.nom,
            'prenom': candidat.prenom,
        })


class ActivationCreerView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        candidat = _candidat_activable(request.data.get('matricule'))
        email = str(request.data.get('email') or '').strip().lower()
        password = request.data.get('password') or ''

        if candidat is None:
            return Response({'detail': 'Matricule introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if candidat.utilisateur_id:
            return Response({'detail': 'Un compte existe déjà pour ce matricule.'}, status=status.HTTP_409_CONFLICT)
        if not email or len(password) < 8:
            return Response(
                {'detail': 'Email requis et mot de passe de 8 caractères minimum.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        User = get_user_model()
        if User.objects.filter(email__iexact=email).exists():
            return Response({'detail': 'Cet email est déjà utilisé.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            user = User.objects.create_user(
                email=email,
                password=password,
                first_name=candidat.prenom,
                last_name=candidat.nom,
                role='ETUDIANT',   # à adapter à vos valeurs de rôle
            )
            candidat.utilisateur = user
            candidat.save(update_fields=['utilisateur'])

        return Response({'detail': 'Compte créé. Vous pouvez vous connecter.'}, status=status.HTTP_201_CREATED)