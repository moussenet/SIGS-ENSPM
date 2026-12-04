from django.urls import path

from .views import (
    DepotDocumentView,
    DossierMoiView,
    SoumettreView,
    TelechargerDocumentView,
)

urlpatterns = [
    path('dossiers/me/', DossierMoiView.as_view(), name='dossier-me'),
    path('dossiers/me/documents/', DepotDocumentView.as_view(), name='dossier-depot'),
    path('dossiers/me/submit/', SoumettreView.as_view(), name='dossier-submit'),
    path(
        'dossiers/me/documents/<int:pk>/download/',
        TelechargerDocumentView.as_view(),
        name='dossier-download',
    ),
]