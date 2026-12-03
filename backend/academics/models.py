from django.conf import settings
from django.db import models


class Departement(models.Model):
    code = models.CharField(max_length=10, unique=True)
    nom = models.CharField(max_length=150)
    chef = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='departements_diriges',
    )

    class Meta:
        ordering = ['code']

    def __str__(self):
        return f'{self.code} - {self.nom}'


class Filiere(models.Model):
    code = models.CharField(max_length=10, unique=True)
    nom = models.CharField(max_length=150)
    departement = models.ForeignKey(
        Departement,
        on_delete=models.PROTECT,  # RB-04 : pas de suppression d'un département qui a des filières
        related_name='filieres',
    )

    class Meta:
        ordering = ['code']

    def __str__(self):
        return f'{self.code} - {self.nom}'