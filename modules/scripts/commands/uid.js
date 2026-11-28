module.exports.config = {
  name: "uid", author: "Davbot", version: "1.0", category: "Info",
  description: "Affiche ton identifiant Messenger (PSID).",
  usage: "uid", aliases: ["id"], adminOnly: false, usePrefix: true, cooldown: 3,
};

module.exports.run = async function ({ event }) {
  await api.sendMessage(`🔑 Ton ID : ${event.sender.id}\n💡 Pour devenir admin, ajoute-le dans "ADMINS" de config.json.`, event.sender.id);
};
