// Notifications : alertes envoyées aux propriétaires (ADMINS de config.json) et envoi à un utilisateur précis
const config = require("../../config.json");

// Propriétaires : IDs numériques listés dans ADMINS (les entrées vides sont ignorées)
function owners() {
  return (config.ADMINS || []).map(String).filter((id) => /^\d+$/.test(id));
}

// Envoie une alerte à chaque propriétaire. Ne lève jamais d'erreur.
function notifyOwners(text) {
  for (const id of owners()) {
    api.sendMessage(`🔔 ${text}`, id).catch((e) => console.error("Alerte propriétaire impossible :", (e && e.message) || e));
  }
}

// Envoie une notification à un utilisateur. Renvoie true si elle est partie, false sinon.
async function notifyUser(id, text) {
  try {
    await api.sendMessage(text, id);
    return true;
  } catch (e) {
    console.error("Notification utilisateur impossible :", (e && e.message) || e);
    return false;
  }
}

module.exports = { owners, notifyOwners, notifyUser };
