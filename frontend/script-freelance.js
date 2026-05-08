// Configuration
const API_URL = "http://127.0.0.1:8000/api";
let authToken = null;
let currentUser = null;
let freelanceData = null;

// Stocker le token
function saveToken(token) {
    localStorage.setItem("access_token", token);
    authToken = token;
}

// Récupérer le token
function getToken() {
    if (!authToken) {
        authToken = localStorage.getItem("access_token");
    }
    return authToken;
}

// Déconnexion
function logout() {
    localStorage.removeItem("access_token");
    authToken = null;
    window.location.href = "index.html";
}

// Appel API générique
async function apiCall(endpoint, method = "GET", data = null) {
    const token = getToken();
    const headers = {
        "Content-Type": "application/json",
    };
    
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }
    
    const config = {
        method: method,
        headers: headers,
    };
    
    if (data) {
        config.body = JSON.stringify(data);
    }
    
    const response = await fetch(`${API_URL}/${endpoint}`, config);
    
    if (response.status === 401) {
        logout();
        throw new Error("Session expirée");
    }
    
    return response.json();
}

// Récupérer l'utilisateur connecté via le token
async function getCurrentUser() {
    const token = getToken();
    if (!token) return null;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userId = payload.user_id;
        const user = await apiCall(`users/${userId}/`);
        
        if (user.role !== "freelance") {
            console.log("L'utilisateur n'est pas un freelance, redirection...");
            window.location.href = "dashboard-client.html";
            return null;
        }
        
        currentUser = user;
        
        // Récupérer le profil freelance correspondant
        const freelances = await apiCall("freelances/");
        freelanceData = freelances.find(f => f.user === currentUser.id);
        
        console.log("freelanceData chargé:", freelanceData);
        
        return currentUser;
    } catch (error) {
        console.error("Erreur:", error);
        return null;
    }
}

// Charger toutes les données du dashboard
async function loadDashboardData() {
    if (!freelanceData) return;
    
    // Récupérer toutes les missions
    const allMissions = await apiCall("missions/");
    
    // Toutes les missions visibles par le freelance
    const mesMissions = allMissions.filter(m => 
        m.statut === "ouverte" || m.freelance === freelanceData.id
    );
    
    // Récupérer les paiements du freelance
    const paiements = await apiCall("paiements/");
    const mesPaiements = paiements.filter(p => p.freelance === freelanceData.user);
    
    // Récupérer les évaluations reçues
    const evaluations = await apiCall("evaluations/");
    const mesEvaluations = evaluations.filter(e => e.evalue === freelanceData.user);
    
    console.log("Missions (total):", mesMissions.length);
    console.log("Paiements:", mesPaiements.length);
    console.log("Évaluations:", mesEvaluations.length);
    
    // Afficher les statistiques
    displayStats(mesMissions, mesPaiements, mesEvaluations);
    
    // Afficher les missions
    displayMissions(mesMissions);
    
    // Afficher les paiements
    displayPaiements(mesPaiements);
    
    // Afficher les évaluations
    displayEvaluations(mesEvaluations);
}

// Chargement du dashboard
async function loadDashboard() {
    try {
        await getCurrentUser();
        
        if (!freelanceData) {
            document.getElementById("profile-summary").innerHTML = '<div class="empty-message">⚠️ Aucun profil freelance trouvé.</div>';
            return;
        }
        
        // Afficher le profil
        displayProfile();
        
        // Charger toutes les données
        await loadDashboardData();
        
    } catch (error) {
        console.error("Erreur:", error);
        document.getElementById("missions-en-cours-list").innerHTML = '<div class="empty-message">❌ Erreur de chargement</div>';
    }
}

// Afficher le profil
function displayProfile() {
    document.getElementById("freelance-name").textContent = currentUser?.username || "Freelance";
    document.getElementById("hourly-rate").textContent = freelanceData.taux_horaire || "0";
    
    const skillsContainer = document.getElementById("skills-container");
    const competences = freelanceData.competences?.split(",") || [];
    skillsContainer.innerHTML = competences.map(s => 
        `<span class="skill-tag">${s.trim()}</span>`
    ).join("");
}

// Afficher les statistiques
function displayStats(missions, paiements, evaluations) {
    if (!freelanceData) {
        console.log("freelanceData non disponible");
        return;
    }
    
    // Compter uniquement les missions EN COURS du freelance connecté
    const missionsEnCours = missions.filter(m => 
        m.freelance === freelanceData.id && m.statut === "en_cours"
    ).length;
    
    // Revenus : paiements PAYÉS du freelance
    const revenus = paiements
        .filter(p => p.statut === "paye")
        .reduce((sum, p) => sum + (p.montant || 0), 0);
    
    // Note moyenne : évaluations REÇUES
    const noteMoyenne = evaluations.length > 0 
        ? (evaluations.reduce((sum, e) => sum + (e.note || 0), 0) / evaluations.length).toFixed(1)
        : 0;
    
    console.log("Stats:", {
        missionsTotales: missions.length,
        missionsEnCours: missionsEnCours,
        revenus: revenus,
        noteMoyenne: noteMoyenne
    });
    
    document.getElementById("missions-count").textContent = missions.length;
    document.getElementById("missions-en-cours").textContent = missionsEnCours;
    document.getElementById("revenus-totaux").textContent = revenus;
    document.getElementById("note-moyenne").textContent = noteMoyenne;
}

