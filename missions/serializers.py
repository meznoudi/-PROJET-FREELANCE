from rest_framework import serializers
from .models import Mission
from users.serializers import UserSerializer

class MissionSerializer(serializers.ModelSerializer):
    client_details = UserSerializer(source='client', read_only=True)
    freelance_details = UserSerializer(source='freelance', read_only=True)
    
    class Meta:
        model = Mission
        fields = '__all__'
        read_only_fields = ['id', 'cree_le', 'updated_at']