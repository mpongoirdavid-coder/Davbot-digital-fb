const eco = require("../../lib/eco");
const db = require("../../lib/db");
const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "give", author: "Davbot", version: "1.0", category: "Economy",
  description: "Envoie des coins à un autre joueur (par son ID).",
  usage: "give <id> <montant>", aliases: ["pay", "donner", "transfer", "envoyer"], adminOnly: false, usePrefix: true, cooldown: 5,
};

module.exports.run = async function ({ event, args }) {
  const me = event.sender.id;
  const help = [`📌 ${P()}give <id> <montant>`, `💡 Ex : ${P()}give 1234567890 500`, `🔑 Ton ID : ${P()}uid`];
  const target = args[0];
  if (!target || !/^\d{5,}$/.test(target) || !args[1]) return send(me, usage("💸", "GIVE", help));
  if (target === String(me)) return send(me, usage("💸", "GIVE", help, "Tu ne peux pas t'envoyer des coins à toi-même."));
  if (!eco.has(target) && !db.get(target)) return send(me, usage("💸", "GIVE", help, "Joueur inconnu (il doit avoir déjà écrit au bot)."));

  const a = eco.acc(me);
  const p = eco.parseAmount(args[1], a.wallet);
  if (!p || p.n < eco.MIN_BET) return send(me, usage("💸", "GIVE", help, `Montant invalide (minimum ${eco.money(eco.MIN_BET)}).`));
  if (!eco.take(me, p.n)) return send(me, usage("💸", "GIVE", help, `Pas assez dans ton portefeuille (${eco.money(a.wallet)}).`));
  eco.add(target, p.n);

  const [from, to] = await Promise.all([db.getName(me), db.getName(target)]);
  await send(me, card("💸", "GIVE", [
    `✅ Envoyé : ${bold(eco.money(p.n))}`,
    `👤 À : ${bold(to || target)}`,
    `👛 Il te reste : ${bold(eco.money(a.wallet))}`,
  ]));
  api.sendMessage(card("🎁", "RÉCEPTION", [`💸 ${bold(from || "Un joueur")} t'a envoyé ${bold(eco.money(p.n))}`, `👛 Portefeuille : ${bold(eco.money(eco.acc(target).wallet))}`]), target).catch(() => {});
};
