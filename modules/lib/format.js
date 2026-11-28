// Helpers de mise en forme et d'envoi (Messenger = texte brut, 2000 caractères max)

// Texte en gras Unicode (𝐀𝐁𝐂 𝐚𝐛𝐜 𝟎𝟏𝟐) — les autres caractères restent inchangés
function bold(str) {
  let out = "";
  for (const ch of String(str)) {
    const c = ch.codePointAt(0);
    if (c >= 65 && c <= 90) out += String.fromCodePoint(0x1d400 + c - 65);
    else if (c >= 97 && c <= 122) out += String.fromCodePoint(0x1d41a + c - 97);
    else if (c >= 48 && c <= 57) out += String.fromCodePoint(0x1d7ce + c - 48);
    else out += ch;
  }
  return out;
}

// Découpe un texte en morceaux <= max, en coupant de préférence entre paragraphes puis lignes
function chunkText(text, max = 1800) {
  const out = [];
  let cur = "";
  const push = () => {
    if (cur.trim()) out.push(cur.trim());
    cur = "";
  };
  for (const para of String(text).split(/\n\n/)) {
    if ((cur + "\n\n" + para).length <= max) {
      cur = cur ? cur + "\n\n" + para : para;
      continue;
    }
    push();
    if (para.length <= max) {
      cur = para;
      continue;
    }
    for (const line of para.split("\n")) {
      if ((cur + "\n" + line).length <= max) {
        cur = cur ? cur + "\n" + line : line;
        continue;
      }
      push();
      let rest = line;
      while (rest.length > max) {
        let cut = rest.lastIndexOf(" ", max);
        if (cut < max / 2) cut = max;
        out.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      cur = rest;
    }
  }
  push();
  return out.length ? out : [""];
}

// Envoie un texte long en plusieurs messages, dans l'ordre
async function send(userId, text) {
  const parts = chunkText(text);
  for (const part of parts) {
    if (part) await api.sendMessage(part, userId);
  }
}

// Convertit le markdown renvoyé par une IA en texte lisible sur Messenger
function cleanAI(text) {
  return String(text || "")
    .replace(/\r/g, "")
    .replace(/```[a-zA-Z0-9]*\n?([\s\S]*?)```/g, "$1")
    .replace(/^#{1,6}\s*(.+)$/gm, (_, t) => bold(t.replace(/\*+/g, "").trim()))
    .replace(/\*\*(.+?)\*\*/g, (_, t) => bold(t))
    .replace(/__(.+?)__/g, (_, t) => bold(t))
    .replace(/^\s*[*-]\s+/gm, "• ")
    .replace(/(^|[^*])\*(?!\s)([^*\n]+?)\*(?!\*)/g, "$1$2")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function formatDuration(ms) {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const parts = [];
  if (d) parts.push(`${d}j`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}min`);
  parts.push(`${s % 60}s`);
  return parts.join(" ");
}

module.exports = { bold, chunkText, send, cleanAI, formatDuration };
