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

// Appel API générique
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

// Récupérer l'utilisateur connecté à partir du token JWT
async function getCurrentUser() {
    const token = getToken();
    if (!token) return null;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userId = payload.user_id;
        const user = await apiCall(`users/${userId}/`);
        return user;
    } catch (error) {
        console.error("Erreur lors du décodage du token:", error);
        return null;
    }
}

// Afficher le détail de la mission
async function displayMissionDetail() {
    const container = document.getElementById("detail-container");
    missionId = getMissionIdFromURL();
    
    if (!missionId) {
        container.innerHTML = '<div class="loading">❌ Mission non trouvée</div>';
        return;
    }
    
    try {
        const mission = await apiCall(`missions/${missionId}/`);
        currentUser = await getCurrentUser();
        
        if (!currentUser) {
            container.innerHTML = '<div class="loading">❌ Utilisateur non identifié</div>';
            return;
        }
        
        const isClient = currentUser.role === "client";
        const isFreelance = currentUser.role === "freelance";
        
        let statusClass = "status-ouverte";
        let statusText = "Ouverte";
        if (mission.statut === "en_cours") { statusClass = "status-en-cours"; statusText = "En cours"; }
        if (mission.statut === "terminee") { statusClass = "status-terminee"; statusText = "Terminée"; }
        
        // Vérifier si le freelance a déjà postulé
        const aPostule = mission.freelance !== null && mission.freelance !== undefined;
        
        container.innerHTML = `
            <div class="detail-header">
                <h1 class="detail-title">${mission.titre}</h1>
                <span class="mission-status ${statusClass}">${statusText}</span>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">📝 Description</div>
                <p>${mission.description || "Aucune description"}</p>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">💰 Budget</div>
                <p>${mission.budget_min}€ - ${mission.budget_max}€</p>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">📅 Date limite</div>
                <p>${mission.date_limite || "Non définie"}</p>
            </div>
            
            <div class="detail-section">
                <div class="detail-label">🛠️ Compétences requises</div>
                <p>${mission.competences_requises || "Non spécifiées"}</p>
            </div>
            
            ${mission.freelance ? `
                <div class="freelance-info">
                    <div class="detail-label">👤 Freelance assigné</div>
                    <p>ID: ${mission.freelance}</p>
                </div>
            ` : ''}
            
            <div class="detail-section">
                ${isFreelance && mission.statut === "ouverte" && !aPostule ? `
                    <button class="btn-action btn-postuler" onclick="postuler(${mission.id})">📝 Postuler à cette mission</button>
                ` : ''}
                
                ${isFreelance && aPostule ? `
                    <button class="btn-action" disabled style="background: #9ca3af; cursor: not-allowed;">✅ Candidature déjà envoyée</button>
                ` : ''}
                
                ${isClient ? `
                    <button class="btn-action btn-modifier" onclick="modifierMission(${mission.id})">✏️ Modifier</button>
                    <button class="btn-action btn-supprimer" onclick="supprimerMission(${mission.id})">🗑️ Supprimer</button>
                ` : ''}
                
                ${isClient && mission.statut === "en_cours" ? `
                    <button class="btn-action btn-terminer" onclick="terminerMission(${mission.id})">✅ Terminer la mission</button>
                ` : ''}
                
                ${mission.statut === "terminee" ? `
                    <button class="btn-action btn-facture" onclick="telechargerFacture(${mission.id})">📄 Télécharger la facture</button>
                ` : ''}
                
                <button class="btn-action" onclick="window.history.back()">← Retour</button>
            </div>
        `;
        
    } catch (error) {
        console.error("Erreur:", error);
        container.innerHTML = `<div class="loading">❌ Erreur: ${error.message}</div>`;
    }
}

// ========== FONCTION POSTULER (POUR FREELANCE) ==========
async function postuler(missionId) {
    if (!confirm("Voulez-vous postuler à cette mission ?")) return;
    
    try {
        const freelances = await apiCall("freelances/");
        const monFreelance = freelances.find(f => f.user === currentUser.id);
        
        if (!monFreelance) {
            alert("❌ Vous n'avez pas de profil freelance. Contactez l'administrateur.");
            return;
        }
        
        const mission = await apiCall(`missions/${missionId}/`);
        mission.freelance = monFreelance.id;
        mission.statut = "ouverte";
        
        await apiCall(`missions/${missionId}/`, "PUT", mission);
        
        alert("✅ Candidature envoyée ! Le client va étudier votre demande.");
        window.location.reload();
        
    } catch (error) {
        console.error("Erreur:", error);
        alert("❌ Erreur lors de la candidature. Veuillez réessayer.");
    }
}

// ========== TERMINER UNE MISSION (CLIENT) ==========
async function terminerMission(missionId) {
    if (!confirm("✅ Terminer cette mission ? Un paiement sera automatiquement créé.")) return;
    
    try {
        const mission = await apiCall(`missions/${missionId}/`);
        mission.statut = "terminee";
        await apiCall(`missions/${missionId}/`, "PUT", mission);
        
        const paiementData = {
            mission: missionId,
            freelance: mission.freelance,
            client: mission.client,
            montant: mission.budget_min,
            statut: "paye",
            numero_facture: `FACT-${Date.now()}`
        };
        await apiCall("paiements/", "POST", paiementData);
        
        alert("✅ Mission terminée ! Paiement enregistré.");
        window.location.href = "dashboard-client.html";
        
    } catch (error) {
        console.error("Erreur:", error);
        alert("❌ Erreur lors de la finalisation");
    }
}

// ========== TÉLÉCHARGER LA FACTURE PDF ==========
async function telechargerFacture(missionId) {
    try {
        const paiements = await apiCall("paiements/");
        const paiement = paiements.find(p => p.mission == missionId);
        
        if (!paiement) {
            alert("❌ Aucun paiement trouvé pour cette mission");
            return;
        }
        
        // Utiliser fetch avec headers au lieu d'une simple redirection
        const token = getToken();
        const response = await fetch(`${API_URL}/paiements/${paiement.id}/facture-pdf/`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            // Récupérer le blob PDF
            const blob = await response.blob();
            
            // Créer un lien de téléchargement
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `facture_${paiement.numero_facture}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } else {
            const error = await response.json();
            alert("❌ Erreur: " + (error.detail || "Téléchargement impossible"));
        }
        
    } catch (error) {
        console.error("Erreur:", error);
        alert("❌ Erreur lors du téléchargement de la facture");
    }
}

// ========== FONCTIONS MODIFIER / SUPPRIMER (POUR CLIENT) ==========
function modifierMission(missionId) {
    window.location.href = `modifier-mission.html?id=${missionId}`;
}

async function supprimerMission(missionId) {
    if (!confirm("⚠️ Êtes-vous sûr de vouloir supprimer cette mission ?")) return;
    
    try {
        await apiCall(`missions/${missionId}/`, "DELETE");
        alert("✅ Mission supprimée avec succès");
        window.location.href = "dashboard-client.html";
    } catch (error) {
        console.error("Erreur:", error);
        alert("❌ Erreur lors de la suppression");
    }
}

// ========== INITIALISATION ==========
document.addEventListener("DOMContentLoaded", () => {
    if (!getToken()) { 
        window.location.href = "login.html"; 
    }
    displayMissionDetail();
});