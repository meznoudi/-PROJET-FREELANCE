from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from missions.models import Mission
from freelances.models import Freelance
from .recommendation import RecommendationEngine

class RecommendationViewSet(viewsets.ViewSet):
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=False, methods=['get'], url_path='missions-for-freelance/(?P<freelance_id>[^/.]+)')
    def missions_for_freelance(self, request, freelance_id=None):
        """Recommande des missions pour un freelance"""
        try:
            freelance = Freelance.objects.get(id=freelance_id)
            all_missions = Mission.objects.all().values()
            missions_list = list(all_missions)
            
            recommendations = RecommendationEngine.recommend_missions_for_freelance(
                {'competences': freelance.competences, 'disponible': freelance.disponible},
                missions_list
            )
            
            # Récupérer les détails complets des missions
            result = []
            for rec in recommendations:
                mission = Mission.objects.get(id=rec['mission']['id'])
                result.append({
                    'id': mission.id,
                    'titre': mission.titre,
                    'description': mission.description,
                    'budget_min': mission.budget_min,
                    'budget_max': mission.budget_max,
                    'statut': mission.statut,
                    'score': rec['score'],
                    'matching_skills': rec['matching_skills']
                })
            
            return Response(result)
            
        except Freelance.DoesNotExist:
            return Response({'error': 'Freelance non trouvé'}, status=status.HTTP_404_NOT_FOUND)

    @action(detail=False, methods=['get'], url_path='freelances-for-mission/(?P<mission_id>[^/.]+)')
    def freelances_for_mission(self, request, mission_id=None):
        """Recommande des freelances pour une mission"""
        try:
            mission = Mission.objects.get(id=mission_id)
            all_freelances = Freelance.objects.all().values()
            freelances_list = list(all_freelances)
            
            recommendations = RecommendationEngine.recommend_freelances_for_mission(
                {'competences_requises': mission.competences_requises},
                freelances_list
            )
            
            # Récupérer les détails complets des freelances
            result = []
            for rec in recommendations:
                freelance = Freelance.objects.get(id=rec['freelance']['id'])
                result.append({
                    'id': freelance.id,
                    'competences': freelance.competences,
                    'taux_horaire': freelance.taux_horaire,
                    'disponible': freelance.disponible,
                    'user_details': {
                        'username': freelance.user.username,
                        'email': freelance.user.email
                    },
                    'score': rec['score'],
                    'matching_skills': rec['matching_skills']
                })
            
            return Response(result)
            
        except Mission.DoesNotExist:
            return Response({'error': 'Mission non trouvée'}, status=status.HTTP_404_NOT_FOUND)