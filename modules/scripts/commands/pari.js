const eco = require("../../lib/eco");
const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "pari", author: "Davbot", version: "1.0", category: "Game",
  description: "Parie sur pile ou face : gagne x2 ta mise.",
  usage: "pari <pile|face> <mise>", aliases: ["bet", "parier", "cf", "coinbet"], adminOnly: false, usePrefix: true, cooldown: 3,
};

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const help = [`📌 ${P()}pari <pile|face> <mise>`, `💡 Ex : ${P()}pari pile 200 · ${P()}pari face all`, `🏆 Gagné = x2 ta mise`];
  const side = (args[0] || "").toLowerCase().replace("é", "e");
  const choice = ["pile", "p"].includes(side) ? "pile" : ["face", "f"].includes(side) ? "face" : null;
  if (!choice || !args[1]) return send(id, usage("🪙", "PARI", help));
  const chk = eco.checkBet(id, args[1]);
  if (chk.error) return send(id, usage("🪙", "PARI", help, chk.error));

  eco.take(id, chk.bet);
  const result = Math.random() < 0.5 ? "pile" : "face";
  const win = result === choice;
  const net = eco.settle(id, chk.bet, win ? chk.bet * 2 : 0);
  await send(id, card("🪙", "PARI", [
    `🎯 Ton choix : ${bold(choice)}`,
    `🪙 Résultat : ${bold(result)}`,
    win ? `✅ Gagné ! ${bold("+" + eco.money(net))}` : `❌ Perdu : ${bold(eco.money(chk.bet))}`,
    `👛 Portefeuille : ${bold(eco.money(eco.acc(id).wallet))}`,
  ]));
};
