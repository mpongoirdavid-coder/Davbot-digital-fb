// Cœur de l'IA Davbot : appel API, mémoire par utilisateur, images, envoi des réponses
const axios = require("axios");
const fmt = require("./format");
const db = require("./db");
const { getReplied } = require("./graph");
const { notifyOwners } = require("./notify");

// ====== CONFIGURATION ======
const API_URL = "https://davbot-digital.pages.dev/api/intelligence-artificielle/ask";
const BOT_NAME = "Davbot digital";
const CREATOR = "Ir David Mpongo";
const STYLE = ["direct"];
const KNOWLEDGE = `Tu t'appelles ${BOT_NAME}, un assistant IA créé par ${CREATOR}, qui répond aux messages sur Messenger.`;
const RULES = "Réponds clairement et poliment, dans la langue de l'utilisateur (français par défaut). Reste concis. N'utilise pas de tableaux.";
const ERROR_ALERT_COOLDOWN = 5 * 60 * 1000; // au plus une alerte d'erreur IA toutes les 5 min au propriétaire
const MAX_HISTORY = 10; // messages gardés en mémoire par utilisateur
const HISTORY_TTL = 30 * 60 * 1000; // mémoire oubliée après 30 min d'inactivité
const SHOW_HEADER = true; // en-tête "🤖 Davbot" devant chaque réponse
// ===========================

const histories = new Map();

function getHistory(id) {
  const h = histories.get(id);
  if (!h || Date.now() - h.time > HISTORY_TTL) {
    histories.delete(id);
    return [];
  }
  return h.messages;
}

function saveHistory(id, user, assistant) {
  const messages = [...getHistory(id), { role: "user", content: user }, { role: "assistant", content: assistant }];
  histories.set(id, { time: Date.now(), messages: messages.slice(-MAX_HISTORY) });
  if (histories.size > 1000) {
    for (const [k, v] of histories) if (Date.now() - v.time > HISTORY_TTL) histories.delete(k);
  }
}

const reset = (id) => histories.delete(id);

let lastErrorAlert = 0;
// Prévient le propriétaire d'une erreur de l'IA (au plus une alerte toutes les 5 min)
function alertOwnerOnError(error, name, id) {
  if (Date.now() - lastErrorAlert < ERROR_ALERT_COOLDOWN) return;
  lastErrorAlert = Date.now();
  const cause = error.status ? `code ${error.status}` : String(error.message || JSON.stringify(error)).slice(0, 200);
  notifyOwners(`Erreur de l'IA pour ${name || "un utilisateur"} (ID ${id}) : ${cause}`);
}

function extractText(data) {
  if (data == null) return null;
  if (typeof data === "string") return data.trim() || null;
  for (const key of ["response", "reply", "answer", "message", "result", "text", "content", "output"]) {
    if (typeof data[key] === "string" && data[key].trim()) return data[key].trim();
  }
  if (data.data) return extractText(data.data);
  if (data.choices && data.choices[0] && data.choices[0].message) return extractText(data.choices[0].message.content);
  return null;
}

async function toDataUri(url) {
  const res = await axios.get(url, { responseType: "arraybuffer", timeout: 20000, maxContentLength: 8 * 1024 * 1024 });
  const mime = String(res.headers["content-type"] || "image/jpeg").split(";")[0];
  return `data:${mime};base64,${Buffer.from(res.data).toString("base64")}`;
}

function findImageUrl(event) {
  const atts = (event.message && event.message.attachments) || [];
  const img = atts.find((a) => a && a.type === "image" && a.payload && a.payload.url && !a.payload.sticker_id);
  return img ? img.payload.url : null;
}

/** Envoie une question à l'API Davbot. Renvoie le texte de la réponse (ou lève une erreur avec .status). */
async function ask({ userId, message, imageUrl, name }) {
  const payload = {
    message,
    botName: BOT_NAME,
    creator: CREATOR,
    style: STYLE,
    knowledge: name ? `${KNOWLEDGE} L'utilisateur s'appelle ${name}.` : KNOWLEDGE,
    rules: RULES,
    history: getHistory(userId),
  };
  if (imageUrl) payload.image = await toDataUri(imageUrl);
  const res = await axios.post(API_URL, payload, {
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    timeout: 60000,
    validateStatus: () => true,
  });
  const answer = extractText(res.data);
  if (res.status >= 400 || !answer) {
    console.error("Erreur API Davbot :", res.status, JSON.stringify(res.data).slice(0, 300));
    const err = new Error("API Davbot");
    err.status = res.status;
    throw err;
  }
  saveHistory(userId, message, answer);
  return answer;
}

/** Traite un message pour l'IA : texte, image jointe, reply, reset. */
async function respond(event, rawText) {
  const id = event.sender.id;
  const text = String(rawText || "").trim();

  if (/^(reset|clear|nouveau|effacer)$/i.test(text)) {
    reset(id);
    return api.sendMessage("🧹 Conversation réinitialisée.", id);
  }

  let imageUrl = findImageUrl(event);
  let quoted = null;
  if (event.message && event.message.reply_to) {
    const r = await getReplied(event);
    quoted = r.text;
    if (!imageUrl) imageUrl = r.imageUrl;
  }

  if (!text && !imageUrl) {
    return api.sendMessage(
      "🤖 Pose-moi une question ! Exemple : c'est quoi la photosynthèse ?\nTu peux aussi m'envoyer une photo avec une question.",
      id
    );
  }

  let message = text || "Analyse cette image.";
  if (quoted && !imageUrl) message += `\n\n[Message cité : ${quoted}]`;

  api.sendTypingIndicator(true, id).catch(() => {});

  const name = db.get(id) && db.get(id).name;
  try {
    const answer = await ask({ userId: id, message, imageUrl, name });
    const body = fmt.cleanAI(answer);
    await fmt.send(id, SHOW_HEADER ? `🤖 ${fmt.bold("Davbot")}\n━━━━━━━━━━\n${body}` : body);
  } catch (error) {
    alertOwnerOnError(error, name, id);
    if (error.status) {
      return api.sendMessage(`⚠️ L'IA n'a pas pu répondre (code ${error.status}). Réessaie dans un instant.`, id);
    }
    console.error("Erreur IA :", error.message);
    return api.sendMessage("⚠️ Impossible de joindre l'IA pour le moment. Réessaie plus tard.", id);
  }
}

module.exports = { ask, respond, reset, extractText };
