from rest_framework import serializers

from .models import Candidat


class CandidatSerializer(serializers.ModelSerializer):
    filiere_code = serializers.CharField(source='filiere.code', read_only=True)
    filiere_nom = serializers.CharField(source='filiere.nom', read_only=True)
    active = serializers.SerializerMethodField()

    class Meta:
        model = Candidat
        fields = [
            'id',
            'matricule',
            'nom',
            'prenom',
            'niveau',
            'filiere_code',
            'filiere_nom',
            'active',
        ]

    def get_active(self, obj):
        return obj.utilisateur_id is not None