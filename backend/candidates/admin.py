from django.contrib import admin

from .models import Candidat


@admin.register(Candidat)
class CandidatAdmin(admin.ModelAdmin):
    list_display = ('matricule', 'nom', 'prenom', 'filiere', 'utilisateur')
    search_fields = ('matricule', 'nom', 'prenom')