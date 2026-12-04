from django.contrib import admin

from .models import Campagne


@admin.register(Campagne)
class CampagneAdmin(admin.ModelAdmin):
    list_display = ('annee_academique', 'date_debut', 'date_fin', 'inscriptions_ouvertes')
    list_editable = ('inscriptions_ouvertes',)
    filter_horizontal = ('departements',)