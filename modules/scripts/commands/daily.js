const eco = require("../../lib/eco");
const db = require("../../lib/db");
const { card, P, bold } = require("../../lib/ui");
const { send, formatDuration } = require("../../lib/format");

module.exports.config = {
  name: "daily", author: "Davbot", version: "1.0", category: "Economy",
  description: "Récupère ta récompense quotidienne (série = bonus).",
  usage: "daily", aliases: ["quotidien", "bonus", "jour"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const DAY = 24 * 3600 * 1000;

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const a = eco.acc(id);
  const now = Date.now();
  const left = DAY - (now - a.lastDaily);

  if (a.lastDaily && left > 0) {
    return send(id, card("⏳", "DAILY", [
      "Tu as déjà récupéré ta récompense !",
      `🕐 Reviens dans ${bold(formatDuration(left))}`,
      `🔥 Série : ${bold(a.streak)} jour(s)`,
    ]));
  }

  const streak = a.lastDaily && now - a.lastDaily <= 2 * DAY ? a.streak + 1 : 1;
  const base = 500 + Math.min(streak, 30) * 50;
  const bonus = streak % 7 === 0 ? 1000 : 0;
  a.streak = streak;
  a.lastDaily = now;
  eco.add(id, base + bonus);
  if (db.get(id)) db.getName(id); // met le nom en cache pour le classement

  const lines = [
    `🎁 Récompense : ${bold(eco.money(base))}`,
    `🔥 Série : ${bold(streak)} jour(s) (max +${eco.fmt(30 * 50)} à 30 jours)`,
  ];
  if (bonus) lines.push(`🎉 Bonus de série 7 jours : ${bold(eco.money(bonus))}`);
  lines.push(`👛 Portefeuille : ${bold(eco.money(a.wallet))}`);
  await send(id, card("🎁", "DAILY", lines, [`💡 ${P()}solde · ${P()}work · ${P()}slot`]));
};
