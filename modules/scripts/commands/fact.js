const { card, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "fact", author: "Davbot", version: "1.0", category: "Fun",
  description: "Une anecdote surprenante au hasard.",
  usage: "fact", aliases: ["anecdote", "savoir", "saviezvous"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const FACTS = [
  "Les pieuvres ont trois cœurs et leur sang est bleu.",
  "Sur Vénus, un jour dure plus longtemps qu'une année.",
  "Botaniquement, la banane est une baie… alors que la fraise n'en est pas une.",
  "Bien conservé, le miel ne se périme pratiquement pas : il contient très peu d'eau et il est acide.",
  "Les loutres de mer se tiennent parfois par la patte pendant leur sommeil pour ne pas dériver.",
  "Les wombats produisent des crottes en forme de cubes.",
  "L'étrier, dans l'oreille, est le plus petit os du corps humain.",
  "La Grande Muraille de Chine n'est en pratique pas visible à l'œil nu depuis l'espace.",
  "Un éclair peut atteindre une température bien supérieure à celle de la surface du Soleil.",
  "Les requins existent depuis avant l'apparition des arbres.",
  "Les koalas ont des empreintes digitales très proches de celles des humains.",
  "Il y a quelques milliers d'années, le Sahara était une région verte avec des lacs et de la savane.",
  "Les flamants roses naissent gris : ils deviennent roses grâce aux pigments de leur alimentation.",
  "Un cumulus ordinaire peut contenir plusieurs centaines de tonnes d'eau.",
  "Le cœur d'une baleine bleue peut peser environ 180 kg.",
  "En été, la tour Eiffel peut grandir d'une quinzaine de centimètres à cause de la dilatation du métal.",
];

module.exports.run = async function ({ event }) {
  const f = FACTS[Math.floor(Math.random() * FACTS.length)];
  await send(event.sender.id, card("🧬", "LE SAVIEZ-VOUS ?", [f], [`💡 ${P()}fact pour une autre`]));
};
