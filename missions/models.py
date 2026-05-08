from django.db import models
from django.conf import settings

class Mission(models.Model):
    STATUS_CHOICES = (
        ('ouverte', 'Ouverte'),
        ('en_cours', 'En cours'),
        ('terminee', 'Terminée'),
        ('annulee', 'Annulée'),
    )
    
    titre = models.CharField(max_length=200)
    description = models.TextField()
    client = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='missions_publiees')
    freelance = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='missions_acceptees')
    competences_requises = models.TextField()
    budget_min = models.DecimalField(max_digits=10, decimal_places=2)
    budget_max = models.DecimalField(max_digits=10, decimal_places=2)
    date_limite = models.DateField()
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ouverte')
    cree_le = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return self.titre