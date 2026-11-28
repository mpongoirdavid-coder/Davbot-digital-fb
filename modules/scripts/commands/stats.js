const db = require("../../lib/db");
const { formatDuration } = require("../../lib/format");

module.exports.config = {
  name: "stats", author: "Davbot", version: "1.0", category: "Admin",
  description: "Statistiques globales du bot.",
  usage: "stats", adminOnly: true, usePrefix: true, cooldown: 3,
};

module.exports.run = async function ({ event }) {
  const users = db.all();
  const day = Date.now() - 24 * 3600 * 1000;
  const st = db.stats();
  await api.sendMessage(
    `📊 Statistiques\n\n👥 Utilisateurs : ${users.length}\n🟢 Actifs (24h) : ${users.filter((u) => u.lastSeen > day).length}\n🆕 Nouveaux (24h) : ${users.filter((u) => u.firstSeen > day).length}\n🚫 Bannis : ${users.filter((u) => u.banned).length}\n` +
      `💬 Messages reçus : ${st.messages}\n🤖 IA automatique : ${db.settings.get("autoAI") ? "activée" : "désactivée"}\n⏱️ En ligne depuis : ${formatDuration(process.uptime() * 1000)}`,
    event.sender.id
  );
};
