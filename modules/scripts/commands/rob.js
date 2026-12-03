const eco = require("../../lib/eco");
const db = require("../../lib/db");
const { card, usage, P, bold } = require("../../lib/ui");
const { send, formatDuration } = require("../../lib/format");

module.exports.config = {
  name: "rob", author: "Davbot", version: "1.0", category: "Economy",
  description: "Tente de voler le portefeuille d'un joueur (risqué !).",
  usage: "rob <id>", aliases: ["voler", "steal", "vol"], adminOnly: false, usePrefix: true, cooldown: 5,
};

const WAIT = 15 * 60 * 1000;
const MIN_THIEF = 200;
const MIN_VICTIM = 300;

module.exports.run = async function ({ event, args }) {
  const me = event.sender.id;
  const help = [`📌 ${P()}rob <id>`, `⚠️ 45% de réussite · échec = amende`, `🏦 Dépose ton argent avec ${P()}bank pour être protégé`];
  const target = args[0];
  if (!target || !/^\d{5,}$/.test(target)) return send(me, usage("🥷", "ROB", help));
  if (target === String(me)) return send(me, usage("🥷", "ROB", help, "Tu ne peux pas te voler toi-même."));
  if (!eco.has(target)) return send(me, usage("🥷", "ROB", help, "Cette cible n'a pas de compte."));

  const a = eco.acc(me);
  const left = WAIT - (Date.now() - a.lastRob);
  if (a.lastRob && left > 0) return send(me, card("⏳", "ROB", [`La police te surveille…`, `🕐 Réessaie dans ${bold(formatDuration(left))}`]));
  if (a.wallet < MIN_THIEF) return send(me, usage("🥷", "ROB", help, `Il te faut au moins ${eco.money(MIN_THIEF)} en portefeuille (pour payer l'amende).`));

  const v = eco.acc(target);
  if (v.wallet < MIN_VICTIM) return send(me, usage("🥷", "ROB", help, "Cette cible n'a presque rien dans son portefeuille."));

  a.lastRob = Date.now();
  const name = (await db.getName(target)) || "la cible";
  if (Math.random() < 0.45) {
    const loot = Math.min(Math.floor(v.wallet * eco.rand(10, 30) / 100), 20000);
    eco.take(target, loot);
    eco.add(me, loot);
    await send(me, card("🥷", "ROB — RÉUSSI", [`💰 Tu as volé ${bold(eco.money(loot))} à ${bold(name)} !`, `👛 Portefeuille : ${bold(eco.money(a.wallet))}`]));
    api.sendMessage(card("🚨", "ALERTE VOL", [`Quelqu'un t'a volé ${bold(eco.money(loot))} !`, `🏦 Protège ton argent : ${P()}bank dep all`]), target).catch(() => {});
  } else {
    const fine = Math.min(Math.floor(a.wallet * eco.rand(10, 20) / 100), 10000);
    eco.take(me, fine);
    eco.add(target, Math.floor(fine / 2));
    await send(me, card("🚔", "ROB — ÉCHEC", [`Tu t'es fait prendre par la police !`, `💸 Amende : ${bold(eco.money(fine))}`, `👛 Portefeuille : ${bold(eco.money(a.wallet))}`]));
  }
};
