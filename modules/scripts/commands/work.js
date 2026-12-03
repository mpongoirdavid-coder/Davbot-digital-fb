const eco = require("../../lib/eco");
const { card, P, bold } = require("../../lib/ui");
const { send, formatDuration } = require("../../lib/format");

module.exports.config = {
  name: "work", author: "Davbot", version: "1.0", category: "Economy",
  description: "Travaille pour gagner des coins (1 fois par heure).",
  usage: "work", aliases: ["travail", "travailler", "job", "taf"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const HOUR = 3600 * 1000;
const JOBS = [
  ["🛵", "Livreur", "Tu as livré {n} commandes en un temps record"],
  ["💻", "Développeur", "Tu as corrigé {n} bugs avant la pause café"],
  ["🍕", "Pizzaïolo", "Tu as préparé {n} pizzas pour la soirée"],
  ["🚕", "Chauffeur", "Tu as conduit {n} clients à bon port"],
  ["🎨", "Graphiste", "Tu as livré {n} logos à un client heureux"],
  ["🧹", "Agent d'entretien", "Tu as nettoyé {n} bureaux du sol au plafond"],
  ["📦", "Magasinier", "Tu as rangé {n} cartons sans en casser un seul"],
  ["🎤", "DJ", "Tu as fait danser {n} personnes toute la nuit"],
  ["🛠️", "Mécanicien", "Tu as réparé {n} moteurs aujourd'hui"],
  ["📸", "Photographe", "Tu as vendu {n} photos de mariage"],
];

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const a = eco.acc(id);
  const left = HOUR - (Date.now() - a.lastWork);
  if (a.lastWork && left > 0) {
    return send(id, card("😮‍💨", "WORK", [`Tu es fatigué, repose-toi !`, `🕐 Reviens dans ${bold(formatDuration(left))}`]));
  }
  const [emoji, job, txt] = eco.pick(JOBS);
  let gain = eco.rand(150, 450);
  const tip = Math.random() < 0.1;
  if (tip) gain *= 2;
  a.lastWork = Date.now();
  eco.add(id, gain);

  const lines = [`${emoji} Métier : ${bold(job)}`, `📝 ${txt.replace("{n}", eco.rand(3, 25))}`, `💵 Salaire : ${bold(eco.money(gain))}`];
  if (tip) lines.push("🍀 Gros pourboire ! Salaire doublé");
  lines.push(`👛 Portefeuille : ${bold(eco.money(a.wallet))}`);
  await send(id, card("💼", "WORK", lines, [`💡 Prochain travail dans 1h · ${P()}daily`]));
};
