// Configuration
const API_URL = "http://127.0.0.1:8000/api";
let authToken = null;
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

// Récupérer tous les freelances
async function getAllFreelances() {
    const freelances = await apiCall("freelances/");
    const freelanceMap = {};
    freelances.forEach(f => {
        freelanceMap[f.id] = f.user_details?.username || `Freelance #${f.id}`;
    });
    return freelanceMap;
}

// Accepter une candidature
async function accepterCandidature(missionId, freelanceId) {
    if (!confirm("✅ Accepter ce freelance pour la mission ?")) return;
    
    try {
        const mission = await apiCall(`missions/${missionId}/`);
        mission.freelance = freelanceId;
        mission.statut = "en_cours";
        
        await apiCall(`missions/${missionId}/`, "PUT", mission);
        alert("✅ Candidature acceptée ! La mission est maintenant en cours.");
        window.location.reload();
        
    } catch (error) {
        console.error("Erreur:", error);
        alert("❌ Erreur lors de l'acceptation");
    }
}

// Refuser une candidature
async function refuserCandidature(missionId) {
    if (!confirm("❌ Refuser cette candidature ?")) return;
    
    try {
        const mission = await apiCall(`missions/${missionId}/`);
        mission.freelance = null;
        
        await apiCall(`missions/${missionId}/`, "PUT", mission);
        alert("❌ Candidature refusée. La mission reste ouverte.");
        window.location.reload();
        
    } catch (error) {
        console.error("Erreur:", error);
        alert("❌ Erreur lors du refus");
    }
}

// Afficher les candidatures
async function displayCandidatures() {
    const container = document.getElementById("candidatures-container");
    
    try {
        currentUser = await getCurrentUser();
        if (!currentUser || currentUser.role !== "client") {
            container.innerHTML = '<div class="empty-message">⚠️ Accès réservé aux clients</div>';
            return;
        }
        
        // Récupérer les missions du client
        const allMissions = await apiCall("missions/");
        const mesMissions = allMissions.filter(m => m.client === currentUser.id);
        
        // Filtrer les missions avec candidatures (freelance assigné)
        // Afficher les missions qui ont un freelance assigné (candidature en attente)
const missionsAvecCandidatures = mesMissions.filter(m => m.freelance !== null && m.statut === "ouverte");
        
        if (missionsAvecCandidatures.length === 0) {
            container.innerHTML = '<div class="empty-message">📭 Aucune candidature pour le moment</div>';
            return;
        }
        
        const freelanceMap = await getAllFreelances();
        
        container.innerHTML = missionsAvecCandidatures.map(mission => `
            <div class="candidature-card">
                <div class="mission-info">
                    <strong>📌 Mission :</strong> ${mission.titre}
                    <br>
                    <strong>💰 Budget :</strong> ${mission.budget_min}€ - ${mission.budget_max}€
                </div>
                
                <div class="freelance-info">
                    <div>
                        <strong>👤 Freelance :</strong> ${freelanceMap[mission.freelance] || "Freelance"}
                    </div>
                    <div>
                        <span class="candidature-status status-attente">⏳ En attente</span>
                    </div>
                </div>
                
                <div style="margin-top: 1rem;">
                    <button class="btn-accepter" onclick="accepterCandidature(${mission.id}, ${mission.freelance})">✅ Accepter</button>
                    <button class="btn-refuser" onclick="refuserCandidature(${mission.id})">❌ Refuser</button>
                </div>
            </div>
        `).join("");
        
    } catch (error) {
        console.error("Erreur:", error);
        container.innerHTML = '<div class="empty-message">❌ Erreur de chargement</div>';
    }
}

// Initialisation
document.addEventListener("DOMContentLoaded", () => {
    if (!getToken()) {
        window.location.href = "login.html";
    }
    displayCandidatures();
});