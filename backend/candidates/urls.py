from django.urls import path

from .activation import CreerCompteView, VerifierMatriculeView
from .views import CandidatListView, ImportCandidatsView

urlpatterns = [
    path('candidates/', CandidatListView.as_view(), name='candidate-list'),
    path('candidates/import/', ImportCandidatsView.as_view(), name='candidate-import'),
    path(
        'auth/activation/verifier/',
        VerifierMatriculeView.as_view(),
        name='activation-verifier',
    ),
    path(
        'auth/activation/creer/',
        CreerCompteView.as_view(),
        name='activation-creer',
    ),
]