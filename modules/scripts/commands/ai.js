const davbot = require("../../lib/davbot");

module.exports.config = {
  name: "ai",
  author: "Davbot",
  version: "2.0",
  category: "AI",
  description: "Pose une question à l'IA Davbot (comprend aussi les images). Sans préfixe.",
  usage: "ai <question> | ai reset | envoie une photo avec : ai <question>",
  aliases: ["ia", "bot", "davbot", "gpt", "chatgpt", "gemini", "copilot", "claude", "deepseek", "grok"],
  adminOnly: false,
  usePrefix: false,
  cooldown: 3,
};

module.exports.run = async function ({ event, args }) {
  await davbot.respond(event, event.argsText !== undefined ? event.argsText : args.join(" "));
};
