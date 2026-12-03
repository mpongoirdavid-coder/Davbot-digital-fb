const eco = require("../../lib/eco");
const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "roulette", author: "Davbot", version: "1.0", category: "Game",
  description: "Roulette européenne : couleur, parité, douzaine ou numéro.",
  usage: "roulette <rouge|noir|pair|impair|d1|d2|d3|0-36> <mise>", aliases: ["roul", "rl"], adminOnly: false, usePrefix: true, cooldown: 4,
};

const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
const colorOf = (n) => (n === 0 ? "🟢" : RED.includes(n) ? "🔴" : "⚫");

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const help = [
    `📌 ${P()}roulette <pari> <mise>`,
    `🔴 rouge / ⚫ noir → x2`,
    `🔢 pair / impair → x2`,
    `📦 d1 (1-12) · d2 (13-24) · d3 (25-36) → x3`,
    `🎯 un numéro de 0 à 36 → x36`,
    `💡 Ex : ${P()}roulette rouge 500 · ${P()}roulette 17 100`,
  ];
  const bet = (args[0] || "").toLowerCase();
  const type = ["rouge", "red", "r"].includes(bet) ? "rouge"
    : ["noir", "black", "n"].includes(bet) ? "noir"
    : ["pair", "even"].includes(bet) ? "pair"
    : ["impair", "odd"].includes(bet) ? "impair"
    : ["d1", "d2", "d3"].includes(bet) ? bet
    : /^\d{1,2}$/.test(bet) && +bet <= 36 ? "num" : null;
  if (!type || !args[1]) return send(id, usage("🎡", "ROULETTE", help));
  const chk = eco.checkBet(id, args[1]);
  if (chk.error) return send(id, usage("🎡", "ROULETTE", help, chk.error));

  eco.take(id, chk.bet);
  const n = Math.floor(Math.random() * 37);
  let mult = 0;
  if (type === "num") mult = n === +bet ? 36 : 0;
  else if (n !== 0) {
    if (type === "rouge" && RED.includes(n)) mult = 2;
    else if (type === "noir" && !RED.includes(n)) mult = 2;
    else if (type === "pair" && n % 2 === 0) mult = 2;
    else if (type === "impair" && n % 2 === 1) mult = 2;
    else if (type === "d1" && n <= 12) mult = 3;
    else if (type === "d2" && n >= 13 && n <= 24) mult = 3;
    else if (type === "d3" && n >= 25) mult = 3;
  }
  const net = eco.settle(id, chk.bet, chk.bet * mult);
  await send(id, card("🎡", "ROULETTE", [
    `🎯 Ton pari : ${bold(type === "num" ? "n°" + bet : type)}`,
    `🎡 La bille s'arrête sur ${colorOf(n)} ${bold(n)}`,
    mult ? `✅ Gagné ! ${bold("+" + eco.money(net))} (x${mult})` : `❌ Perdu : ${bold(eco.money(chk.bet))}`,
    `👛 Portefeuille : ${bold(eco.money(eco.acc(id).wallet))}`,
  ]));
};
