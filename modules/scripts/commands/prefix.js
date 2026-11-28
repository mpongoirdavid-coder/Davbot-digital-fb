const config = require("../../../config.json");

module.exports.config = {
  name: "prefix", author: "Davbot", version: "1.0", category: "Info",
  description: "Affiche le préfixe des commandes.",
  usage: "prefix", adminOnly: false, usePrefix: false, cooldown: 5,
};

module.exports.run = async function ({ event }) {
  await api.sendMessage(`🔹 Préfixe : ${config.PREFIX}\n💡 ${config.PREFIX}help pour la liste des commandes.\n🤖 Pour parler à l'IA, écris simplement ton message (sans préfixe).`, event.sender.id);
};