// Afficher les missions
function displayMissions(missions) {
    const container = document.getElementById("missions-en-cours-list");
    
    if (missions.length === 0) {
        container.innerHTML = '<div class="empty-message">📭 Aucune mission disponible</div>';
        return;
    }
    
    container.innerHTML = missions.map(m => {
        let statusClass = "";
        let statusText = "";
        let showTerminerBtn = false;
        
        if (m.statut === "ouverte") {
            if (m.freelance === freelanceData.id) {
                statusClass = "status-attente";
                statusText = "⏳ En attente (acceptation client)";
            } else {
                statusClass = "status-ouverte";
                statusText = "📢 Nouvelle mission";
            }
        } else if (m.statut === "en_cours") {
            statusClass = "status-en-cours";
            statusText = "🟡 En cours";
            showTerminerBtn = true;
        } else if (m.statut === "terminee") {
            statusClass = "status-terminee";
            statusText = "✅ Terminée";
        }
        
        return `
            <div class="mission-item" style="cursor: pointer;" onclick="location.href='detail-mission.html?id=${m.id}'">
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap;">
                    <h3>${m.titre}</h3>
                    <span class="mission-status ${statusClass}">${statusText}</span>
                </div>
                <p>${m.description || "Aucune description"}</p>
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
                    <div style="display: flex; gap: 1rem; font-size: 0.8rem;">
                        <span>💰 Budget: ${m.budget_min}€ - ${m.budget_max}€</span>
                        <span>📅 Date limite: ${formatDate(m.date_limite)}</span>
                    </div>
                    ${showTerminerBtn ? `<button class="btn-terminer-freelance" onclick="event.stopPropagation(); terminerMissionParFreelance(${m.id})">✅ Terminer cette mission</button>` : ''}
                </div>
            </div>
        `;
    }).join("");
}

// Terminer une mission (freelance)
async function terminerMissionParFreelance(missionId) {
    if (!confirm("✅ Voulez-vous marquer cette mission comme terminée ? Un paiement sera automatiquement créé.")) return;
    
    try {
        // 1. Récupérer la mission
        const mission = await apiCall(`missions/${missionId}/`);
        
        console.log("Mission récupérée:", mission);
        
        // 2. Vérifier que la mission est bien assignée au freelance
        if (mission.freelance !== freelanceData.id) {
            alert("❌ Cette mission ne vous est pas assignée");
            return;
        }
        
        // 3. Mettre à jour le statut de la mission
        mission.statut = "terminee";
        const missionUpdated = await apiCall(`missions/${missionId}/`, "PUT", mission);
        console.log("Mission mise à jour:", missionUpdated);
        
        // 4. Créer le paiement
        const numeroFacture = `FACT-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
        
        const paiementData = {
            mission: missionId,
            freelance: mission.freelance,
            client: mission.client,
            montant: parseFloat(mission.budget_min),
            statut: "paye",
            numero_facture: numeroFacture
        };
        
        console.log("Envoi du paiement:", paiementData);
        
        const paiementResult = await apiCall("paiements/", "POST", paiementData);
        console.log("Résultat paiement:", paiementResult);
        
        if (paiementResult && paiementResult.id) {
            alert("✅ Mission terminée ! Paiement enregistré.");
            
            // 5. Recharger les données
            await loadDashboardData();
        } else {
            alert("⚠️ Mission terminée mais paiement non enregistré.");
        }
        
    } catch (error) {
        console.error("Erreur détaillée:", error);
        alert(`❌ Erreur: ${error.message}`);
    }
}

// Formater une date
function formatDate(dateString) {
    if (!dateString) return "Non définie";
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR");
}

// Afficher les paiements
function displayPaiements(paiements) {
    const container = document.getElementById("paiements-list");
    
    if (paiements.length === 0) {
        container.innerHTML = '<div class="empty-message">💰 Aucun paiement pour le moment</div>';
        return;
    }
    
    container.innerHTML = paiements.map(p => `
        <div class="payment-item">
            <div>
                <strong>Mission #${p.mission}</strong><br>
                <small>Facture: ${p.numero_facture}</small>
            </div>
            <div class="payment-amount">${p.montant} €</div>
            <span class="payment-status ${p.statut === 'paye' ? 'status-paye' : 'status-attente'}">
                ${p.statut === 'paye' ? '✅ Payé' : '⏳ En attente'}
            </span>
        </div>
    `).join("");
}

// Afficher les évaluations
function displayEvaluations(evaluations) {
    const container = document.getElementById("evaluations-list");
    
    if (evaluations.length === 0) {
        container.innerHTML = '<div class="empty-message">⭐ Aucune évaluation pour le moment</div>';
        return;
    }
    
    container.innerHTML = evaluations.map(e => `
        <div class="evaluation-item">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap;">
                <div>
                    <strong>${e.evaluateur_details?.username || "Client"}</strong>
                    <div class="rating">${"★".repeat(e.note)}${"☆".repeat(5-e.note)}</div>
                </div>
                <small>${new Date(e.cree_le).toLocaleDateString()}</small>
            </div>
            <p style="margin-top: 0.5rem;">${e.commentaire || "Pas de commentaire"}</p>
        </div>
    `).join("");
}

// Vérifier si l'utilisateur est connecté
function checkAuth() {
    const token = getToken();
    if (!token) {
        window.location.href = "login.html";
    }
}

// Initialisation
document.addEventListener("DOMContentLoaded", () => {
    checkAuth();
    loadDashboard();
});