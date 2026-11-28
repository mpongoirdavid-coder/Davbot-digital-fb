const db = require("../../lib/db");

module.exports.config = {
  name: "broadcast", author: "Davbot", version: "1.0", category: "Admin",
  description: "Envoie un message aux utilisateurs actifs des dernières 24h (limite Messenger).",
  usage: "broadcast <message>", aliases: ["annonce", "bc"], adminOnly: true, usePrefix: true, cooldown: 30,
};

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const text = (event.argsText || "").trim();
  if (!text) return api.sendMessage("📢 Usage : +broadcast <message>", id);

  // Messenger n'autorise l'envoi qu'aux utilisateurs ayant écrit dans les dernières 24h
  const since = Date.now() - 24 * 3600 * 1000;
  const targets = db.all().filter((u) => !u.banned && u.lastSeen > since && u.id !== id);
  await api.sendMessage(`📢 Envoi à ${targets.length} utilisateur(s) actif(s) des dernières 24h…`, id);

  let ok = 0, fail = 0;
  for (const u of targets) {
    try {
      await api.sendMessage(`📢 Annonce\n\n${text}`, u.id);
      ok++;
    } catch (e) {
      fail++;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  await api.sendMessage(`✅ Terminé : ${ok} envoyé(s), ${fail} échec(s).`, id);
};
