from django.urls import path
from .views import (
    CandidatListView, ImportCandidatsView,
    ActivationVerifierView, ActivationCreerView,
)

urlpatterns = [
    path('candidates/', CandidatListView.as_view(), name='candidate-list'),
    path('candidates/import/', ImportCandidatsView.as_view(), name='candidate-import'),
    path('auth/activation/verifier/', ActivationVerifierView.as_view(), name='activation-verifier'),
    path('auth/activation/creer/', ActivationCreerView.as_view(), name='activation-creer'),
]