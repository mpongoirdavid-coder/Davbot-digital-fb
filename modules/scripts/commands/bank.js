const eco = require("../../lib/eco");
const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "bank", author: "Davbot", version: "1.0", category: "Economy",
  description: "Banque : dépose ton argent à l'abri des voleurs.",
  usage: "bank | bank dep <montant> | bank ret <montant>", aliases: ["banque", "coffre", "dep", "depot"], adminOnly: false, usePrefix: true, cooldown: 3,
};

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const a = eco.acc(id);
  const sub = (args[0] || "").toLowerCase();
  const view = (title, extra) =>
    card("🏦", title, [
      ...extra,
      `👛 Portefeuille : ${bold(eco.money(a.wallet))}`,
      `🏦 Banque : ${bold(eco.money(a.bank))}`,
      `🔒 L'argent en banque ne peut pas être volé (${P()}rob)`,
    ], [`💡 ${P()}bank dep <montant|all>`, `💡 ${P()}bank ret <montant|all>`]);

  if (!sub) return send(id, view("BANQUE", []));

  const dep = ["dep", "depot", "dépôt", "deposer", "déposer", "d"].includes(sub);
  const ret = ["ret", "retrait", "retirer", "withdraw", "w", "r"].includes(sub);
  if (!dep && !ret) return send(id, usage("🏦", "BANQUE", [`📌 ${P()}bank dep <montant|all>`, `📌 ${P()}bank ret <montant|all>`], "Sous-commande inconnue."));

  const p = eco.parseAmount(args[1], dep ? a.wallet : a.bank);
  if (!p) return send(id, usage("🏦", "BANQUE", [`💡 Ex : ${P()}bank dep 500 · ${P()}bank ret all`], "Montant invalide."));
  if (p.n > (dep ? a.wallet : a.bank)) return send(id, usage("🏦", "BANQUE", [], dep ? "Pas assez dans ton portefeuille." : "Pas assez en banque."));

  if (dep) { a.wallet -= p.n; a.bank += p.n; } else { a.bank -= p.n; a.wallet += p.n; }
  eco.add(id, 0);
  await send(id, view(dep ? "DÉPÔT" : "RETRAIT", [`✅ ${dep ? "Déposé" : "Retiré"} : ${bold(eco.money(p.n))}`]));
};
