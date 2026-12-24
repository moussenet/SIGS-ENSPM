from django.conf import settings
from django.db import models

from academics.models import Departement


class Competence(models.Model):
    libelle = models.CharField(max_length=100, unique=True)

    class Meta:
        ordering = ['libelle']

    def __str__(self):
        return self.libelle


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
    competences = models.ManyToManyField(
        Competence, blank=True, related_name='enseignants'
    )
    retire = models.BooleanField(default=False)

    class Meta:
        ordering = ['nom', 'prenom']

    def __str__(self):
        return f'{self.nom} {self.prenom}'


class Disponibilite(models.Model):
    enseignant = models.ForeignKey(
        Enseignant, on_delete=models.CASCADE, related_name='disponibilites'
    )
    date = models.DateField()
    heure_debut = models.TimeField()
    heure_fin = models.TimeField()

    class Meta:
        ordering = ['date', 'heure_debut']
        constraints = [
            models.CheckConstraint(
                condition=models.Q(heure_fin__gt=models.F('heure_debut')),
                name='disponibilite_heures_valides',
            )
        ]

    def __str__(self):
        return f'{self.enseignant} {self.date} {self.heure_debut}-{self.heure_fin}'