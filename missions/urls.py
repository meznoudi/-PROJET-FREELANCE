from rest_framework.routers import DefaultRouter
from .views import MissionViewSet

router = DefaultRouter()
router.register(r'missions', MissionViewSet)

urlpatterns = router.urls