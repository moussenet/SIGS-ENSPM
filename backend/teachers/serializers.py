from datetime import date

from rest_framework import serializers

from .models import Disponibilite, Enseignant


class EnseignantSerializer(serializers.ModelSerializer):
    statut = serializers.SerializerMethodField()
    competences = serializers.SlugRelatedField(
        many=True, read_only=True, slug_field='libelle'
    )

    class Meta:
        model = Enseignant
        fields = [
            'id',
            'nom',
            'prenom',
            'email',
            'grade',
            'telephone',
            'statut',
            'competences',
        ]

    def get_statut(self, obj):
        if obj.retire:
            return 'RETIRE'
        if obj.utilisateur_id is not None:
            return 'ACTIVE'
        return 'EN_ATTENTE'


class DisponibiliteSerializer(serializers.ModelSerializer):
    enseignant_id = serializers.IntegerField(read_only=True)
    enseignant_nom = serializers.SerializerMethodField()

    class Meta:
        model = Disponibilite
        fields = [
            'id',
            'date',
            'heure_debut',
            'heure_fin',
            'enseignant_id',
            'enseignant_nom',
        ]

    def get_enseignant_nom(self, obj):
        return f'{obj.enseignant.nom} {obj.enseignant.prenom}'

    def validate(self, data):
        jour = data['date']
        debut = data['heure_debut']
        fin = data['heure_fin']

        if jour < date.today():
            raise serializers.ValidationError(
                {'date': 'La date ne peut pas être dans le passé.'}
            )
        if fin <= debut:
            raise serializers.ValidationError(
                {'heure_fin': "L'heure de fin doit être postérieure à l'heure de début."}
            )

        minutes = (fin.hour * 60 + fin.minute) - (debut.hour * 60 + debut.minute)
        if minutes < 45:  # RB-25
            raise serializers.ValidationError(
                {'heure_fin': "Une plage doit durer au moins 45 minutes (durée d'une soutenance)."}
            )

        enseignant = self.context['enseignant']
        if Disponibilite.objects.filter(
            enseignant=enseignant,
            date=jour,
            heure_debut__lt=fin,
            heure_fin__gt=debut,
        ).exists():
            raise serializers.ValidationError(
                'Cette plage chevauche une disponibilité déjà déclarée.'
            )
        return data