const db = require("../../lib/db");

module.exports.config = {
  name: "unban", author: "Davbot", version: "1.0", category: "Admin",
  description: "Débannit un utilisateur.",
  usage: "unban <ID>", adminOnly: true, usePrefix: true, cooldown: 2,
};

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const target = (args[0] || "").trim();
  if (!/^\d+$/.test(target)) return api.sendMessage("❌ Usage : +unban <ID>", id);
  if (!db.isBanned(target)) return api.sendMessage(`ℹ️ ${target} n'est pas banni.`, id);
  db.setBanned(target, false);
  await api.sendMessage(`✅ ${target} est débanni.`, id);
};
