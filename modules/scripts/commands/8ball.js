const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "8ball", author: "Davbot", version: "1.0", category: "Fun",
  description: "Pose une question, la boule magique répond.",
  usage: "8ball <question>", aliases: ["boule", "magic", "eightball", "oracle"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const ANSWERS = [
  ["🟢", "Oui, absolument."], ["🟢", "C'est certain."], ["🟢", "Sans aucun doute."], ["🟢", "Tout indique que oui."],
  ["🟢", "Les signes sont favorables."], ["🟢", "Oui."],
  ["🟡", "Redemande-moi plus tard."], ["🟡", "Concentre-toi et redemande."], ["🟡", "Mieux vaut ne pas te répondre maintenant."], ["🟡", "Je ne peux pas prédire ça pour le moment."],
  ["🔴", "N'y compte pas."], ["🔴", "Ma réponse est non."], ["🔴", "Mes sources disent non."], ["🔴", "C'est très douteux."], ["🔴", "Peu probable."],
];

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const q = (event.argsText || "").trim();
  if (!q) return send(id, usage("🎱", "8BALL", [`📌 ${P()}8ball <question>`, `💡 Ex : ${P()}8ball Est-ce que je vais réussir ?`]));
  const [dot, answer] = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
  await send(id, card("🎱", "8BALL", [`❓ ${q.slice(0, 200)}`, `${dot} ${bold(answer)}`]));
};
