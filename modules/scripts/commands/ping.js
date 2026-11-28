module.exports.config = {
  name: "ping", author: "Davbot", version: "1.0", category: "Info",
  description: "Teste la réactivité du bot.",
  usage: "ping", adminOnly: false, usePrefix: true, cooldown: 5,
};

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const start = Date.now();
  await api.sendTypingIndicator(true, id).catch(() => {});
  await api.sendMessage(`🏓 Pong ! Latence : ${Date.now() - start} ms`, id);
};
