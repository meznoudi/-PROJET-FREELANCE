// Configuration
const API_URL = "http://127.0.0.1:8000/api";
let currentUser = null;
let currentConversation = null;
let conversations = [];

// Récupérer le token
function getToken() {
    return localStorage.getItem("access_token");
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
        console.error("Erreur getCurrentUser:", error);
        return null;
    }
}

// Récupérer les missions de l'utilisateur
async function getMissions() {
    const missions = await apiCall("missions/");
    return missions.filter(m => 
        m.client === currentUser.id || m.freelance === currentUser.id
    );
}

// Récupérer les messages d'une mission
async function getMessages(missionId) {
    try {
        return await apiCall(`messages/mission/${missionId}/`);
    } catch (error) {
        console.error("Erreur getMessages:", error);
        return [];
    }
}

// Récupérer le nom de l'interlocuteur (version corrigée)
async function getInterlocuteurInfo(mission) {
    // Récupérer tous les freelances et users pour avoir les noms
    const freelances = await apiCall("freelances/");
    const users = await apiCall("users/");
    
    if (mission.client === currentUser.id) {
        // Je suis le client, l'interlocuteur est le freelance
        if (!mission.freelance) {
            return { nom: "📭 Aucun freelance assigné", id: null };
        }
        const freelance = freelances.find(f => f.id === mission.freelance);
        if (freelance && freelance.user_details) {
            return { nom: freelance.user_details.username, id: mission.freelance };
        }
        return { nom: `Freelance #${mission.freelance}`, id: mission.freelance };
    } else {
        // Je suis le freelance, l'interlocuteur est le client
        const client = users.find(u => u.id === mission.client);
        return { nom: client ? client.username : `Client #${mission.client}`, id: mission.client };
    }
}

// Charger les conversations (version corrigée)
async function loadConversations() {
    const container = document.getElementById("conversations-list");
    
    try {
        const missions = await getMissions();
        
        if (missions.length === 0) {
            container.innerHTML = '<div class="empty-chat">📭 Aucune conversation</div>';
            return;
        }
        
        // Construire la liste des conversations
        conversations = [];
        
        for (const mission of missions) {
            const interlocuteurInfo = await getInterlocuteurInfo(mission);
            
            // N'ajouter que les conversations avec un interlocuteur valide
            if (interlocuteurInfo.id) {
                conversations.push({
                    id: mission.id,
                    titre: mission.titre,
                    interlocuteur: interlocuteurInfo.nom,
                    interlocuteurId: interlocuteurInfo.id
                });
            }
        }
        
        if (conversations.length === 0) {
            container.innerHTML = '<div class="empty-chat">💬 Aucune conversation. Attendez qu\'un freelance postule à vos missions.</div>';
            return;
        }
        
        container.innerHTML = conversations.map(conv => `
            <div class="conversation-item" onclick="selectConversation(${conv.id})">
                <div class="conversation-name">${conv.interlocuteur}</div>
                <div class="conversation-last">${conv.titre}</div>
            </div>
        `).join("");
        
    } catch (error) {
        console.error("Erreur loadConversations:", error);
        container.innerHTML = '<div class="empty-chat">❌ Erreur de chargement</div>';
    }
}

// Sélectionner une conversation
async function selectConversation(missionId) {
    currentConversation = conversations.find(c => c.id === missionId);
    if (!currentConversation) return;
    
    console.log("Conversation sélectionnée:", currentConversation);
    console.log("Mission ID:", currentConversation.id);
    console.log("Interlocuteur ID:", currentConversation.interlocuteurId);
    
    // Mettre à jour l'affichage
    document.getElementById("chat-header").textContent = `💬 ${currentConversation.interlocuteur}`;
    document.getElementById("chat-input").style.display = "flex";
    
    // Charger les messages
    await loadMessages(missionId);
}

// Charger les messages d'une mission
async function loadMessages(missionId) {
    const container = document.getElementById("chat-messages");
    container.innerHTML = '<div class="loading">Chargement...</div>';
    
    try {
        const messages = await getMessages(missionId);
        
        if (!messages || messages.length === 0) {
            container.innerHTML = '<div class="empty-chat">💬 Aucun message. Commencez la conversation !</div>';
            return;
        }
        
        container.innerHTML = messages.map(msg => `
            <div class="message ${msg.expediteur === currentUser.id ? 'sent' : 'received'}">
                ${escapeHtml(msg.contenu)}
                <div class="message-info">
                    ${new Date(msg.date_envoi).toLocaleString()}
                    ${msg.expediteur === currentUser.id ? '• Envoyé' : ''}
                </div>
            </div>
        `).reverse().join("");
        
        // Scroller en bas
        container.scrollTop = container.scrollHeight;
        
    } catch (error) {
        console.error("Erreur loadMessages:", error);
        container.innerHTML = '<div class="empty-chat">❌ Erreur de chargement des messages</div>';
    }
}

// Fonction utilitaire pour échapper le HTML
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Envoyer un message (version corrigée)
async function envoyerMessage() {
    const input = document.getElementById("message-input");
    const contenu = input.value.trim();
    
    console.log("=== DÉBUT ENVOI MESSAGE ===");
    console.log("Contenu du message:", contenu);
    
    if (!contenu) {
        console.log("❌ Message vide");
        return;
    }
    
    if (!currentConversation) {
        console.log("❌ Aucune conversation sélectionnée");
        alert("Veuillez sélectionner une conversation");
        return;
    }
    
    if (!currentConversation.interlocuteurId) {
        console.log("❌ Pas d'interlocuteur valide");
        alert("Cette mission n'a pas encore de freelance assigné");
        return;
    }
    
    const messageData = {
        mission: currentConversation.id,
        destinataire: currentConversation.interlocuteurId,
        contenu: contenu
    };
    
    console.log("📤 Données à envoyer:", JSON.stringify(messageData, null, 2));
    console.log("🔑 Token utilisé:", getToken() ? "Présent" : "MANQUANT");
    
    try {
        const response = await fetch(`${API_URL}/messages/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${getToken()}`
            },
            body: JSON.stringify(messageData)
        });
        
        console.log("📡 Status réponse:", response.status);
        console.log("📡 Status texte:", response.statusText);
        
        const responseText = await response.text();
        console.log("📄 Réponse brute:", responseText);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${responseText}`);
        }
        
        const data = JSON.parse(responseText);
        console.log("✅ Message envoyé avec succès:", data);
        
        input.value = "";
        await loadMessages(currentConversation.id);
        
    } catch (error) {
        console.error("❌ ERREUR DÉTAILLÉE:", error);
        console.error("❌ Message d'erreur:", error.message);
        alert("❌ Erreur lors de l'envoi: " + error.message);
    }
    
    console.log("=== FIN ENVOI MESSAGE ===");
}

// Mettre à jour le lien du dashboard
function updateDashboardLink() {
    const link = document.getElementById("dashboard-link");
    if (currentUser && currentUser.role === "client") {
        link.href = "dashboard-client.html";
    } else {
        link.href = "dashboard-freelance.html";
    }
}

// Initialisation
async function init() {
    if (!getToken()) {
        window.location.href = "login.html";
        return;
    }
    
    currentUser = await getCurrentUser();
    if (!currentUser) {
        window.location.href = "login.html";
        return;
    }
    
    console.log("Utilisateur connecté:", currentUser);
    
    updateDashboardLink();
    await loadConversations();
}

// Rafraîchir les messages toutes les 5 secondes
let refreshInterval = setInterval(async () => {
    if (currentConversation) {
        await loadMessages(currentConversation.id);
    }
}, 5000);

// Démarrer
init();