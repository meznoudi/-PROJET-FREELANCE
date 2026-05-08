from django.db import models
from django.conf import settings

class Freelance(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    competences = models.TextField(help_text="Séparer les compétences par des virgules")
    taux_horaire = models.DecimalField(max_digits=10, decimal_places=2)
    disponible = models.BooleanField(default=True)
    annees_experience = models.IntegerField(default=0)
    portfolio_url = models.URLField(blank=True)
    bio = models.TextField(blank=True)
    
    def __str__(self):
        return f"{self.user.username} - {self.taux_horaire}€/h"