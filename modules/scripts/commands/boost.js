const db = require("../../lib/db");
const { card, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "boost", author: "Davbot", version: "1.0", category: "Fun",
  description: "Un message de motivation pour bien démarrer.",
  usage: "boost", aliases: ["motivation", "motive", "courage"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const BOOSTS = [
  "Un petit pas chaque jour vaut mieux qu'un grand saut jamais fait.",
  "Tu n'as pas besoin d'être parfait pour commencer. Commence, et tu deviendras meilleur.",
  "Chaque bug corrigé te rend plus fort. Continue de coder !",
  "Aujourd'hui est un bon jour pour lancer ce projet que tu repousses.",
  "La régularité finit toujours par battre la motivation.",
  "Tu as déjà survécu à 100% de tes mauvais jours. Celui-ci passera aussi.",
  "Fais-le d'abord imparfait, tu l'amélioreras ensuite.",
  "Ton futur toi te remerciera pour ce que tu fais maintenant.",
  "Les grandes choses commencent toujours par une petite idée et beaucoup d'essais.",
  "Respire, bois de l'eau, et reprends : tu avances plus que tu ne le crois.",
  "Ne compare pas ton chapitre 1 au chapitre 20 des autres.",
  "L'échec n'est qu'une version bêta de ta réussite.",
];

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const name = await db.getName(id);
  const text = BOOSTS[Math.floor(Math.random() * BOOSTS.length)];
  await send(id, card("🔥", "BOOST", [name ? `Allez ${bold(name.split(" ")[0])} !` : "Allez !", `💪 ${text}`], [`💡 ${P()}boost pour un autre`]));
};
