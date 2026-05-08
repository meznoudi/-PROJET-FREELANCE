import re
from collections import Counter

class RecommendationEngine:
    """Moteur de recommandation pour freelances et missions"""

    @staticmethod
    def normalize_skills(skills_string):
        """Normalise une chaîne de compétences en liste"""
        if not skills_string:
            return []
        # Convertir en minuscules et séparer par virgules
        skills = re.split(r'[,;]', skills_string.lower())
        # Nettoyer les espaces
        skills = [s.strip() for s in skills]
        return skills

    @staticmethod
    def calculate_match_score(freelance_skills, mission_skills):
        """Calcule un score de matching entre 0 et 100"""
        if not freelance_skills or not mission_skills:
            return 0
        
        freelance_set = set(freelance_skills)
        mission_set = set(mission_skills)
        
        if not mission_set:
            return 0
        
        # Compétences communes
        common = freelance_set.intersection(mission_set)
        
        # Score : (compétences communes / compétences requises) * 100
        score = (len(common) / len(mission_set)) * 100
        
        # Bonus pour compétences supplémentaires
        extra = len(freelance_set - mission_set)
        bonus = min(extra * 5, 20)
        
        return min(score + bonus, 100)

    @staticmethod
    def recommend_freelances_for_mission(mission, all_freelances, limit=5):
        """Recommande des freelances pour une mission"""
        mission_skills = RecommendationEngine.normalize_skills(
            mission.get('competences_requises', '')
        )
        
        scores = []
        for freelance in all_freelances:
            freelance_skills = RecommendationEngine.normalize_skills(
                freelance.get('competences', '')
            )
            score = RecommendationEngine.calculate_match_score(
                freelance_skills, mission_skills
            )
            
            if score > 0 and freelance.get('disponible', False):
                scores.append({
                    'freelance': freelance,
                    'score': round(score, 1),
                    'matching_skills': list(set(freelance_skills) & set(mission_skills))
                })
        
        # Trier par score décroissant
        scores.sort(key=lambda x: x['score'], reverse=True)
        return scores[:limit]

    @staticmethod
    def recommend_missions_for_freelance(freelance, all_missions, limit=5):
        """Recommande des missions pour un freelance"""
        freelance_skills = RecommendationEngine.normalize_skills(
            freelance.get('competences', '')
        )
        
        scores = []
        for mission in all_missions:
            mission_skills = RecommendationEngine.normalize_skills(
                mission.get('competences_requises', '')
            )
            
            # Ne pas recommander les missions déjà assignées ou terminées
            if mission.get('statut') not in ['ouverte', 'en_cours']:
                continue
            
            score = RecommendationEngine.calculate_match_score(
                freelance_skills, mission_skills
            )
            
            if score > 0:
                scores.append({
                    'mission': mission,
                    'score': round(score, 1),
                    'matching_skills': list(set(freelance_skills) & set(mission_skills))
                })
        
        # Trier par score décroissant
        scores.sort(key=lambda x: x['score'], reverse=True)
        return scores[:limit]