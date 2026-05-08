const API_URL = "http://127.0.0.1:8000/api";
let authToken = null;

function getToken() {
    authToken = localStorage.getItem("access_token");
    return authToken;
}

function logout() {
    localStorage.removeItem("access_token");
    window.location.href = "index.html";
}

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

// ✅ Version corrigée : récupère l'ID du client connecté (pas le premier)
async function getCurrentClientId() {
    const token = getToken();
    if (!token) return null;
    
    try {
        // Décoder le token JWT pour obtenir l'ID utilisateur
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userId = payload.user_id;
        
        // Récupérer l'utilisateur spécifique
        const user = await apiCall(`users/${userId}/`);
        
        // Vérifier que c'est bien un client
        if (user.role !== "client") {
            alert("❌ Seuls les clients peuvent créer des missions");
            window.location.href = "dashboard-freelance.html";
            return null;
        }
        
        return user.id;
    } catch (error) {
        console.error("Erreur:", error);
        return null;
    }
}

async function createMission(event) {
    event.preventDefault();
    const messageDiv = document.getElementById("message");
    
    const titre = document.getElementById("titre").value;
    const description = document.getElementById("description").value;
    const budget_min = parseFloat(document.getElementById("budget_min").value);
    const budget_max = parseFloat(document.getElementById("budget_max").value);
    const competences = document.getElementById("competences").value;
    const date_limite = document.getElementById("date_limite").value;
    
    if (!titre || !description || !budget_min || !budget_max || !competences || !date_limite) {
        messageDiv.style.display = "block";
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Veuillez remplir tous les champs";
        return;
    }
    
    const clientId = await getCurrentClientId();
    if (!clientId) {
        messageDiv.style.display = "block";
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Client non trouvé";
        return;
    }
    
    console.log("Création de mission pour le client ID:", clientId);
    
    messageDiv.style.display = "block";
    messageDiv.className = "message";
    messageDiv.textContent = "⏳ Publication en cours...";
    
    try {
        await apiCall("missions/", "POST", {
            titre, description, client: clientId,
            competences_requises: competences,
            budget_min, budget_max, date_limite, statut: "ouverte"
        });
        messageDiv.className = "message success";
        messageDiv.textContent = "✅ Mission publiée ! Redirection...";
        setTimeout(() => { window.location.href = "dashboard-client.html"; }, 2000);
    } catch (error) {
        console.error("Erreur:", error);
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Erreur lors de la publication";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    if (!getToken()) window.location.href = "login.html";
    const today = new Date();
    today.setDate(today.getDate() + 30);
    document.getElementById("date_limite").value = today.toISOString().split('T')[0];
    document.getElementById("missionForm").addEventListener("submit", createMission);
});