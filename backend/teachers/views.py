from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsChefDepartement
from candidates.views import departement_du_chef, lire_fichier

from .models import Enseignant
from .serializers import EnseignantSerializer

TAILLE_MAX = 2 * 1024 * 1024  # 2 Mo (ENF-07)
COLONNES_OBLIGATOIRES = ['nom', 'prenom', 'email']


class EnseignantListView(ListAPIView):
    serializer_class = EnseignantSerializer
    permission_classes = [IsChefDepartement]

    def get_queryset(self):
        departement = departement_du_chef(self.request.user)
        if departement is None:
            return Enseignant.objects.none()
        return Enseignant.objects.filter(departement=departement)


class ImportEnseignantsView(APIView):
    permission_classes = [IsChefDepartement]
    parser_classes = [MultiPartParser]

    def post(self, request):
        departement = departement_du_chef(request.user)
        if departement is None:
            return Response(
                {'detail': "Aucun département ne vous est attribué. Contactez l'administrateur."},
                status=status.HTTP_403_FORBIDDEN,
            )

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
                {'detail': 'Aucun enseignant dans le fichier.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        erreurs = []
        a_traiter = []
        vus = set()

        for numero, d in lignes:
            nom = str(d.get('nom') or '').strip()
            prenom = str(d.get('prenom') or '').strip()
            email = str(d.get('email') or '').strip().lower()
            grade = str(d.get('grade') or '').strip()
            telephone = str(d.get('telephone') or '').strip()

            if not (nom and prenom and email):
                erreurs.append({'ligne': numero, 'message': 'Champ obligatoire manquant (nom, prénom ou email).'})
                continue
            try:
                validate_email(email)
            except ValidationError:
                erreurs.append({'ligne': numero, 'message': 'Adresse email invalide.'})
                continue
            if len(grade) > 50 or len(telephone) > 30:
                erreurs.append({'ligne': numero, 'message': 'Grade ou téléphone trop long.'})
                continue
            if email in vus:
                erreurs.append({'ligne': numero, 'message': 'Email en double dans le fichier.'})
                continue
            vus.add(email)

            existant = (
                Enseignant.objects.select_related('utilisateur')
                .filter(email__iexact=email)
                .first()
            )
            if existant and existant.departement_id != departement.id:
                erreurs.append({'ligne': numero, 'message': 'Email déjà enregistré dans un autre département.'})
                continue
            if existant is None and User.objects.filter(email__iexact=email).exists():
                erreurs.append({'ligne': numero, 'message': 'Un compte existe déjà avec cet email.'})
                continue

            a_traiter.append((existant, nom, prenom, email, grade, telephone))

        if erreurs:
            return Response(
                {
                    'detail': "Import annulé : aucun enseignant n'a été enregistré. Corrigez le fichier puis réessayez.",
                    'erreurs': erreurs[:50],
                    'total_erreurs': len(erreurs),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        crees = mis_a_jour = reactives = inchanges = 0
        with transaction.atomic():
            for existant, nom, prenom, email, grade, telephone in a_traiter:
                if existant is None:
                    Enseignant.objects.create(
                        nom=nom,
                        prenom=prenom,
                        email=email,
                        grade=grade,
                        telephone=telephone,
                        departement=departement,
                    )
                    crees += 1
                elif existant.retire:
                    existant.nom = nom
                    existant.prenom = prenom
                    existant.grade = grade
                    existant.telephone = telephone
                    existant.retire = False
                    existant.save()
                    if existant.utilisateur_id is not None:
                        existant.utilisateur.is_active = True
                        existant.utilisateur.save(update_fields=['is_active'])
                    reactives += 1
                elif existant.utilisateur_id is not None:
                    inchanges += 1  # compte déjà activé : on ne modifie rien
                else:
                    existant.nom = nom
                    existant.prenom = prenom
                    existant.grade = grade
                    existant.telephone = telephone
                    existant.save()
                    mis_a_jour += 1

        return Response(
            {
                'crees': crees,
                'mis_a_jour': mis_a_jour,
                'reactives': reactives,
                'inchanges': inchanges,
            }
        )


class RetirerEnseignantView(APIView):
    """Retire (ou réactive) un enseignant de la liste du département."""

    permission_classes = [IsChefDepartement]

    def post(self, request, pk, retirer):
        departement = departement_du_chef(request.user)
        enseignant = None
        if departement is not None:
            enseignant = (
                Enseignant.objects.select_related('utilisateur')
                .filter(pk=pk, departement=departement)
                .first()
            )
        if enseignant is None:
            return Response(
                {'detail': 'Enseignant introuvable.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if retirer:
            if enseignant.utilisateur_id is None:
                enseignant.delete()  # pas de compte : rien à conserver
                return Response({'detail': 'Fiche supprimée.'})
            enseignant.retire = True
            enseignant.save(update_fields=['retire'])
            enseignant.utilisateur.is_active = False  # RB-03
            enseignant.utilisateur.save(update_fields=['is_active'])
            return Response({'detail': 'Compte désactivé.'})

        enseignant.retire = False
        enseignant.save(update_fields=['retire'])
        if enseignant.utilisateur_id is not None:
            enseignant.utilisateur.is_active = True
            enseignant.utilisateur.save(update_fields=['is_active'])
        return Response({'detail': 'Enseignant réactivé.'})