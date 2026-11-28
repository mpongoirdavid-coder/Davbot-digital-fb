const config = require("../../../config.json");
const db = require("../../lib/db");

module.exports.config = {
  name: "ban", author: "Davbot", version: "1.0", category: "Admin",
  description: "Bannit un utilisateur (le bot l'ignore). Sans argument : liste des bannis.",
  usage: "ban <ID> | ban", adminOnly: true, usePrefix: true, cooldown: 2,
};

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const target = (args[0] || "").trim();
  if (!target) {
    const banned = db.all().filter((u) => u.banned);
    if (!banned.length) return api.sendMessage("🚫 Aucun utilisateur banni.", id);
    return api.sendMessage(`🚫 Bannis (${banned.length}) :\n\n${banned.map((u) => `• ${u.name || "Inconnu"} — ${u.id}`).join("\n")}`, id);
  }
  if (!/^\d+$/.test(target)) return api.sendMessage("❌ ID invalide. Usage : +ban <ID>", id);
  if (config.ADMINS.includes(target)) return api.sendMessage("⚠️ Impossible de bannir un admin.", id);
  db.setBanned(target, true);
  await api.sendMessage(`🚫 ${target} est banni.`, id);
};
