from django.contrib import admin

from .models import Departement, Filiere


@admin.register(Departement)
class DepartementAdmin(admin.ModelAdmin):
    list_display = ('code', 'nom', 'chef')


admin.site.register(Filiere)