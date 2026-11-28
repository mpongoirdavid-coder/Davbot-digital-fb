module.exports.config = {
  name: "dice", author: "Davbot", version: "1.0", category: "Fun",
  description: "Lance un ou plusieurs dés (format XdY, ex : 2d6).",
  usage: "dice [XdY]   ex : dice 3d20", aliases: ["de", "dé", "roll"], adminOnly: false, usePrefix: true, cooldown: 2,
};

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const m = (args[0] || "1d6").toLowerCase().match(/^(\d{0,2})d(\d{1,4})$/);
  const count = m ? parseInt(m[1] || "1", 10) : 0;
  const sides = m ? parseInt(m[2], 10) : 0;
  if (!m || count < 1 || count > 20 || sides < 2) return api.sendMessage("🎲 Usage : +dice [XdY] — X entre 1 et 20, Y entre 2 et 9999\nEx : +dice 2d6", id);
  const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides));
  const total = rolls.reduce((a, b) => a + b, 0);
  await api.sendMessage(`🎲 ${count}d${sides} → ${rolls.join(" + ")}${count > 1 ? ` = ${total}` : ""}`, id);
};
