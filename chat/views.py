from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db import models
from .models import Message
from .serializers import MessageSerializer
from missions.models import Mission

class MessageViewSet(viewsets.ModelViewSet):
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Message.objects.all()

    def get_queryset(self):
        user = self.request.user
        return Message.objects.filter(
            models.Q(expediteur=user) | models.Q(destinataire=user)
        )

    def create(self, request, *args, **kwargs):
        """Créer un message - l'expéditeur est l'utilisateur connecté"""
        data = request.data.copy()
        data['expediteur'] = request.user.id
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_create(self, serializer):
        serializer.save(expediteur=self.request.user)

    @action(detail=False, methods=['get'], url_path='mission/(?P<mission_id>[^/.]+)')
    def get_mission_messages(self, request, mission_id=None):
        """Récupérer tous les messages d'une mission"""
        try:
            mission = Mission.objects.get(id=mission_id)
            user = request.user
            
            if user != mission.client and user != mission.freelance:
                return Response(
                    {'error': 'Vous n\'êtes pas autorisé'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            messages = Message.objects.filter(mission=mission)
            serializer = self.get_serializer(messages, many=True)
            return Response(serializer.data)
            
        except Mission.DoesNotExist:
            return Response(
                {'error': 'Mission non trouvée'}, 
                status=status.HTTP_404_NOT_FOUND
            )