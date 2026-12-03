from rest_framework import serializers

from .models import Departement, Filiere


class FiliereSerializer(serializers.ModelSerializer):
    class Meta:
        model = Filiere
        fields = ['id', 'code', 'nom', 'departement']


class DepartementSerializer(serializers.ModelSerializer):
    filieres = FiliereSerializer(many=True, read_only=True)

    class Meta:
        model = Departement
        fields = ['id', 'code', 'nom', 'filieres']