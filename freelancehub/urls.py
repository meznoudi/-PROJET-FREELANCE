from django.contrib import admin
from django.urls import path, include
from django.http import HttpResponse
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)

def accueil(request):
    return HttpResponse("""
        <h1>Bienvenue sur FreelanceHub API</h1>
        <p>L'API est disponible ici :</p>
        <ul>
            <li><a href="/admin/">Administration</a></li>
            <li><a href="/api/users/">Utilisateurs</a></li>
            <li><a href="/api/freelances/">Freelances</a></li>
            <li><a href="/api/missions/">Missions</a></li>
            <li><a href="/api/paiements/">Paiements</a></li>
            <li><a href="/api/evaluations/">Évaluations</a></li>
        </ul>
        <hr>
        <h2>🔐 Authentification JWT</h2>
        <ul>
            <li><a href="/api/token/">Obtenir un token</a> (POST: username, password)</li>
            <li><a href="/api/token/refresh/">Rafraîchir le token</a> (POST: refresh)</li>
            <li><a href="/api/token/verify/">Vérifier le token</a> (POST: token)</li>
        </ul>
    """)

urlpatterns = [
    path('', accueil),
    path('admin/', admin.site.urls),
    
    # 🔐 Endpoints d'authentification JWT
    path('api/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/token/verify/', TokenVerifyView.as_view(), name='token_verify'),
    
    # API endpoints
    path('api/', include('users.urls')),
    path('api/', include('freelances.urls')),
    path('api/', include('missions.urls')),
    path('api/', include('paiements.urls')),
    path('api/', include('evaluations.urls')),
    path('api/', include('chat.urls')),
    path('api/', include('ia.urls')),
]