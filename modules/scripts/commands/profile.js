const config = require("../../../config.json");
const db = require("../../lib/db");

module.exports.config = {
  name: "profile", author: "Davbot", version: "1.0", category: "Info",
  description: "Affiche ton profil : nom, ID, rôle, activité.",
  usage: "profile", aliases: ["whoami", "me", "profil"], adminOnly: false, usePrefix: true, cooldown: 5,
};

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const name = (await db.getName(id)) || "Inconnu";
  const u = db.get(id) || {};
  const fmtDate = (t) => (t ? new Date(t).toLocaleString("fr-FR") : "—");
  const role = config.ADMINS.includes(id) ? "👑 Administrateur" : "👤 Utilisateur";
  await api.sendMessage(
    `🪪 Ton profil\n\n👤 Nom : ${name}\n🔑 ID : ${id}\n🏅 Rôle : ${role}\n💬 Messages : ${u.count || 0}\n📅 Première visite : ${fmtDate(u.firstSeen)}`,
    id
  );
};
