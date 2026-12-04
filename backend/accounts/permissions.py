from rest_framework.permissions import SAFE_METHODS, BasePermission

from .models import Role


class IsAdmin(BasePermission):
    """Réservé à l'Administrateur (lecture et écriture)."""

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == Role.ADMIN)


class IsChefDepartement(BasePermission):
    """Réservé au Chef de département."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user and user.is_authenticated and user.role == Role.CHEF_DEPARTEMENT
        )


class IsEtudiant(BasePermission):
    """Réservé à un étudiant dont le compte est lié à une fiche candidat."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.role == Role.ETUDIANT
            and hasattr(user, 'candidat')
        )


class IsAdminOrReadOnly(BasePermission):
    """Lecture pour tout utilisateur connecté, écriture réservée à l'Administrateur."""

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in SAFE_METHODS:
            return True
        return request.user.role == Role.ADMIN