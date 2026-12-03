from rest_framework import serializers

from .models import Enseignant


class EnseignantSerializer(serializers.ModelSerializer):
    statut = serializers.SerializerMethodField()

    class Meta:
        model = Enseignant
        fields = ['id', 'nom', 'prenom', 'email', 'grade', 'telephone', 'statut']

    def get_statut(self, obj):
        if obj.retire:
            return 'RETIRE'
        if obj.utilisateur_id is not None:
            return 'ACTIVE'
        return 'EN_ATTENTE'