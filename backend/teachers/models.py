from django.conf import settings
from django.db import models

from academics.models import Departement


class Enseignant(models.Model):
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    email = models.EmailField(unique=True)  # RB-11
    grade = models.CharField(max_length=50, blank=True)
    telephone = models.CharField(max_length=30, blank=True)
    departement = models.ForeignKey(
        Departement, on_delete=models.PROTECT, related_name='enseignants'
    )
    utilisateur = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='enseignant',
    )
    retire = models.BooleanField(default=False)

    class Meta:
        ordering = ['nom', 'prenom']

    def __str__(self):
        return f'{self.nom} {self.prenom}'