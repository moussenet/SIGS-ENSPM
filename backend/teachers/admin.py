from django.contrib import admin

from .models import Enseignant


@admin.register(Enseignant)
class EnseignantAdmin(admin.ModelAdmin):
    list_display = ('nom', 'prenom', 'email', 'departement', 'utilisateur', 'retire')
    search_fields = ('nom', 'prenom', 'email')