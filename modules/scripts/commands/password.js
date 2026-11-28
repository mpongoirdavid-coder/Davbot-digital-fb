const crypto = require("crypto");

module.exports.config = {
  name: "password", author: "Davbot", version: "1.0", category: "Utility",
  description: "Génère un mot de passe aléatoire fort (6 à 64 caractères).",
  usage: "password [longueur]", aliases: ["mdp", "pass", "genpass"], adminOnly: false, usePrefix: true, cooldown: 5,
};

function generate(length) {
  const sets = ["abcdefghijklmnopqrstuvwxyz", "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "0123456789", "!@#$%&*?-_+="];
  const all = sets.join("");
  const chars = sets.map((s) => s[crypto.randomInt(s.length)]); // au moins un de chaque type
  while (chars.length < length) chars.push(all[crypto.randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) { // mélange Fisher-Yates
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
module.exports.generate = generate;

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const n = args[0] ? parseInt(args[0], 10) : 14;
  if (!Number.isInteger(n) || n < 6 || n > 64) return api.sendMessage("🔐 Usage : +password [longueur entre 6 et 64]", id);
  await api.sendMessage(`🔐 Mot de passe (${n} caractères) :\n\n${generate(n)}\n\n⚠️ Supprime ce message après usage et ne le réutilise pas ailleurs.`, id);
};
