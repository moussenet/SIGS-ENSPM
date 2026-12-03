from django.db.models import ProtectedError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from accounts.permissions import IsAdminOrReadOnly

from .models import Departement, Filiere
from .serializers import DepartementSerializer, FiliereSerializer


class DepartementViewSet(ModelViewSet):
    queryset = Departement.objects.prefetch_related('filieres')
    serializer_class = DepartementSerializer
    permission_classes = [IsAdminOrReadOnly]

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {'detail': 'Ce département contient encore des filières.'},
                status=status.HTTP_409_CONFLICT,
            )


class FiliereViewSet(ModelViewSet):
    queryset = Filiere.objects.select_related('departement')
    serializer_class = FiliereSerializer
    permission_classes = [IsAdminOrReadOnly]