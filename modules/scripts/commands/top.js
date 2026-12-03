const eco = require("../../lib/eco");
const db = require("../../lib/db");
const { card, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "top", author: "Davbot", version: "1.0", category: "Economy",
  description: "Classement des joueurs les plus riches.",
  usage: "top", aliases: ["leaderboard", "classement", "rich", "riches"], adminOnly: false, usePrefix: true, cooldown: 5,
};

const MEDALS = ["🥇", "🥈", "🥉"];

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const list = eco.ranking().slice(0, 10);
  if (!list.length) return send(id, card("🏆", "TOP", ["Personne n'a encore de compte.", `💡 Lance ${P()}daily !`]));

  const names = await Promise.all(list.map((u) => db.getName(u.id)));
  const lines = list.map((u, i) => `${MEDALS[i] || `#${i + 1}`} ${bold(names[i] || "Joueur " + u.id.slice(-4))} — ${eco.money(u.total)}`);
  const r = eco.rank(id);
  await send(id, card("🏆", "TOP 10 — LES PLUS RICHES", lines, [`📍 Toi : ${bold("#" + r.pos)} / ${r.of} — ${eco.money(eco.total(eco.acc(id)))}`]));
};
