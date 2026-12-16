// Alerte les propriétaires quand un nouvel utilisateur écrit au bot pour la première fois.
const db = require("../../lib/db");
const { owners, notifyOwners } = require("../../lib/notify");

// Mêmes types d'événements que le suivi des utilisateurs (page/handler.js)
const TRACKED = ["message", "message_reply", "attachments", "postback", "quick_reply"];

module.exports.config = {
  name: "Alerte nouvel utilisateur",
  author: "Davbot",
  version: "1.0",
  description: "Prévient les propriétaires quand un nouvel utilisateur écrit au bot pour la première fois.",
  selfListen: false,
};

module.exports.run = async function ({ event }) {
  if (!TRACKED.includes(event.type)) return;
  if (event.message && event.message.is_echo) return;
  const id = event.sender && event.sender.id;
  const user = id ? db.get(id) : null;
  // db.touch a déjà compté ce message : compteur à 1 = premier message de cette personne
  if (!user || user.count !== 1) return;
  if (owners().includes(String(id))) return; // pas d'alerte pour le propriétaire lui-même
  // Nom Facebook récupéré en arrière-plan, sans bloquer les autres événements
  db.getName(id).then((name) => notifyOwners(`Nouvel utilisateur : ${name || "sans nom"} (ID ${id})`));
};
