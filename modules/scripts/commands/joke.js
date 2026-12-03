const { card, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "joke", author: "Davbot", version: "1.0", category: "Fun",
  description: "Raconte une blague au hasard.",
  usage: "joke", aliases: ["blague", "rire", "humour"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const JOKES = [
  ["Pourquoi les plongeurs plongent-ils toujours en arrière ?", "Parce que sinon ils tomberaient dans le bateau."],
  ["Quel est le comble pour un électricien ?", "De ne pas être au courant."],
  ["Pourquoi les poissons n'aiment pas jouer au tennis ?", "Parce qu'ils ont peur du filet."],
  ["Que fait une fraise sur un cheval ?", "Tagada tagada !"],
  ["Quel est le comble pour un jardinier ?", "De raconter des salades."],
  ["Pourquoi le livre de maths est-il triste ?", "Parce qu'il a trop de problèmes."],
  ["Que dit un fantôme à sa fiancée ?", "Je t'aime à mourir."],
  ["Que fait un geek quand il a froid ?", "Il ferme les Windows."],
  ["Pourquoi les développeurs confondent Halloween et Noël ?", "Parce que OCT 31 = DEC 25."],
  ["Comment appelle-t-on un boomerang qui ne revient pas ?", "Un bâton."],
  ["Quel est le sport préféré des insectes ?", "Le cricket."],
  ["Un développeur va faire les courses. Sa femme lui dit : « Achète une baguette, et s'il y a des œufs, prends-en six. »", "Il revient avec six baguettes. « Il y avait des œufs. »"],
];

module.exports.run = async function ({ event }) {
  const [q, a] = JOKES[Math.floor(Math.random() * JOKES.length)];
  await send(event.sender.id, card("😂", "BLAGUE", [`❓ ${q}`, `💬 ${bold(a)}`], [`💡 ${P()}joke pour une autre`]));
};
