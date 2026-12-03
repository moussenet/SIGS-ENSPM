from django.urls import path

from .views import CandidatListView, ImportCandidatsView

urlpatterns = [
    path('candidates/', CandidatListView.as_view(), name='candidate-list'),
    path('candidates/import/', ImportCandidatsView.as_view(), name='candidate-import'),
]