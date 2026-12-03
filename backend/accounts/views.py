from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import ModelViewSet
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Role, User
from .permissions import IsAdmin
from .serializers import UserSerializer


class LogoutView(APIView):
    def post(self, request):
        try:
            token = RefreshToken(request.data['refresh'])
            token.blacklist()
        except (KeyError, TokenError):
            return Response(
                {'detail': 'Jeton invalide'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(APIView):
    def get(self, request):
        user = request.user
        return Response({
            'email': user.email,
            'role': user.role,
            'first_name': user.first_name,
            'last_name': user.last_name,
        })


class UserViewSet(ModelViewSet):
    queryset = User.objects.order_by('email')
    serializer_class = UserSerializer
    permission_classes = [IsAdmin]
    # Pas de suppression : on désactive un compte (RB-03)
    http_method_names = ['get', 'post', 'patch', 'head', 'options']

    def partial_update(self, request, *args, **kwargs):
        cible = self.get_object()
        if cible == request.user:
            if request.data.get('is_active') is False:
                return Response(
                    {'detail': 'Vous ne pouvez pas désactiver votre propre compte.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if request.data.get('role', Role.ADMIN) != Role.ADMIN:
                return Response(
                    {'detail': 'Vous ne pouvez pas retirer votre propre rôle administrateur.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        return super().partial_update(request, *args, **kwargs)