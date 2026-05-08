from django.db import models
from django.conf import settings

class Evaluation(models.Model):
    mission = models.ForeignKey('missions.Mission', on_delete=models.CASCADE)
    evaluateur = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='evaluations_donnees')
    evalue = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='evaluations_recues')
    note = models.IntegerField(choices=[(i, i) for i in range(1, 6)])
    commentaire = models.TextField(blank=True)
    cree_le = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ('mission', 'evaluateur', 'evalue')
    
    def __str__(self):
        return f"Note {self.note}/5 - {self.evaluateur} → {self.evalue}"


        