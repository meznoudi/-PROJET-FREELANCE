// Configuration
const API_URL = "http://127.0.0.1:8000/api";
let authToken = null;
let missionId = null;
let currentUser = null;

// Récupérer le token
function getToken() {
    authToken = localStorage.getItem("access_token");
    return authToken;
}

// Déconnexion
function logout() {
    localStorage.removeItem("access_token");
    window.location.href = "index.html";
}

// Appel API
async function apiCall(endpoint, method = "GET", data = null) {
    const token = getToken();
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    
    const config = { method, headers };
    if (data) config.body = JSON.stringify(data);
    
    const response = await fetch(`${API_URL}/${endpoint}`, config);
    if (response.status === 401) { logout(); throw new Error("Session expirée"); }
    return response.json();
}

// Récupérer l'ID de la mission depuis l'URL
function getMissionIdFromURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
}

// Récupérer l'utilisateur connecté
async function getCurrentUser() {
    const token = getToken();
    if (!token) return null;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userId = payload.user_id;
        const user = await apiCall(`users/${userId}/`);
        return user;
    } catch (error) {
        console.error("Erreur:", error);
        return null;
    }
}

// Charger la mission
async function loadMission() {
    missionId = getMissionIdFromURL();
    
    if (!missionId) {
        document.getElementById("loading").innerHTML = "❌ Mission non trouvée";
        return;
    }
    
    try {
        currentUser = await getCurrentUser();
        if (!currentUser || currentUser.role !== "client") {
            document.getElementById("loading").innerHTML = "❌ Accès réservé aux clients";
            return;
        }
        
        const mission = await apiCall(`missions/${missionId}/`);
        
        // Vérifier que la mission appartient au client
        if (mission.client !== currentUser.id) {
            document.getElementById("loading").innerHTML = "❌ Vous n'êtes pas autorisé à modifier cette mission";
            return;
        }
        
        // Remplir le formulaire
        document.getElementById("titre").value = mission.titre;
        document.getElementById("description").value = mission.description || "";
        document.getElementById("budget_min").value = mission.budget_min;
        document.getElementById("budget_max").value = mission.budget_max;
        document.getElementById("competences").value = mission.competences_requises || "";
        document.getElementById("date_limite").value = mission.date_limite || "";
        document.getElementById("statut").value = mission.statut;
        
        document.getElementById("loading").style.display = "none";
        document.getElementById("missionForm").style.display = "block";
        
    } catch (error) {
        console.error("Erreur:", error);
        document.getElementById("loading").innerHTML = "❌ Erreur de chargement";
    }
}

// Enregistrer les modifications
async function updateMission(event) {
    event.preventDefault();
    const messageDiv = document.getElementById("message");
    
    const titre = document.getElementById("titre").value;
    const description = document.getElementById("description").value;
    const budget_min = parseFloat(document.getElementById("budget_min").value);
    const budget_max = parseFloat(document.getElementById("budget_max").value);
    const competences = document.getElementById("competences").value;
    const date_limite = document.getElementById("date_limite").value;
    const statut = document.getElementById("statut").value;
    
    if (!titre || !description || !budget_min || !budget_max || !competences || !date_limite) {
        messageDiv.style.display = "block";
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Veuillez remplir tous les champs";
        return;
    }
    
    messageDiv.style.display = "block";
    messageDiv.className = "message";
    messageDiv.textContent = "⏳ Enregistrement en cours...";
    
    try {
        await apiCall(`missions/${missionId}/`, "PUT", {
            titre, description,
            client: currentUser.id,
            competences_requises: competences,
            budget_min, budget_max, date_limite, statut
        });
        
        messageDiv.className = "message success";
        messageDiv.textContent = "✅ Mission modifiée avec succès ! Redirection...";
        
        setTimeout(() => {
            window.location.href = "dashboard-client.html";
        }, 2000);
        
    } catch (error) {
        console.error("Erreur:", error);
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Erreur lors de la modification";
    }
}

// Supprimer la mission
async function supprimerMission() {
    if (!confirm("⚠️ Êtes-vous sûr de vouloir supprimer définitivement cette mission ?")) return;
    
    const messageDiv = document.getElementById("message");
    messageDiv.style.display = "block";
    messageDiv.className = "message";
    messageDiv.textContent = "⏳ Suppression en cours...";
    
    try {
        await apiCall(`missions/${missionId}/`, "DELETE");
        messageDiv.className = "message success";
        messageDiv.textContent = "✅ Mission supprimée ! Redirection...";
        
        setTimeout(() => {
            window.location.href = "dashboard-client.html";
        }, 2000);
        
    } catch (error) {
        console.error("Erreur:", error);
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Erreur lors de la suppression";
    }
}

// Initialisation
document.addEventListener("DOMContentLoaded", () => {
    if (!getToken()) {
        window.location.href = "login.html";
    }
    
    loadMission();
    document.getElementById("missionForm").addEventListener("submit", updateMission);
});