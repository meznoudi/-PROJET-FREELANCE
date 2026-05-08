from rest_framework import serializers
from .models import Freelance
from users.serializers import UserSerializer

class FreelanceSerializer(serializers.ModelSerializer):
    user_details = UserSerializer(source='user', read_only=True)
    
    class Meta:
        model = Freelance
        fields = '__all__'
        read_only_fields = ['id', 'cree_le']