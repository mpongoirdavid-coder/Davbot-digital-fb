const eco = require("../../lib/eco");
const { card, P, bold } = require("../../lib/ui");
const { send, formatDuration } = require("../../lib/format");

module.exports.config = {
  name: "fish", author: "Davbot", version: "1.0", category: "Game",
  description: "Va pêcher et vends tes prises (toutes les 5 minutes).",
  usage: "fish", aliases: ["peche", "pêche", "pecher", "pêcher"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const WAIT = 5 * 60 * 1000;
// [emoji, nom, poids, min, max]
const CATCHES = [
  ["🥾", "une vieille botte", 15, 0, 0],
  ["🐟", "un petit poisson", 35, 40, 90],
  ["🐠", "un poisson tropical", 22, 90, 180],
  ["🦀", "un crabe", 12, 150, 260],
  ["🦑", "un calamar", 8, 250, 420],
  ["🦈", "un requin", 5, 500, 900],
  ["🐋", "une baleine (!)", 2, 1200, 2000],
  ["💎", "un coffre au trésor", 1, 2500, 4000],
];

function roll() {
  const total = CATCHES.reduce((s, c) => s + c[2], 0);
  let r = Math.random() * total;
  for (const c of CATCHES) if ((r -= c[2]) < 0) return c;
  return CATCHES[1];
}

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const a = eco.acc(id);
  const left = WAIT - (Date.now() - a.lastFish);
  if (a.lastFish && left > 0) return send(id, card("🎣", "FISH", ["Ta canne est encore mouillée…", `🕐 Réessaie dans ${bold(formatDuration(left))}`]));

  const [emoji, label, , min, max] = roll();
  const gain = min === max ? 0 : eco.rand(min, max);
  a.lastFish = Date.now();
  if (gain) eco.add(id, gain);

  await send(id, card("🎣", "FISH", [
    `${emoji} Tu as pêché ${bold(label)} !`,
    gain ? `💵 Revente : ${bold(eco.money(gain))}` : "🗑️ Rien à vendre, dommage…",
    `👛 Portefeuille : ${bold(eco.money(a.wallet))}`,
  ], [`💡 Prochaine pêche dans 5 min · ${P()}solde`]));
};
