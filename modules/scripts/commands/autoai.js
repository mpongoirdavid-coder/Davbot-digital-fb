const db = require("../../lib/db");

module.exports.config = {
  name: "autoai", author: "Davbot", version: "1.0", category: "Admin",
  description: "Active ou désactive les réponses automatiques de l'IA (sans préfixe).",
  usage: "autoai on | off", adminOnly: true, usePrefix: true, cooldown: 2,
};

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const arg = (args[0] || "").toLowerCase();
  if (arg === "on" || arg === "off") db.settings.set("autoAI", arg === "on");
  else if (arg) return api.sendMessage("Usage : +autoai on | off", id);
  await api.sendMessage(`🤖 IA automatique : ${db.settings.get("autoAI") ? "✅ activée" : "⛔ désactivée"}`, id);
};
