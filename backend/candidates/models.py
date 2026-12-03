from django.conf import settings
from django.db import models

from academics.models import Filiere


class Candidat(models.Model):
    matricule = models.CharField(max_length=20, unique=True)  # RB-06
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    date_naissance = models.DateField(null=True, blank=True)
    niveau = models.CharField(max_length=10)
    filiere = models.ForeignKey(
        Filiere, on_delete=models.PROTECT, related_name='candidats'  # RB-07
    )
    utilisateur = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='candidat',
    )

    retire = models.BooleanField(default=False)
    class Meta:
        ordering = ['matricule']

    def __str__(self):
        return f'{self.matricule} - {self.nom} {self.prenom}'