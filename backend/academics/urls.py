from rest_framework.routers import DefaultRouter

from .views import DepartementViewSet, FiliereViewSet

router = DefaultRouter()
router.register('departments', DepartementViewSet, basename='department')
router.register('programs', FiliereViewSet, basename='program')

urlpatterns = router.urls