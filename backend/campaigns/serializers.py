import re

from rest_framework import serializers

from academics.models import Departement

from .models import Campagne

ANNEE_RE = re.compile(r'^(\d{4})/(\d{4})$')


class CampagneSerializer(serializers.ModelSerializer):
    departements = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Departement.objects.all(), allow_empty=False
    )
    departements_codes = serializers.SerializerMethodField()
    nb_dossiers = serializers.SerializerMethodField()

    class Meta:
        model = Campagne
        fields = [
            'id',
            'annee_academique',
            'date_debut',
            'date_fin',
            'inscriptions_ouvertes',
            'departements',
            'departements_codes',
            'nb_dossiers',
        ]

    def get_departements_codes(self, obj):
        return [d.code for d in obj.departements.all()]

    def get_nb_dossiers(self, obj):
        return obj.dossiers.count()

    def validate_annee_academique(self, value):
        valeur = value.strip()
        m = ANNEE_RE.match(valeur)
        if not m or int(m.group(2)) != int(m.group(1)) + 1:
            raise serializers.ValidationError(
                'Format attendu : 2026/2027 (deux années consécutives).'
            )
        return valeur

    def validate(self, data):
        debut = data.get('date_debut', getattr(self.instance, 'date_debut', None))
        fin = data.get('date_fin', getattr(self.instance, 'date_fin', None))
        if debut and fin and fin <= debut:  # RB-22
            raise serializers.ValidationError(
                {'date_fin': 'La date de fin doit être postérieure à la date de début.'}
            )
        return data