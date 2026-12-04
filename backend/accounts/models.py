from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class Role(models.TextChoices):
    ADMIN = 'ADMIN', 'Administrateur'
    CHEF_DEPARTEMENT = 'CHEF_DEPARTEMENT', 'Chef de Département'
    RESP_ACADEMIQUE = 'RESP_ACADEMIQUE', 'Responsable académique'
    ENSEIGNANT = 'ENSEIGNANT', 'Enseignant'
    ETUDIANT = 'ETUDIANT', 'Etudiant'


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("L'email est obligatoire")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', Role.ADMIN)
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    username = None
    email = models.EmailField(unique=True)
    pseudo = models.CharField(max_length=30, unique=True, null=True, blank=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.ETUDIANT)
    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []