const eco = require("../../lib/eco");
const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "quiz", author: "Davbot", version: "1.0", category: "Game",
  description: "Quiz culture générale : réponds juste, gagne des coins.",
  usage: "quiz | quiz <a|b|c|d>", aliases: ["trivia", "question", "qcm"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const REWARD = 100;
const TTL = 60 * 1000;
// [question, [bonne réponse, ...mauvaises réponses]]
const QUESTIONS = [
  ["Quelle est la capitale de l'Australie ?", ["Canberra", "Sydney", "Melbourne", "Perth"]],
  ["Quelle planète est la plus proche du Soleil ?", ["Mercure", "Vénus", "Mars", "La Terre"]],
  ["Quel est le plus grand océan du monde ?", ["Pacifique", "Atlantique", "Indien", "Arctique"]],
  ["Combien de côtés a un hexagone ?", ["6", "5", "7", "8"]],
  ["Qui a peint la Joconde ?", ["Léonard de Vinci", "Michel-Ange", "Raphaël", "Picasso"]],
  ["Quel gaz les plantes absorbent-elles pour la photosynthèse ?", ["Le dioxyde de carbone", "L'oxygène", "L'azote", "L'hélium"]],
  ["Quel est le plus grand pays d'Afrique par sa superficie ?", ["L'Algérie", "La RD Congo", "Le Soudan", "La Libye"]],
  ["En quelle année l'homme a-t-il marché sur la Lune pour la première fois ?", ["1969", "1965", "1972", "1975"]],
  ["Quel est le symbole chimique de l'or ?", ["Au", "Ag", "Or", "Fe"]],
  ["Combien de joueurs par équipe sur le terrain au football ?", ["11", "9", "10", "12"]],
  ["Quel est l'animal terrestre le plus rapide ?", ["Le guépard", "Le lion", "L'antilope", "Le cheval"]],
  ["Quelle est la capitale du Japon ?", ["Tokyo", "Kyoto", "Osaka", "Nagoya"]],
  ["Quel est le plus long fleuve de France ?", ["La Loire", "La Seine", "Le Rhône", "La Garonne"]],
  ["Qui a écrit « Les Misérables » ?", ["Victor Hugo", "Émile Zola", "Balzac", "Flaubert"]],
  ["Combien font 12 × 12 ?", ["144", "124", "134", "154"]],
  ["Quel est le gaz le plus abondant dans l'atmosphère terrestre ?", ["L'azote", "L'oxygène", "L'argon", "Le CO₂"]],
  ["Dans quel pays se trouve la tour de Pise ?", ["L'Italie", "L'Espagne", "La France", "La Grèce"]],
  ["Quelle est la plus grande planète du système solaire ?", ["Jupiter", "Saturne", "Neptune", "La Terre"]],
  ["Combien y a-t-il de minutes dans une journée ?", ["1 440", "1 240", "1 640", "2 440"]],
  ["Quel pays a gagné la Coupe du monde de football en 2018 ?", ["La France", "La Croatie", "Le Brésil", "L'Allemagne"]],
  ["Quelle est la capitale de la République démocratique du Congo ?", ["Kinshasa", "Lubumbashi", "Brazzaville", "Goma"]],
  ["Quel est le plus petit nombre premier ?", ["2", "0", "1", "3"]],
];

const games = new Map(); // id → { q, options, answer, at, last }
const LETTERS = ["A", "B", "C", "D"];

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function render(g) {
  return card("🧠", "QUIZ", [
    `❓ ${bold(g.q)}`,
    ...g.options.map((o, i) => `${LETTERS[i]}) ${o}`),
  ], [`💡 ${P()}quiz <a|b|c|d> · ⏱️ 60 secondes · 🏆 ${eco.money(REWARD)}`]);
}

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const sub = (args[0] || "").toLowerCase();
  let g = games.get(id);
  if (g && Date.now() - g.at > TTL) {
    games.delete(id);
    if (sub) return send(id, card("⏱️", "QUIZ", [`Temps écoulé ! La réponse était ${bold(LETTERS[g.answer] + ") " + g.options[g.answer])}.`], [`💡 ${P()}quiz pour une nouvelle question`]));
    g = null;
  }

  if (!sub) {
    if (g) return send(id, render(g));
    let i;
    do i = Math.floor(Math.random() * QUESTIONS.length); while (QUESTIONS.length > 1 && i === (games.get("last:" + id) ?? -1));
    games.set("last:" + id, i);
    const [q, opts] = QUESTIONS[i];
    const options = shuffle(opts);
    g = { q, options, answer: options.indexOf(opts[0]), at: Date.now() };
    games.set(id, g);
    return send(id, render(g));
  }

  const idx = LETTERS.indexOf(sub.toUpperCase());
  if (idx < 0) return send(id, usage("🧠", "QUIZ", [`💡 Réponds par a, b, c ou d`], "Réponse invalide."));
  if (!g) return send(id, usage("🧠", "QUIZ", [`📌 ${P()}quiz pour recevoir une question`], "Aucune question en cours."));

  games.delete(id);
  if (idx === g.answer) {
    eco.add(id, REWARD);
    return send(id, card("✅", "QUIZ — BONNE RÉPONSE", [`🎉 ${bold(g.options[g.answer])} !`, `💵 +${bold(eco.money(REWARD))}`, `👛 Portefeuille : ${bold(eco.money(eco.acc(id).wallet))}`], [`💡 ${P()}quiz pour continuer`]));
  }
  await send(id, card("❌", "QUIZ — RATÉ", [`La bonne réponse était ${bold(LETTERS[g.answer] + ") " + g.options[g.answer])}.`], [`💡 ${P()}quiz pour retenter`]));
};
