from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.http import HttpResponse
from .models import Paiement
from .serializers import PaiementSerializer
from .facture_pdf import FacturePDF

class PaiementViewSet(viewsets.ModelViewSet):
    queryset = Paiement.objects.all()
    serializer_class = PaiementSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        """Créer un paiement avec les données fournies"""
        # Ajouter une date de paiement si le statut est "paye"
        if serializer.validated_data.get('statut') == 'paye':
            from django.utils import timezone
            serializer.save(date_paiement=timezone.now())
        else:
            serializer.save()

    @action(detail=True, methods=['get'], url_path='facture-pdf')
    def telecharger_facture(self, request, pk=None):
        """Télécharger la facture PDF pour un paiement"""
        try:
            paiement = self.get_object()
            mission = paiement.mission
            client = paiement.client
            freelance = paiement.freelance
            
            # Vérifier que l'utilisateur est autorisé
            if request.user != client and request.user != freelance and not request.user.is_staff:
                return Response(
                    {'error': 'Vous n\'êtes pas autorisé'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Générer la facture
            facture = FacturePDF(mission, paiement, client, freelance)
            pdf_buffer = facture.generer()
            
            # Créer la réponse HTTP
            response = HttpResponse(pdf_buffer, content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="facture_{paiement.numero_facture}.pdf"'
            return response
            
        except Exception as e:
            return Response(
                {'error': str(e)}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )