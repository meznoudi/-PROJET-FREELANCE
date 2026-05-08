async function displayCandidatures() {
    const container = document.getElementById("candidatures-container");
    
    try {
        currentUser = await getCurrentUser();
        console.log("Utilisateur connecté:", currentUser);
        
        if (!currentUser || currentUser.role !== "client") {
            container.innerHTML = '<div class="empty-message">⚠️ Accès réservé aux clients</div>';
            return;
        }
        
        // Récupérer toutes les missions
        const allMissions = await apiCall("missions/");
        console.log("Toutes les missions:", allMissions);
        
        // Filtrer les missions du client
        const mesMissions = allMissions.filter(m => m.client === currentUser.id);
        console.log("Mes missions:", mesMissions);
        
        // Filtrer les missions avec un freelance assigné (candidature en attente)
        const missionsAvecCandidatures = mesMissions.filter(m => m.freelance !== null && m.freelance !== undefined && m.statut === "ouverte");
        console.log("Missions avec candidatures:", missionsAvecCandidatures);
        
        if (missionsAvecCandidatures.length === 0) {
            container.innerHTML = '<div class="empty-message">📭 Aucune candidature pour le moment</div>';
            return;
        }
        
        const freelanceMap = await getAllFreelances();
        console.log("Map des freelances:", freelanceMap);
        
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
        console.error("Erreur détaillée:", error);
        container.innerHTML = `<div class="empty-message">❌ Erreur: ${error.message}</div>`;
    }
}