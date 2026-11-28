const db = require("../../lib/db");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "users", author: "Davbot", version: "1.0", category: "Admin",
  description: "Liste les utilisateurs du bot (10 par page).",
  usage: "users [page]", aliases: ["userlist"], adminOnly: true, usePrefix: true, cooldown: 3,
};

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const list = db.all().sort((a, b) => b.lastSeen - a.lastSeen);
  if (!list.length) return api.sendMessage("📋 Aucun utilisateur enregistré.", id);
  const pages = Math.ceil(list.length / 10);
  const page = Math.min(Math.max(parseInt(args[0], 10) || 1, 1), pages);
  const rows = list.slice((page - 1) * 10, page * 10).map((u) => {
    const seen = u.lastSeen ? new Date(u.lastSeen).toLocaleString("fr-FR") : "?";
    return `${u.banned ? "🚫" : "👤"} ${u.name || "Inconnu"}\n   ID : ${u.id}\n   Vu : ${seen} · ${u.count} msg`;
  });
  await send(id, `📋 Utilisateurs (${list.length}) — page ${page}/${pages}\n\n${rows.join("\n\n")}${page < pages ? `\n\n➡️ +users ${page + 1}` : ""}`);
};
