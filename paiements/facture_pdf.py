from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from io import BytesIO
from datetime import datetime
import uuid

class FacturePDF:
    def __init__(self, mission, paiement, client, freelance):
        self.mission = mission
        self.paiement = paiement
        self.client = client
        self.freelance = freelance
        self.buffer = BytesIO()
        
    def generer(self):
        doc = SimpleDocTemplate(
            self.buffer, 
            pagesize=A4,
            topMargin=20*mm,
            bottomMargin=20*mm,
            leftMargin=20*mm,
            rightMargin=20*mm
        )
        
        styles = getSampleStyleSheet()
        
        style_title = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#a24b4b'),
            alignment=TA_CENTER,
            spaceAfter=30
        )
        
        style_normal = ParagraphStyle(
            'CustomNormal',
            parent=styles['Normal'],
            fontSize=10,
            spaceAfter=6
        )
        
        style_bold = ParagraphStyle(
            'CustomBold',
            parent=styles['Normal'],
            fontSize=10,
            bold=True,
            spaceAfter=6
        )
        
        style_right = ParagraphStyle(
            'CustomRight',
            parent=styles['Normal'],
            fontSize=10,
            alignment=TA_RIGHT
        )
        
        elements = []
        
        # En-tête
        elements.append(Paragraph("FREELANCEHUB", style_title))
        elements.append(Paragraph("Facture", style_title))
        elements.append(Spacer(1, 20))
        
        # Numéro de facture et date
        facture_no = self.paiement.numero_facture if self.paiement.numero_facture else f"FACT-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
        date_facture = datetime.now().strftime("%d/%m/%Y")
        
        info_data = [
            ["N° Facture:", facture_no],
            ["Date:", date_facture],
            ["Mission ID:", str(self.mission.id)],
        ]
        
        info_table = Table(info_data, colWidths=[80, 300])
        info_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
        ]))
        elements.append(info_table)
        elements.append(Spacer(1, 20))
        
        # Informations client et freelance
        elements.append(Paragraph("Informations", style_bold))
        elements.append(Spacer(1, 5))
        
        cols = [
            f"<b>Client:</b><br/>{self.client.username}<br/>{self.client.email}",
            f"<b>Freelance:</b><br/>{self.freelance.username}<br/>{self.freelance.email}"
        ]
        
        client_freelance_table = Table([cols], colWidths=[250, 250])
        client_freelance_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
        ]))
        elements.append(client_freelance_table)
        elements.append(Spacer(1, 20))
        
        # Détails de la mission
        elements.append(Paragraph("Détails de la mission", style_bold))
        elements.append(Spacer(1, 5))
        
        mission_data = [
            ["Titre:", self.mission.titre],
            ["Description:", self.mission.description or "Non spécifiée"],
            ["Date limite:", self.mission.date_limite.strftime("%d/%m/%Y") if self.mission.date_limite else "Non définie"],
            ["Statut:", self.mission.statut],
        ]
        
        mission_table = Table(mission_data, colWidths=[100, 300])
        mission_table.setStyle(TableStyle([
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ]))
        elements.append(mission_table)
        elements.append(Spacer(1, 20))
        
        # Tableau des montants
        elements.append(Paragraph("Montants", style_bold))
        elements.append(Spacer(1, 5))
        
        montant_data = [
            ["Description", "Montant HT", "TVA (20%)", "Montant TTC"],
            ["Mission freelance", f"{self.paiement.montant:.2f} €", f"{self.paiement.montant * 0.20:.2f} €", f"{self.paiement.montant * 1.20:.2f} €"],
        ]
        
        montant_table = Table(montant_data, colWidths=[150, 100, 100, 100])
        montant_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#a24b4b')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
            ('FONTSIZE', (0, 0), (-1, -1), 10),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        elements.append(montant_table)
        elements.append(Spacer(1, 20))
        
        # Total
        total_ttc = self.paiement.montant * 1.20
        elements.append(Paragraph(f"<b>Total TTC : {total_ttc:.2f} €</b>", style_right))
        elements.append(Spacer(1, 30))
        
        # Pied de page
        elements.append(Paragraph("Merci pour votre confiance !", style_normal))
        elements.append(Paragraph("FreelanceHub - La plateforme des talents freelances", style_normal))
        
        doc.build(elements)
        self.buffer.seek(0)
        return self.buffer