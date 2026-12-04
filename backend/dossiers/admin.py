from django.contrib import admin

from .models import Document, Dossier


@admin.register(Dossier)
class DossierAdmin(admin.ModelAdmin):
    list_display = ('candidat', 'campagne', 'titre', 'statut', 'date_soumission')
    list_filter = ('statut', 'campagne')


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ('nom_original', 'dossier', 'taille_octets', 'date_depot')