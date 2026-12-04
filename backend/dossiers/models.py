import uuid

from django.db import models

from campaigns.models import Campagne
from candidates.models import Candidat


class StatutDossier(models.TextChoices):
    BROUILLON = 'BROUILLON', 'Brouillon'
    SOUMIS = 'SOUMIS', 'Soumis'
    CONFORME = 'CONFORME', 'Conforme'
    REJETE_INCOMPLET = 'REJETE_INCOMPLET', 'Rejeté / incomplet'


class TypeDocument(models.TextChoices):
    MEMOIRE = 'MEMOIRE', 'Mémoire (PDF)'


class Dossier(models.Model):
    candidat = models.ForeignKey(
        Candidat, on_delete=models.CASCADE, related_name='dossiers'
    )
    campagne = models.ForeignKey(
        Campagne, on_delete=models.PROTECT, related_name='dossiers'
    )
    titre = models.CharField(max_length=300, blank=True)
    description = models.TextField(blank=True)
    statut = models.CharField(
        max_length=20, choices=StatutDossier.choices, default=StatutDossier.BROUILLON
    )
    motif_rejet = models.TextField(blank=True)
    date_soumission = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['candidat', 'campagne'],  # RB-08
                name='dossier_unique_par_campagne',
            )
        ]

    def __str__(self):
        return f'{self.candidat.matricule} - {self.campagne}'


def chemin_document(instance, nom_fichier):
    # Nom aléatoire : le nom d'origine ne sert jamais de chemin
    return f'dossiers/{instance.dossier_id}/{uuid.uuid4().hex}.pdf'


class Document(models.Model):
    dossier = models.ForeignKey(
        Dossier, on_delete=models.CASCADE, related_name='documents'
    )
    type = models.CharField(
        max_length=30, choices=TypeDocument.choices, default=TypeDocument.MEMOIRE
    )
    fichier = models.FileField(upload_to=chemin_document)
    nom_original = models.CharField(max_length=255)
    taille_octets = models.BigIntegerField()  # ENF-07
    sha256 = models.CharField(max_length=64)
    date_depot = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.nom_original