const eco = require("../../lib/eco");
const db = require("../../lib/db");
const { card, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "solde", author: "Davbot", version: "1.0", category: "Economy",
  description: "Affiche ton solde (portefeuille, banque, classement).",
  usage: "solde [id]", aliases: ["balance", "bal", "money", "argent", "wallet"], adminOnly: false, usePrefix: true, cooldown: 3,
};

module.exports.run = async function ({ event, args }) {
  const me = event.sender.id;
  const target = args[0] && /^\d{5,}$/.test(args[0]) ? args[0] : me;
  if (target !== me && !eco.has(target)) return send(me, `❌ Aucun compte pour l'ID ${target}.`);
  const a = eco.acc(target);
  const name = (await db.getName(target)) || "Joueur";
  const r = eco.rank(target);

  await send(me, card("💰", target === me ? "SOLDE" : `SOLDE — ${name}`, [
    `👤 ${bold(name)}`,
    `👛 Portefeuille : ${bold(eco.money(a.wallet))}`,
    `🏦 Banque : ${bold(eco.money(a.bank))}`,
    `💎 Total : ${bold(eco.money(eco.total(a)))}`,
    `🏆 Classement : ${bold("#" + r.pos)} / ${r.of}`,
    `🔥 Série daily : ${bold(a.streak)} jour(s)`,
    `📈 Gains : ${eco.money(a.won)}   📉 Pertes : ${eco.money(a.lost)}`,
  ], target === me ? [`💡 ${P()}daily · ${P()}work · ${P()}bank · ${P()}top`] : []));
};
