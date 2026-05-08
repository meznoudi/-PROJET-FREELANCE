// Configuration
const API_URL = "http://127.0.0.1:8000/api";
let authToken = null;
let currentUser = null;
let freelanceData = null;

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

// Récupérer le profil freelance (si freelance)
async function getFreelanceProfile(userId) {
    try {
        const freelances = await apiCall("freelances/");
        const freelance = freelances.find(f => f.user === userId);
        return freelance;
    } catch (error) {
        return null;
    }
}

// Mettre à jour le lien du dashboard
function updateDashboardLink() {
    const link = document.getElementById("dashboard-link").querySelector("a");
    if (currentUser.role === "client") {
        link.href = "dashboard-client.html";
    } else if (currentUser.role === "freelance") {
        link.href = "dashboard-freelance.html";
    }
}

// Charger le profil
async function loadProfile() {
    try {
        currentUser = await getCurrentUser();
        if (!currentUser) {
            window.location.href = "login.html";
            return;
        }
        
        updateDashboardLink();
        
        // Afficher les infos de base
        document.getElementById("username").textContent = currentUser.username;
        document.getElementById("email").textContent = currentUser.email;
        document.getElementById("edit-username").value = currentUser.username;
        document.getElementById("edit-email").value = currentUser.email;
        document.getElementById("edit-phone").value = currentUser.phone || "";
        document.getElementById("edit-address").value = currentUser.address || "";
        
        // Afficher le rôle
        const roleBadge = document.getElementById("role-badge");
        if (currentUser.role === "client") {
            roleBadge.textContent = "Client";
            roleBadge.className = "role-badge role-client";
            document.getElementById("avatar").textContent = "🏢";
        } else if (currentUser.role === "freelance") {
            roleBadge.textContent = "Freelance";
            roleBadge.className = "role-badge role-freelance";
            document.getElementById("avatar").textContent = "👨‍💻";
            
            // Afficher la section freelance
            document.getElementById("freelance-section").style.display = "block";
            
            // Charger les données freelance
            freelanceData = await getFreelanceProfile(currentUser.id);
            if (freelanceData) {
                document.getElementById("edit-competences").value = freelanceData.competences || "";
                document.getElementById("edit-taux").value = freelanceData.taux_horaire || "";
                document.getElementById("edit-experience").value = freelanceData.annees_experience || "";
                document.getElementById("edit-bio").value = freelanceData.bio || "";
                document.getElementById("edit-disponible").value = freelanceData.disponible ? "true" : "false";
            }
        }
        
        document.getElementById("loading").style.display = "none";
        document.getElementById("profile-content").style.display = "block";
        
    } catch (error) {
        console.error("Erreur:", error);
        document.getElementById("loading").innerHTML = "❌ Erreur de chargement du profil";
    }
}

// Enregistrer les modifications
async function saveProfile(event) {
    event.preventDefault();
    const messageDiv = document.getElementById("message");
    
    const email = document.getElementById("edit-email").value;
    const phone = document.getElementById("edit-phone").value;
    const address = document.getElementById("edit-address").value;
    
    messageDiv.style.display = "block";
    messageDiv.className = "message";
    messageDiv.textContent = "⏳ Enregistrement en cours...";
    
    try {
        // Mettre à jour l'utilisateur
        await apiCall(`users/${currentUser.id}/`, "PUT", {
            id: currentUser.id,
            username: currentUser.username,
            email: email,
            phone: phone,
            address: address,
            role: currentUser.role
        });
        
        // Mettre à jour le freelance si applicable
        if (currentUser.role === "freelance" && freelanceData) {
            const competences = document.getElementById("edit-competences").value;
            const taux_horaire = parseFloat(document.getElementById("edit-taux").value);
            const annees_experience = parseInt(document.getElementById("edit-experience").value);
            const bio = document.getElementById("edit-bio").value;
            const disponible = document.getElementById("edit-disponible").value === "true";
            
            await apiCall(`freelances/${freelanceData.id}/`, "PUT", {
                ...freelanceData,
                competences: competences,
                taux_horaire: taux_horaire,
                annees_experience: annees_experience,
                bio: bio,
                disponible: disponible
            });
        }
        
        messageDiv.className = "message success";
        messageDiv.textContent = "✅ Profil mis à jour avec succès !";
        
        setTimeout(() => {
            messageDiv.style.display = "none";
        }, 3000);
        
    } catch (error) {
        console.error("Erreur:", error);
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Erreur lors de la mise à jour";
    }
}

// ========== VERSION CORRIGÉE : Changer le mot de passe ==========
async function changerMotDePasse() {
    const currentPassword = document.getElementById("current-password").value;
    const newPassword = document.getElementById("new-password").value;
    const confirmPassword = document.getElementById("confirm-password").value;
    const messageDiv = document.getElementById("message");
    
    if (!currentPassword || !newPassword || !confirmPassword) {
        messageDiv.style.display = "block";
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Veuillez remplir tous les champs";
        return;
    }
    
    if (newPassword !== confirmPassword) {
        messageDiv.style.display = "block";
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Les nouveaux mots de passe ne correspondent pas";
        return;
    }
    
    if (newPassword.length < 4) {
        messageDiv.style.display = "block";
        messageDiv.className = "message error";
        messageDiv.textContent = "❌ Le mot de passe doit contenir au moins 4 caractères";
        return;
    }
    
    messageDiv.style.display = "block";
    messageDiv.className = "message";
    messageDiv.textContent = "⏳ Changement en cours...";
    
    try {
        // Utiliser l'endpoint dédié au changement de mot de passe
        const response = await fetch(`${API_URL}/users/change-password/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${getToken()}`
            },
            body: JSON.stringify({
                current_password: currentPassword,
                new_password: newPassword,
                confirm_password: confirmPassword
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            messageDiv.className = "message success";
            messageDiv.textContent = "✅ Mot de passe changé avec succès ! Vous allez être redirigé.";
            
            // Vider les champs
            document.getElementById("current-password").value = "";
            document.getElementById("new-password").value = "";
            document.getElementById("confirm-password").value = "";
            
            // Déconnecter après 2 secondes
            setTimeout(() => {
                logout();
            }, 2000);
        } else {
            throw new Error(data.error || data.current_password || "Erreur lors du changement");
        }
        
    } catch (error) {
        console.error("Erreur:", error);
        messageDiv.className = "message error";
        messageDiv.textContent = error.message;
    }
}

// Initialisation
document.addEventListener("DOMContentLoaded", () => {
    if (!getToken()) {
        window.location.href = "login.html";
    }
    loadProfile();
    document.getElementById("profileForm").addEventListener("submit", saveProfile);
});