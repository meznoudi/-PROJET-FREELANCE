from django.db import models
from django.conf import settings

class Paiement(models.Model):
    STATUS_CHOICES = (
        ('en_attente', 'En attente'),
        ('paye', 'Payé'),
        ('echoue', 'Échoué'),
    )
    
    mission = models.ForeignKey('missions.Mission', on_delete=models.CASCADE)
    freelance = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='paiements_recus')
    client = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='paiements_effectues')
    montant = models.DecimalField(max_digits=10, decimal_places=2)
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='en_attente')
    numero_facture = models.CharField(max_length=50, unique=True)
    date_paiement = models.DateTimeField(null=True, blank=True)
    cree_le = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Facture {self.numero_facture} - {self.montant}€"
        