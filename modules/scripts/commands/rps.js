const eco = require("../../lib/eco");
const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "rps", author: "Davbot", version: "1.0", category: "Game",
  description: "Pierre-feuille-ciseaux contre le bot (mise optionnelle).",
  usage: "rps <pierre|feuille|ciseaux> [mise]", aliases: ["chifoumi", "ppc", "shifumi"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const MOVES = { pierre: "✊", feuille: "✋", ciseaux: "✌️" };
const BEATS = { pierre: "ciseaux", feuille: "pierre", ciseaux: "feuille" };
const ALIAS = { p: "pierre", pierre: "pierre", rock: "pierre", "✊": "pierre", f: "feuille", feuille: "feuille", papier: "feuille", paper: "feuille", "✋": "feuille", c: "ciseaux", ciseaux: "ciseaux", scissors: "ciseaux", "✌️": "ciseaux", "✌": "ciseaux" };

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const help = [`📌 ${P()}rps <pierre|feuille|ciseaux> [mise]`, `💡 Ex : ${P()}rps pierre · ${P()}rps ciseaux 300`, `🏆 Victoire = x2 la mise · égalité = mise rendue`];
  const mine = ALIAS[(args[0] || "").toLowerCase()];
  if (!mine) return send(id, usage("✂️", "RPS", help));

  let bet = 0;
  if (args[1]) {
    const chk = eco.checkBet(id, args[1]);
    if (chk.error) return send(id, usage("✂️", "RPS", help, chk.error));
    bet = chk.bet;
    eco.take(id, bet);
  }
  const bot = eco.pick(Object.keys(MOVES));
  const res = mine === bot ? "draw" : BEATS[mine] === bot ? "win" : "lose";
  const lines = [
    `👤 Toi : ${MOVES[mine]} ${bold(mine)}`,
    `🤖 Bot : ${MOVES[bot]} ${bold(bot)}`,
    res === "win" ? "🏆 Tu gagnes !" : res === "lose" ? "💀 Tu perds…" : "🤝 Égalité !",
  ];
  if (bet) {
    const net = eco.settle(id, bet, res === "win" ? bet * 2 : res === "draw" ? bet : 0);
    lines.push(res === "win" ? `✅ Gain : ${bold("+" + eco.money(net))}` : res === "draw" ? "↔️ Mise rendue" : `❌ Perdu : ${bold(eco.money(bet))}`);
    lines.push(`👛 Portefeuille : ${bold(eco.money(eco.acc(id).wallet))}`);
  }
  await send(id, card("✂️", "PIERRE · FEUILLE · CISEAUX", lines));
};
