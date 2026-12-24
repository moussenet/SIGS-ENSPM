from django.urls import path

from .activation import CreerCompteEnseignantView, VerifierEmailView
from .gestion import (
    CompetencesView,
    DisponibiliteDetailView,
    DisponibiliteListeView,
)
from .views import (
    EnseignantListView,
    ImportEnseignantsView,
    RetirerEnseignantView,
)

urlpatterns = [
    path('teachers/', EnseignantListView.as_view(), name='teacher-list'),
    path('teachers/import/', ImportEnseignantsView.as_view(), name='teacher-import'),
    path(
        'teachers/<int:pk>/competences/',
        CompetencesView.as_view(),
        name='teacher-competences',
    ),
    path(
        'teachers/<int:pk>/retirer/',
        RetirerEnseignantView.as_view(),
        {'retirer': True},
        name='teacher-retirer',
    ),
    path(
        'teachers/<int:pk>/reactiver/',
        RetirerEnseignantView.as_view(),
        {'retirer': False},
        name='teacher-reactiver',
    ),
    path('availability/', DisponibiliteListeView.as_view(), name='availability-list'),
    path(
        'availability/<int:pk>/',
        DisponibiliteDetailView.as_view(),
        name='availability-detail',
    ),
    path(
        'auth/activation-enseignant/verifier/',
        VerifierEmailView.as_view(),
        name='activation-enseignant-verifier',
    ),
    path(
        'auth/activation-enseignant/creer/',
        CreerCompteEnseignantView.as_view(),
        name='activation-enseignant-creer',
    ),
]