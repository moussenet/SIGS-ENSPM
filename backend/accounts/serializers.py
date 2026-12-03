from django.contrib.auth.password_validation import validate_password as valider_mdp
from rest_framework import serializers

from .models import Role, User

# Ces rôles naissent de l'activation par l'intéressé, pas de l'administrateur
ROLES_PAR_ACTIVATION = {Role.ETUDIANT, Role.ENSEIGNANT}


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'first_name',
            'last_name',
            'role',
            'is_active',
            'password',
        ]

    def validate_password(self, value):
        valider_mdp(value)
        return value

    def validate_role(self, value):
        conserve_son_role = (
            self.instance is not None and self.instance.role == value
        )
        if value in ROLES_PAR_ACTIVATION and not conserve_son_role:
            raise serializers.ValidationError(
                "Les comptes étudiants et enseignants ne sont pas créés par "
                "l'administrateur : chaque personne crée le sien à partir de "
                "la liste importée par son chef de département."
            )
        return value

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        if not password:
            raise serializers.ValidationError(
                {'password': 'Le mot de passe est obligatoire.'}
            )
        return User.objects.create_user(password=password, **validated_data)

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        user = super().update(instance, validated_data)
        if password:
            user.set_password(password)
            user.save()
        return user