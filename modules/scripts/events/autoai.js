// IA automatique : tout message texte (ou image) qui n'est pas une commande reçoit une réponse de Davbot, sans préfixe.
const davbot = require("../../lib/davbot");
const db = require("../../lib/db");
const config = require("../../../config.json");

const lastCall = new Map();

module.exports.config = {
  name: "Davbot AutoAI",
  author: "Davbot",
  version: "1.0",
  description: "Répond automatiquement avec l'IA Davbot, sans préfixe. Désactivable avec la commande autoai.",
  selfListen: false,
};

module.exports.run = async function ({ event }) {
  if (event.commandMatched) return;
  if (!["message", "message_reply", "attachments"].includes(event.type)) return;
  if (!event.message || event.message.is_echo) return;
  if (!db.settings.get("autoAI")) return;

  const id = event.sender && event.sender.id;
  const text = String(event.message.text || "").trim();
  const att = event.message.attachments && event.message.attachments[0];
  const isImage = att && att.type === "image" && att.payload && !att.payload.sticker_id;
  if (!id || (!text && !isImage)) return;

  // Anti-spam : 3 s entre deux requêtes
  const now = Date.now();
  if (now - (lastCall.get(id) || 0) < 3000) return;
  lastCall.set(id, now);

  // Préfixe utilisé mais commande inconnue
  if (text.startsWith(config.PREFIX)) {
    return api.sendMessage(`❓ Commande inconnue. Tape ${config.PREFIX}help pour voir la liste.`, id).catch(() => {});
  }

  await davbot.respond(event, text);
};
