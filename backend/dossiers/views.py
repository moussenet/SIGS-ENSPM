import hashlib
import os

from django.db import transaction
from django.http import FileResponse
from django.utils import timezone
from rest_framework import status
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsEtudiant

from .models import Document, Dossier, StatutDossier, TypeDocument
from .services import campagne_ouverte, construire_reponse, verifier_conformite

TAILLE_MAX = 20 * 1024 * 1024  # 20 Mo (ENF-07)


def erreur(message, code=status.HTTP_400_BAD_REQUEST):
    return Response({'detail': message}, status=code)


def dossier_modifiable(candidat):
    """Retourne (campagne, dossier, message_erreur)."""
    campagne = campagne_ouverte(candidat)
    if campagne is None:
        return (
            None,
            None,
            "Aucune campagne de soutenance n'est ouverte pour votre département.",
        )
    dossier = Dossier.objects.filter(candidat=candidat, campagne=campagne).first()
    if dossier is not None and dossier.statut == StatutDossier.CONFORME:
        return (
            campagne,
            dossier,
            'Votre dossier est conforme : il ne peut plus être modifié.',
        )
    return campagne, dossier, None


class DossierMoiView(APIView):
    permission_classes = [IsEtudiant]

    def get(self, request):
        return Response(construire_reponse(request.user.candidat))

    def put(self, request):
        candidat = request.user.candidat
        campagne, dossier, message = dossier_modifiable(candidat)
        if message:
            return erreur(message)

        titre = str(request.data.get('titre', '')).strip()
        description = str(request.data.get('description', '')).strip()
        if len(titre) > 300:
            return erreur('Le titre est trop long (300 caractères maximum).')

        if dossier is None:
            dossier = Dossier(candidat=candidat, campagne=campagne)
        dossier.titre = titre
        dossier.description = description
        dossier.save()

        return Response(construire_reponse(candidat))


class DepotDocumentView(APIView):
    permission_classes = [IsEtudiant]
    parser_classes = [MultiPartParser]

    def post(self, request):
        candidat = request.user.candidat
        campagne, dossier, message = dossier_modifiable(candidat)
        if message:
            return erreur(message)

        fichier = request.FILES.get('fichier')
        if fichier is None:
            return erreur('Aucun fichier envoyé.')

        nom = os.path.basename(fichier.name)
        if not nom.lower().endswith('.pdf'):
            return erreur('Le mémoire doit être un fichier PDF.')
        if fichier.size == 0:
            return erreur('Le fichier est vide.')
        if fichier.size > TAILLE_MAX:
            return erreur('Fichier trop volumineux (20 Mo maximum).')

        # Contrôle du contenu réel : un vrai PDF commence par %PDF-
        entete = fichier.read(5)
        fichier.seek(0)
        if entete != b'%PDF-':
            return erreur("Ce fichier n'est pas un PDF valide.")

        empreinte = hashlib.sha256()
        for morceau in fichier.chunks():
            empreinte.update(morceau)

        with transaction.atomic():
            if dossier is None:
                dossier = Dossier.objects.create(candidat=candidat, campagne=campagne)
            for ancien in dossier.documents.filter(type=TypeDocument.MEMOIRE):
                ancien.fichier.delete(save=False)
                ancien.delete()
            Document.objects.create(
                dossier=dossier,
                type=TypeDocument.MEMOIRE,
                fichier=fichier,
                nom_original=nom[:255],
                taille_octets=fichier.size,
                sha256=empreinte.hexdigest(),
            )

        return Response(construire_reponse(candidat), status=status.HTTP_201_CREATED)


class SoumettreView(APIView):
    permission_classes = [IsEtudiant]

    def post(self, request):
        candidat = request.user.candidat
        campagne, dossier, message = dossier_modifiable(candidat)
        if message:
            return erreur(message)

        if dossier is None:
            dossier = Dossier.objects.create(candidat=candidat, campagne=campagne)

        motifs = verifier_conformite(dossier)
        dossier.date_soumission = timezone.now()
        if motifs:
            dossier.statut = StatutDossier.REJETE_INCOMPLET
            dossier.motif_rejet = '\n'.join(motifs)
        else:
            dossier.statut = StatutDossier.CONFORME
            dossier.motif_rejet = ''
        dossier.save()

        return Response(construire_reponse(candidat))


class TelechargerDocumentView(APIView):
    permission_classes = [IsEtudiant]

    def get(self, request, pk):
        document = Document.objects.filter(
            pk=pk, dossier__candidat=request.user.candidat
        ).first()
        if document is None:
            return erreur('Document introuvable.', status.HTTP_404_NOT_FOUND)

        try:
            ouvert = document.fichier.open('rb')
        except FileNotFoundError:
            return erreur('Fichier introuvable.', status.HTTP_404_NOT_FOUND)

        return FileResponse(
            ouvert,
            content_type='application/pdf',
            as_attachment=True,
            filename=document.nom_original,
        )