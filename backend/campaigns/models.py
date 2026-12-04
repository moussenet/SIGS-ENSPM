from django.db import models

from academics.models import Departement


class Campagne(models.Model):
    annee_academique = models.CharField(max_length=9)  # ex : 2026/2027
    date_debut = models.DateField()
    date_fin = models.DateField()
    inscriptions_ouvertes = models.BooleanField(default=False)
    departements = models.ManyToManyField(Departement, related_name='campagnes')

    class Meta:
        ordering = ['-date_debut']
        constraints = [
            models.CheckConstraint(
                condition=models.Q(date_fin__gt=models.F('date_debut')),  # RB-22
                name='campagne_dates_valides',
            )
        ]

    def __str__(self):
        return f'Campagne {self.annee_academique}'