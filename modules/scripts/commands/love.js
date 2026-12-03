const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "love", author: "Davbot", version: "1.0", category: "Fun",
  description: "Calcule la compatibilité amoureuse entre deux prénoms (pour rire).",
  usage: "love <prénom1> | <prénom2>", aliases: ["ship", "amour", "compat"], adminOnly: false, usePrefix: true, cooldown: 3,
};

// Même couple = même score (indépendant de l'ordre et de la casse)
function score(a, b) {
  const s = [a, b].map((x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim()).sort().join("&");
  let h = 5381;
  for (const ch of s) h = ((h << 5) + h + ch.codePointAt(0)) >>> 0;
  return h % 101;
}

function comment(p) {
  if (p >= 90) return "💍 Âmes sœurs, c'est écrit dans les étoiles !";
  if (p >= 70) return "😍 Une belle histoire se prépare…";
  if (p >= 50) return "😊 Ça peut marcher avec un peu d'efforts.";
  if (p >= 30) return "😅 Compliqué, mais rien n'est impossible.";
  return "💔 Mieux vaut rester amis…";
}

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const text = (event.argsText || "").trim();
  let parts = [];
  if (text.includes("|")) parts = text.split("|");
  else if (/\s(?:et|&|\+|x)\s/i.test(text)) parts = text.split(/\s(?:et|&|\+|x)\s/i);
  else if (args.length === 2) parts = args;
  parts = parts.map((s) => s.trim()).filter(Boolean);
  if (parts.length !== 2) return send(id, usage("💘", "LOVE", [`📌 ${P()}love <prénom1> | <prénom2>`, `💡 Ex : ${P()}love Marie | Jean`]));

  const [a, b] = parts.map((s) => s.slice(0, 30));
  const p = score(a, b);
  const filled = Math.round(p / 10);
  await send(id, card("💘", "LOVE", [
    `👩 ${bold(a)}  💞  ${bold(b)} 👨`,
    `${"💖".repeat(filled)}${"🤍".repeat(10 - filled)}`,
    `📊 Compatibilité : ${bold(p + "%")}`,
    comment(p),
  ]));
};
