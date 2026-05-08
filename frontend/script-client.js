// Configuration
const API_URL = "http://127.0.0.1:8000/api";
let authToken = null;
let currentUser = null;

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

// ========== RÉCUPÉRER L'UTILISATEUR CLIENT CONNECTÉ ==========
async function getCurrentClient() {
    const token = getToken();
    if (!token) return null;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userId = payload.user_id;
        const user = await apiCall(`users/${userId}/`);
        
        if (user.role !== "client") {
            console.log("L'utilisateur n'est pas un client, redirection...");
            window.location.href = "dashboard-freelance.html";
            return null;
        }
        
        currentUser = user;
        console.log("✅ Client connecté:", currentUser);
        return user;
        
    } catch (error) {
        console.error("Erreur dans getCurrentClient:", error);
        return null;
    }
}

// Formater une date
function formatDate(dateString) {
    if (!dateString) return "Non définie";
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR");
}

// Afficher le profil
function displayProfile() {
    document.getElementById("client-name").textContent = currentUser.username;
    document.getElementById("client-email").textContent = currentUser.email;
    const date = new Date(currentUser.date_joined);
    document.getElementById("member-since").textContent = date.toLocaleDateString("fr-FR");
}

// Afficher les statistiques
function displayStats(missions, paiements, evaluations) {
    const missionsTerminees = missions.filter(m => m.statut === "terminee").length;
    
    // Calculer les dépenses à partir des paiements (pas des missions)
    const depenses = paiements
        .filter(p => p.statut === "paye")
        .reduce((sum, p) => sum + p.montant, 0);
    
    // Nombre de freelances différents collaborés
    const freelancesUniques = new Set(missions.map(m => m.freelance).filter(f => f));
    
    document.getElementById("missions-count").textContent = missions.length;
    document.getElementById("missions-terminees").textContent = missionsTerminees;
    document.getElementById("depenses-totales").textContent = depenses;
    document.getElementById("freelances-collab").textContent = freelancesUniques.size;
}

// ========== AFFICHER UNIQUEMENT LES MISSIONS EN COURS DE PRÉPARATION ==========
function displayMissions(missions, freelanceMap) {
    const container = document.getElementById("mes-missions-list");
    
    // ✅ FILTRE : Ne garder que les missions en préparation (ouverte ou en cours)
    const missionsEnPreparation = missions.filter(m => m.statut === "ouverte" || m.statut === "en_cours");
    
    if (missionsEnPreparation.length === 0) {
        container.innerHTML = '<div class="empty-message">📭 Aucune mission en cours de préparation</div>';
        return;
    }
    
    container.innerHTML = missionsEnPreparation.map(m => {
        let statusClass = "status-ouverte";
        let statusText = "Ouverte";
        if (m.statut === "en_cours") {
            statusClass = "status-en-cours";
            statusText = "En cours";
        }
        
        return `
            <div class="mission-item" style="cursor: pointer;" onclick="location.href='detail-mission.html?id=${m.id}'">
                <div class="mission-header">
                    <h3>${m.titre}</h3>
                    <span class="mission-status ${statusClass}">${statusText}</span>
                </div>
                <p>${m.description || "Aucune description"}</p>
                <div style="display: flex; gap: 1rem; margin-top: 0.5rem; font-size: 0.8rem; flex-wrap: wrap;">
                    <span>💰 Budget: ${m.budget_min}€ - ${m.budget_max}€</span>
                    <span>📅 Date limite: ${formatDate(m.date_limite)}</span>
                    ${m.freelance ? `<span>👤 Freelance: ${freelanceMap[m.freelance] || "Assigné"}</span>` : ''}
                </div>
                <div style="margin-top: 0.5rem;">
                    <span class="freelance-tag">📌 ${m.competences_requises || "Compétences non spécifiées"}</span>
                </div>
            </div>
        `;
    }).join("");
}

// Afficher les paiements
function displayPaiements(paiements) {
    const container = document.getElementById("paiements-list");
    
    if (paiements.length === 0) {
        container.innerHTML = '<div class="empty-message">💰 Aucun paiement effectué</div>';
        return;
    }
    
    container.innerHTML = paiements.map(p => `
        <div class="payment-item">
            <div>
                <strong>Mission #${p.mission}</strong><br>
                <small>Facture: ${p.numero_facture}</small>
            </div>
            <div class="payment-amount">${p.montant} €</div>
            <span class="payment-status status-paye">
                ${p.statut === 'paye' ? '✅ Payé' : '⏳ En attente'}
            </span>
        </div>
    `).join("");
}

// Afficher les évaluations
function displayEvaluations(evaluations, freelanceMap) {
    const container = document.getElementById("evaluations-list");
    
    if (evaluations.length === 0) {
        container.innerHTML = '<div class="empty-message">⭐ Vous n\'avez pas encore donné d\'évaluations</div>';
        return;
    }
    
    container.innerHTML = evaluations.map(e => `
        <div class="evaluation-item">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap;">
                <div>
                    <strong>Freelance: ${freelanceMap[e.evalue] || "Freelance"}</strong>
                    <div class="rating">${"★".repeat(e.note)}${"☆".repeat(5-e.note)}</div>
                </div>
                <small>${formatDate(e.cree_le)}</small>
            </div>
            <p style="margin-top: 0.5rem;">${e.commentaire || "Pas de commentaire"}</p>
        </div>
    `).join("");
}

