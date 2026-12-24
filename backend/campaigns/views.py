from django.db.models import ProtectedError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from accounts.permissions import IsAdminOrReadOnly

from .models import Campagne
from .serializers import CampagneSerializer


class CampagneViewSet(ModelViewSet):
    queryset = Campagne.objects.prefetch_related('departements')
    serializer_class = CampagneSerializer
    permission_classes = [IsAdminOrReadOnly]
    http_method_names = ['get', 'post', 'patch', 'delete', 'head', 'options']

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {
                    'detail': 'Cette campagne contient des dossiers : '
                    'fermez-la plutôt que de la supprimer.'
                },
                status=status.HTTP_409_CONFLICT,
            )