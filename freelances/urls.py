from rest_framework.routers import DefaultRouter
from .views import FreelanceViewSet

router = DefaultRouter()
router.register(r'freelances', FreelanceViewSet)

urlpatterns = router.urls