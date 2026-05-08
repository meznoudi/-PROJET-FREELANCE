#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Script de test automatique pour l'API FreelanceHub
Utilisation: python test_api.py
"""

import requests
import json
from datetime import date, timedelta

# ==================== CONFIGURATION ====================
BASE_URL = "http://127.0.0.1:8000/api"
USERNAME = "client1"  # Change si nécessaire
PASSWORD = "client123"  # Change si nécessaire

# ==================== FONCTIONS ====================

def obtenir_token():
    """Obtenir un token JWT"""
    url = f"{BASE_URL.replace('/api', '')}/api/token/"
    data = {"username": USERNAME, "password": PASSWORD}
    
    print(f"🔐 Authentification avec {USERNAME}...")
    response = requests.post(url, json=data)
    
    if response.status_code == 200:
        token = response.json().get("access")
        print(f"✅ Token obtenu avec succès !\n")
        return token
    else:
        print(f"❌ Erreur d'authentification: {response.status_code}")
        print(response.text)
        return None

def test_endpoint(token, endpoint, method="GET", data=None):
    """Tester un endpoint API"""
    url = f"{BASE_URL}/{endpoint}"
    headers = {"Authorization": f"Bearer {token}"}
    
    if method == "GET":
        response = requests.get(url, headers=headers)
    elif method == "POST":
        response = requests.post(url, headers=headers, json=data)
    elif method == "PUT":
        response = requests.put(url, headers=headers, json=data)
    elif method == "DELETE":
        response = requests.delete(url, headers=headers)
    
    return response

def afficher_resultat(endpoint, response):
    """Afficher le résultat d'un test"""
    if response.status_code == 200:
        print(f"✅ {endpoint} - OK (200)")
        data = response.json()
        if isinstance(data, list):
            print(f"   📊 Nombre d'éléments: {len(data)}")
            if len(data) > 0:
                print(f"   📝 Premier élément: {json.dumps(data[0], indent=4)[:200]}...")
        elif isinstance(data, dict) and "results" in data:
            print(f"   📊 Nombre d'éléments: {data.get('count', 0)}")
    elif response.status_code == 201:
        print(f"✅ {endpoint} - CRÉÉ (201)")
    elif response.status_code == 401:
        print(f"❌ {endpoint} - NON AUTHENTIFIÉ (401)")
    elif response.status_code == 404:
        print(f"❌ {endpoint} - NON TROUVÉ (404)")
    else:
        print(f"⚠️ {endpoint} - CODE {response.status_code}")
    
    return response

def creer_mission_test(token):
    """Créer une mission de test"""
    url = f"{BASE_URL}/missions/"
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    
    # Récupérer un client existant
    response = requests.get(f"{BASE_URL}/users/", headers=headers)
    if response.status_code == 200:
        users = response.json()
        client_id = None
        for user in users:
            if user.get("role") == "client":
                client_id = user.get("id")
                break
        
        if client_id:
            data = {
                "titre": "Mission de test automatique",
                "description": "Cette mission a été créée par le script de test",
                "client": client_id,
                "competences_requises": "Python, API, Tests",
                "budget_min": 1000,
                "budget_max": 2500,
                "date_limite": str(date.today() + timedelta(days=30)),
                "statut": "ouverte"
            }
            
            response = requests.post(url, headers=headers, json=data)
            if response.status_code == 201:
                print(f"✅ Mission de test créée avec succès !")
                return response.json()
            else:
                print(f"⚠️ Impossible de créer une mission de test: {response.status_code}")
                return None
        else:
            print("⚠️ Aucun client trouvé pour créer une mission de test")
            return None
    else:
        print("⚠️ Impossible de récupérer la liste des utilisateurs")
        return None

# ==================== TESTS PRINCIPAUX ====================

def main():
    print("=" * 60)
    print("🚀 TEST AUTOMATIQUE DE L'API FREELANCEHUB")
    print("=" * 60)
    print()
    
    # 1. Obtenir le token
    token = obtenir_token()
    if not token:
        print("❌ Impossible de continuer sans token")
        return
    
    # 2. Tester tous les endpoints
    print("📋 TEST DES ENDPOINTS:\n")
    
    endpoints = [
        "freelances/",
        "missions/",
        "users/",
        "paiements/",
        "evaluations/"
    ]
    
    for endpoint in endpoints:
        response = test_endpoint(token, endpoint)
        afficher_resultat(endpoint, response)
        print()
    
    # 3. Tester la création d'une mission
    print("📝 TEST DE CRÉATION:\n")
    nouvelle_mission = creer_mission_test(token)
    if nouvelle_mission:
        print(f"   ID: {nouvelle_mission.get('id')}")
        print(f"   Titre: {nouvelle_mission.get('titre')}")
    print()
    
    # 4. Tester les filtres
    print("🔍 TEST DES FILTRES:\n")
    
    # Filtrer les freelances disponibles
    response = requests.get(
        f"{BASE_URL}/freelances/?disponible=true",
        headers={"Authorization": f"Bearer {token}"}
    )
    if response.status_code == 200:
        data = response.json()
        if isinstance(data, list):
            disponibles = [f for f in data if f.get("disponible")]
            print(f"✅ Freelances disponibles: {len(disponibles)}")
        elif isinstance(data, dict) and "results" in data:
            print(f"✅ Freelances disponibles: {data.get('count', 0)}")
    print()
    
    # 5. Résumé final
    print("=" * 60)
    print("🎉 TESTS TERMINÉS !")
    print("=" * 60)

if __name__ == "__main__":
    main()