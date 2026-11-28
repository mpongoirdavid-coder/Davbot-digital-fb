module.exports.config = {
  name: "flip", author: "Davbot", version: "1.0", category: "Fun",
  description: "Pile ou face.",
  usage: "flip", aliases: ["pileouface", "pof", "coin"], adminOnly: false, usePrefix: true, cooldown: 2,
};

module.exports.run = async function ({ event }) {
  await api.sendMessage(Math.random() < 0.5 ? "🪙 Pile !" : "🪙 Face !", event.sender.id);
};
