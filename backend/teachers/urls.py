from django.urls import path

from .activation import CreerCompteEnseignantView, VerifierEmailView
from .views import (
    EnseignantListView,
    ImportEnseignantsView,
    RetirerEnseignantView,
)

urlpatterns = [
    path('teachers/', EnseignantListView.as_view(), name='teacher-list'),
    path('teachers/import/', ImportEnseignantsView.as_view(), name='teacher-import'),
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