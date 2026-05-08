from rest_framework import viewsets
from .models import Freelance
from .serializers import FreelanceSerializer

class FreelanceViewSet(viewsets.ModelViewSet):
    queryset = Freelance.objects.all()
    serializer_class = FreelanceSerializer