// ========== RECOMMANDATIONS IA ==========

async function loadRecommendationsForMission(missionId) {
    const container = document.getElementById("recommendations-list");
    
    if (!container) return;
    
    container.innerHTML = '<div class="loading">🤖 Calcul des recommandations...</div>';
    
    try {
        const response = await fetch(`${API_URL}/recommendations/freelances-for-mission/${missionId}/`, {
            headers: { "Authorization": `Bearer ${getToken()}` }
        });
        
        if (response.ok) {
            const recommendations = await response.json();
            displayRecommendations(recommendations);
        } else {
            container.innerHTML = '<div class="empty-message">🤖 Aucune recommandation disponible</div>';
        }
    } catch (error) {
        console.error("Erreur recommandations:", error);
        container.innerHTML = '<div class="empty-message">❌ Erreur de chargement des recommandations</div>';
    }
}

function displayRecommendations(recommendations) {
    const container = document.getElementById("recommendations-list");
    
    if (!recommendations || recommendations.length === 0) {
        container.innerHTML = '<div class="empty-message">🤖 Aucune recommandation pour le moment</div>';
        return;
    }
    
    container.innerHTML = recommendations.map(rec => `
        <div class="card" style="margin-bottom: 1rem;">
            <h3>👤 ${rec.user_details?.username || "Freelance"}</h3>
            <div style="display: flex; gap: 1rem; flex-wrap: wrap; margin: 0.5rem 0;">
                <span style="background: #e0e7ff; padding: 0.2rem 0.5rem; border-radius: 20px;">🎯 Score: ${rec.score}%</span>
                <span style="background: #d1fae5; padding: 0.2rem 0.5rem; border-radius: 20px;">💰 ${rec.taux_horaire}€/h</span>
                ${rec.disponible ? '<span style="background: #d1fae5; padding: 0.2rem 0.5rem; border-radius: 20px;">✅ Disponible</span>' : '<span style="background: #fee2e2; padding: 0.2rem 0.5rem; border-radius: 20px;">❌ Indisponible</span>'}
            </div>
            <p><strong>Compétences:</strong> ${rec.competences || "Non renseigné"}</p>
            <p><strong>Compétences communes:</strong> <span style="color: #667eea;">${rec.matching_skills.join(', ') || "Aucune"}</span></p>
        </div>
    `).join("");
}

// ========== CHARGEMENT PRINCIPAL ==========
async function loadDashboard() {
    try {
        await getCurrentClient();
        
        if (!currentUser) {
            document.getElementById("profile-summary").innerHTML = '<div class="empty-message">⚠️ Aucun profil client trouvé.</div>';
            return;
        }
        
        displayProfile();
        
        // Récupérer toutes les missions
        const allMissions = await apiCall("missions/");
        console.log("Toutes les missions:", allMissions);
        console.log("Mon ID (client):", currentUser.id);
        
        // Filtrer les missions du client connecté
        const mesMissions = allMissions.filter(m => {
            const match = Number(m.client) === Number(currentUser.id);
            console.log(`Mission "${m.titre}": client ID = ${m.client}, mon ID = ${currentUser.id} -> ${match ? 'OK' : 'PAS A MOI'}`);
            return match;
        });
        console.log("Mes missions après filtrage client:", mesMissions);
        
        // Récupérer les paiements
        const allPaiements = await apiCall("paiements/");
        const mesPaiements = allPaiements.filter(p => Number(p.client) === Number(currentUser.id));
        
        // Récupérer les évaluations
        const allEvaluations = await apiCall("evaluations/");
        const mesEvaluations = allEvaluations.filter(e => Number(e.evaluateur) === Number(currentUser.id));
        
        // Récupérer les freelances pour les noms
        const freelances = await apiCall("freelances/");
        const freelanceMap = {};
        freelances.forEach(f => {
            freelanceMap[f.id] = f.user_details?.username || `Freelance #${f.id}`;
        });
        
        // Afficher les statistiques (sur TOUTES les missions du client)
        displayStats(mesMissions, mesPaiements, mesEvaluations);
        
        // ✅ Afficher uniquement les missions en préparation
        displayMissions(mesMissions, freelanceMap);
        
        // Charger les recommandations pour la première mission en cours de préparation
        const missionsActives = mesMissions.filter(m => m.statut === "ouverte" || m.statut === "en_cours");
        if (missionsActives.length > 0) {
            await loadRecommendationsForMission(missionsActives[0].id);
        }
        
        // Afficher les paiements
        displayPaiements(mesPaiements);
        
        // Afficher les évaluations
        displayEvaluations(mesEvaluations, freelanceMap);
        
    } catch (error) {
        console.error("Erreur dans loadDashboard:", error);
        document.getElementById("mes-missions-list").innerHTML = '<div class="empty-message">❌ Erreur de chargement</div>';
    }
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