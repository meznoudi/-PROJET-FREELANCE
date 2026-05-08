from rest_framework import serializers
from .models import Message
from users.serializers import UserSerializer

class MessageSerializer(serializers.ModelSerializer):
    expediteur_info = UserSerializer(source='expediteur', read_only=True)
    destinataire_info = UserSerializer(source='destinataire', read_only=True)
    
    class Meta:
        model = Message
        fields = ['id', 'mission', 'expediteur', 'destinataire', 'contenu', 'lu', 'date_envoi', 'expediteur_info', 'destinataire_info']
        read_only_fields = ['id', 'date_envoi', 'lu']