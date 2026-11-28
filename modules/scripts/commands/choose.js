module.exports.config = {
  name: "choose", author: "Davbot", version: "1.0", category: "Fun",
  description: "Choisit au hasard parmi plusieurs options séparées par | ou une virgule.",
  usage: "choose pizza | burger | salade", aliases: ["choisis", "choisir", "pick"], adminOnly: false, usePrefix: true, cooldown: 2,
};

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const text = event.argsText || "";
  const options = text.split(text.includes("|") ? "|" : ",").map((s) => s.trim()).filter(Boolean);
  if (options.length < 2) return api.sendMessage("🤔 Usage : +choose option1 | option2 | option3", id);
  await api.sendMessage(`🎯 Je choisis : ${options[Math.floor(Math.random() * options.length)]}`, id);
};
