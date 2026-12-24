import re

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Role
from accounts.permissions import IsChefDepartement
from candidates.views import departement_du_chef

from .models import Competence, Disponibilite, Enseignant
from .serializers import DisponibiliteSerializer, EnseignantSerializer

MAX_COMPETENCES = 15


def erreur(message, code=status.HTTP_400_BAD_REQUEST):
    return Response({'detail': message}, status=code)


def enseignant_connecte(user):
    """La fiche enseignant de l'utilisateur connecté, ou None."""
    if user.role == Role.ENSEIGNANT:
        return getattr(user, 'enseignant', None)
    return None


class CompetencesView(APIView):
    """Le chef de département définit les compétences d'un enseignant (RB-13)."""

    permission_classes = [IsChefDepartement]

    def post(self, request, pk):
        departement = departement_du_chef(request.user)
        enseignant = None
        if departement is not None:
            enseignant = Enseignant.objects.filter(
                pk=pk, departement=departement
            ).first()
        if enseignant is None:
            return erreur('Enseignant introuvable.', status.HTTP_404_NOT_FOUND)

        brut = request.data.get('competences', [])
        if isinstance(brut, str):
            brut = brut.split(',')
        if not isinstance(brut, list):
            return erreur('Format de compétences invalide.')

        libelles = []
        for element in brut:
            libelle = re.sub(r'\s+', ' ', str(element)).strip()
            if not libelle:
                continue
            if len(libelle) > 100:
                return erreur('Une compétence est trop longue (100 caractères maximum).')
            if libelle.lower() not in [x.lower() for x in libelles]:
                libelles.append(libelle)

        if len(libelles) > MAX_COMPETENCES:
            return erreur(f'{MAX_COMPETENCES} compétences maximum par enseignant.')

        objets = []
        for libelle in libelles:
            competence = Competence.objects.filter(libelle__iexact=libelle).first()
            if competence is None:
                competence = Competence.objects.create(libelle=libelle)
            objets.append(competence)
        enseignant.competences.set(objets)

        return Response(EnseignantSerializer(enseignant).data)


class DisponibiliteListeView(APIView):
    """Enseignant : les siennes. Chef de département : celles de son département."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        enseignant = enseignant_connecte(user)

        if enseignant is not None:
            qs = Disponibilite.objects.filter(enseignant=enseignant)
        elif user.role == Role.CHEF_DEPARTEMENT:
            departement = departement_du_chef(user)
            if departement is None:
                return Response([])
            qs = Disponibilite.objects.filter(enseignant__departement=departement)
        else:
            return erreur('Accès refusé.', status.HTTP_403_FORBIDDEN)

        qs = qs.select_related('enseignant')
        return Response(DisponibiliteSerializer(qs, many=True).data)

    def post(self, request):
        enseignant = enseignant_connecte(request.user)
        if enseignant is None:
            return erreur(
                'Réservé aux enseignants disposant d\'un compte activé.',
                status.HTTP_403_FORBIDDEN,
            )

        serializer = DisponibiliteSerializer(
            data=request.data, context={'enseignant': enseignant}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(enseignant=enseignant)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class DisponibiliteDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        enseignant = enseignant_connecte(request.user)
        if enseignant is None:
            return erreur('Accès refusé.', status.HTTP_403_FORBIDDEN)

        dispo = Disponibilite.objects.filter(pk=pk, enseignant=enseignant).first()
        if dispo is None:
            return erreur('Disponibilité introuvable.', status.HTTP_404_NOT_FOUND)

        dispo.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)