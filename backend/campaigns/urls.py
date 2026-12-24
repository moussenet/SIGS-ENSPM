from rest_framework.routers import DefaultRouter

from .views import CampagneViewSet

router = DefaultRouter()
router.register('campaigns', CampagneViewSet, basename='campaign')

urlpatterns = router.urls