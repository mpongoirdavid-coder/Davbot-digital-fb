const os = require("os");
const fs = require("fs");
const path = require("path");
const db = require("../../lib/db");
const { formatDuration } = require("../../lib/format");

module.exports.config = {
  name: "uptime", author: "Davbot", version: "1.0", category: "Info",
  description: "Temps de fonctionnement, mémoire et statistiques du bot.",
  usage: "uptime", aliases: ["botinfo", "info"], adminOnly: false, usePrefix: true, cooldown: 5,
};

module.exports.run = async function ({ event }) {
  const mem = process.memoryUsage().rss / 1024 / 1024;
  const cmdCount = fs.readdirSync(__dirname).filter((f) => f.endsWith(".js")).length;
  await api.sendMessage(
    `🖥️ ${global.BOTNAME || "Bot"}\n\n⏱️ En ligne depuis : ${formatDuration(process.uptime() * 1000)}\n` +
      `💾 Mémoire : ${mem.toFixed(0)} Mo (système : ${(os.totalmem() / 1024 / 1024 / 1024).toFixed(1)} Go)\n` +
      `📦 Commandes : ${cmdCount}\n👥 Utilisateurs : ${db.all().length}\n🟢 Node ${process.version}`,
    event.sender.id
  );
};
