const eco = require("../../lib/eco");
const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "slot", author: "Davbot", version: "1.0", category: "Game",
  description: "Machine à sous : 3 symboles identiques = jackpot !",
  usage: "slot <mise>", aliases: ["slots", "machine", "casino"], adminOnly: false, usePrefix: true, cooldown: 4,
};

// [symbole, poids, multiplicateur pour 3 identiques]
const SYMBOLS = [
  ["🍒", 30, 5], ["🍋", 25, 8], ["🍇", 20, 12], ["🔔", 12, 25], ["⭐", 8, 50], ["💎", 4, 100], ["7️⃣", 1, 500],
];
const TOTAL = SYMBOLS.reduce((s, x) => s + x[1], 0);
function spin() {
  let r = Math.random() * TOTAL;
  for (const s of SYMBOLS) if ((r -= s[1]) < 0) return s;
  return SYMBOLS[0];
}

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const help = [
    `📌 ${P()}slot <mise>   ex : ${P()}slot 100 · ${P()}slot all`,
    `🍒×3 = x5 · 🍋×3 = x8 · 🍇×3 = x12`,
    `🔔×3 = x25 · ⭐×3 = x50 · 💎×3 = x100`,
    `7️⃣×3 = x500 🔥 · 2 identiques = mise rendue`,
  ];
  if (!args[0]) return send(id, usage("🎰", "SLOT", help));
  const chk = eco.checkBet(id, args[0]);
  if (chk.error) return send(id, usage("🎰", "SLOT", help, chk.error));

  const bet = chk.bet;
  eco.take(id, bet);
  const r = [spin(), spin(), spin()];
  let mult = 0, label = "Perdu…";
  if (r[0] === r[1] && r[1] === r[2]) { mult = r[0][2]; label = mult >= 100 ? "🎉 JACKPOT !!!" : "🎉 Triple !"; }
  else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) { mult = 1; label = "Paire : mise rendue"; }

  const payout = bet * mult;
  const net = eco.settle(id, bet, payout);
  await send(id, card("🎰", "SLOT", [
    `┃ ${r.map((s) => s[0]).join("  ┃  ")} ┃`,
    `${label}`,
    net > 0 ? `✅ Gain : ${bold("+" + eco.money(net))}` : net === 0 ? `↔️ Rien gagné, rien perdu` : `❌ Perdu : ${bold(eco.money(bet))}`,
    `👛 Portefeuille : ${bold(eco.money(eco.acc(id).wallet))}`,
  ]));
};
