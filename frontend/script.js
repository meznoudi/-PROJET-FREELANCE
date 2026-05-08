// Configuration
const API_URL = "http://127.0.0.1:8000/api";
let authToken = null;

// Stocker le token dans localStorage
function saveToken(token) {
    localStorage.setItem("access_token", token);
    authToken = token;
}

// Récupérer le token stocké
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
        throw new Error("Session expirée, veuillez vous reconnecter");
    }
    
    return response.json();
}

// Connexion avec redirection selon le rôle
async function login(username, password) {
    try {
        const response = await fetch("http://127.0.0.1:8000/api/token/", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ username, password }),
        });
        
        if (response.ok) {
            const data = await response.json();
            saveToken(data.access);
            
            // Récupérer les infos utilisateur
            const usersResponse = await fetch("http://127.0.0.1:8000/api/users/", {
                headers: {
                    "Authorization": `Bearer ${data.access}`
                }
            });
            
            if (usersResponse.ok) {
                const users = await usersResponse.json();
                // Chercher l'utilisateur correspondant
                const currentUser = users.find(u => u.username === username);
                console.log("Utilisateur trouvé:", currentUser);
                
                // Redirection basée sur le rôle
                if (currentUser && currentUser.role === "freelance") {
                    console.log("Redirection vers dashboard-freelance.html");
                    window.location.href = "dashboard-freelance.html";
                } else if (currentUser && currentUser.role === "client") {
                    console.log("Redirection vers dashboard-client.html");
                    window.location.href = "dashboard-client.html";
                } else {
                    console.log("Rôle non reconnu, redirection par défaut");
                    window.location.href = "dashboard.html";
                }
            } else {
                console.error("Impossible de récupérer les utilisateurs");
                window.location.href = "dashboard.html";
            }
            return true;
        } else {
            throw new Error("Nom d'utilisateur ou mot de passe incorrect");
        }
    } catch (error) {
        console.error("Erreur de connexion:", error);
        throw error;
    }
}

// Gestion du formulaire de connexion
if (document.getElementById("loginForm")) {
    document.getElementById("loginForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const username = document.getElementById("username").value;
        const password = document.getElementById("password").value;
        const errorDiv = document.getElementById("error");
        
        try {
            await login(username, password);
            // ✅ La redirection est déjà gérée dans la fonction login()
            // Ne pas ajouter de redirection ici !
        } catch (error) {
            errorDiv.textContent = error.message;
        }
    });
}

// Chargement du dashboard générique
if (window.location.pathname.includes("dashboard.html") && !window.location.pathname.includes("dashboard-freelance") && !window.location.pathname.includes("dashboard-client")) {
    document.addEventListener("DOMContentLoaded", async () => {
        try {
            const freelances = await apiCall("freelances/");
            const missions = await apiCall("missions/");
            displayData(freelances, missions);
        } catch (error) {
            console.error("Erreur:", error);
            window.location.href = "login.html";
        }
    });
}

function displayData(freelances, missions) {
    const container = document.getElementById("dashboard-content");
    if (!container) return;
    
    const freelancesList = Array.isArray(freelances) ? freelances : (freelances.results || []);
    const missionsList = Array.isArray(missions) ? missions : (missions.results || []);
    
    container.innerHTML = `
        <div class="stats">
            <div class="stat-card">
                <h3>Freelances</h3>
                <p>${freelancesList.length}</p>
            </div>
            <div class="stat-card">
                <h3>Missions</h3>
                <p>${missionsList.length}</p>
            </div>
        </div>
        
        <div class="section">
            <h2>Freelances disponibles</h2>
            <div class="card-list">
                ${formatFreelances(freelancesList)}
            </div>
        </div>
        
        <div class="section">
            <h2>Missions récentes</h2>
            <div class="card-list">
                ${formatMissions(missionsList)}
            </div>
        </div>
    `;
}

function formatFreelances(freelances) {
    if (freelances.length === 0) return "<p>Aucun freelance disponible</p>";
    
    return freelances.map(f => `
        <div class="card">
            <h3>${f.user_details?.username || "Freelance"}</h3>
            <p><strong>Compétences:</strong> ${f.competences || "Non renseigné"}</p>
            <p><strong>Taux horaire:</strong> ${f.taux_horaire}€</p>
            <p><strong>Disponible:</strong> ${f.disponible ? "✅ Oui" : "❌ Non"}</p>
        </div>
    `).join("");
}

function formatMissions(missions) {
    if (missions.length === 0) return "<p>Aucune mission disponible</p>";
    
    return missions.map(m => `
        <div class="card">
            <h3>${m.titre || "Mission"}</h3>
            <p>${m.description || ""}</p>
            <p><strong>Budget:</strong> ${m.budget_min}€ - ${m.budget_max}€</p>
            <p><strong>Statut:</strong> ${m.statut || "Ouverte"}</p>
        </div>
    `).join("");
}