// Envoie une notification privée à un utilisateur précis (réservé aux propriétaires)
const { notifyUser } = require("../../lib/notify");

module.exports.config = {
  name: "notify", author: "Davbot", version: "1.0", category: "Admin",
  description: "Envoie une notification privée à un utilisateur précis (propriétaire uniquement).",
  usage: "notify <ID> <message>", aliases: ["notifier", "notif"], adminOnly: true, usePrefix: true, cooldown: 2,
};

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const match = String(event.argsText || "").match(/^(\d+)\s+([\s\S]+)$/);
  if (!match) return api.sendMessage("📨 Usage : +notify <ID> <message>", id);

  const [, target, text] = match;
  const sent = await notifyUser(target, `🔔 Notification\n\n${text.trim()}`);
  await api.sendMessage(
    sent
      ? `✅ Notification envoyée à ${target}.`
      : `⚠️ Envoi impossible à ${target} : ID inconnu, ou plus de 24 h depuis son dernier message (règle Messenger).`,
    id
  );
};
