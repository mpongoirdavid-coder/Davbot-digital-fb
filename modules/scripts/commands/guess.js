const eco = require("../../lib/eco");
const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "guess", author: "Davbot", version: "1.0", category: "Game",
  description: "Devine le nombre entre 1 et 100 en 7 essais.",
  usage: "guess | guess <nombre> | guess stop", aliases: ["devine", "nombre", "number"], adminOnly: false, usePrefix: true, cooldown: 2,
};

const games = new Map(); // id → { n, left, at }
const TTL = 10 * 60 * 1000;
const TRIES = 7;

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  let g = games.get(id);
  if (g && Date.now() - g.at > TTL) { games.delete(id); g = null; }
  const sub = (args[0] || "").toLowerCase();

  if (["stop", "abandon", "quit"].includes(sub)) {
    if (!g) return send(id, card("🔢", "GUESS", ["Aucune partie en cours."]));
    games.delete(id);
    return send(id, card("🏳️", "GUESS", [`Partie abandonnée. C'était ${bold(g.n)}.`]));
  }

  if (!sub) {
    if (g) return send(id, card("🔢", "GUESS — EN COURS", [`🎯 Il te reste ${bold(g.left)} essai(s)`], [`💡 ${P()}guess <nombre>`]));
    games.set(id, { n: eco.rand(1, 100), left: TRIES, at: Date.now() });
    return send(id, card("🔢", "GUESS", [
      "J'ai choisi un nombre entre 1 et 100.",
      `🎯 Tu as ${bold(TRIES)} essais !`,
      `🏆 Récompense : jusqu'à ${bold(eco.money(50 + 50 * (TRIES - 1)))}`,
    ], [`💡 ${P()}guess <nombre>`]));
  }

  const num = parseInt(sub, 10);
  if (!g) return send(id, usage("🔢", "GUESS", [`📌 ${P()}guess pour lancer une partie`], "Aucune partie en cours."));
  if (!/^\d+$/.test(sub) || num < 1 || num > 100) return send(id, usage("🔢", "GUESS", [`💡 Un nombre entre 1 et 100`], "Nombre invalide."));

  g.at = Date.now();
  g.left--;
  if (num === g.n) {
    const reward = 50 + 50 * g.left;
    games.delete(id);
    eco.add(id, reward);
    return send(id, card("🎉", "GUESS — GAGNÉ", [`✅ Bravo, c'était ${bold(g.n)} !`, `💵 Récompense : ${bold(eco.money(reward))}`, `👛 Portefeuille : ${bold(eco.money(eco.acc(id).wallet))}`]));
  }
  if (g.left <= 0) {
    games.delete(id);
    return send(id, card("💀", "GUESS — PERDU", [`Plus d'essais ! C'était ${bold(g.n)}.`], [`💡 ${P()}guess pour rejouer`]));
  }
  await send(id, card("🔢", "GUESS", [
    num < g.n ? `⬆️ ${bold(num)} est trop petit` : `⬇️ ${bold(num)} est trop grand`,
    `🎯 Essais restants : ${bold(g.left)}`,
  ]));
};
