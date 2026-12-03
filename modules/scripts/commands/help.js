const fs = require("fs");
const path = require("path");
const config = require("../../../config.json");
const { bold, send } = require("../../lib/format");

module.exports.config = {
  name: "help",
  author: "Davbot",
  version: "2.0",
  category: "Info",
  description: "Affiche la liste des commandes, par catégorie.",
  usage: "help | help <commande> | help <catégorie> | help categorie | help search <mot> | help aliases",
  aliases: ["aide", "menu", "commands"],
  adminOnly: false,
  usePrefix: true,
  cooldown: 3,
};

const ICONS = { INFO: "ℹ️", AI: "🤖", UTILITY: "🔧", FUN: "🎉", ADMIN: "⚙️", MEDIA: "🎬", GAME: "🎮", ECONOMY: "💰" };
const ORDER = ["INFO", "AI", "UTILITY", "FUN", "GAME", "ECONOMY", "ADMIN"];
const LINE = "─────────────────────";

function loadCommands(isAdmin) {
  const dir = __dirname;
  const list = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    try {
      const c = require(path.join(dir, file)).config;
      if (!c || typeof c.name !== "string") continue;
      if (c.adminOnly && !isAdmin) continue;
      list.push({
        name: c.name.toLowerCase(),
        category: String(c.category || "Other").toUpperCase(),
        description: c.description || "—",
        usage: c.usage || c.name,
        aliases: c.aliases || [],
        usePrefix: !!c.usePrefix,
        adminOnly: !!c.adminOnly,
        cooldown: c.cooldown || 0,
      });
    } catch (e) {}
  }
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

function groupByCategory(cmds) {
  const groups = {};
  for (const c of cmds) (groups[c.category] = groups[c.category] || []).push(c);
  const names = Object.keys(groups).sort((a, b) => {
    const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
  return { groups, names };
}

const icon = (cat) => ICONS[cat] || "📦";
const tag = (c) => (c.usePrefix ? "" : "*"); // * = fonctionne sans préfixe

function header(count, cats) {
  const time = new Date().toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    ...(config.TIMEZONE ? { timeZone: config.TIMEZONE } : {}),
  });
  return [
    `╭${LINE}•`,
    `│ 🤖 ${bold(config.BOTNAME || "BOT")} — ${bold("AIDE")}`,
    `├${LINE}•`,
    `│ 🔹 ${bold("Prefix")} : ${config.PREFIX}`,
    `│ 🔸 ${bold("Commandes")} : ${bold(count)}`,
    `│ 📂 ${bold("Categories")}: ${bold(cats)}`,
    `│ 🕐 ${bold(time)}`,
    `╰${LINE}•`,
  ].join("\n");
}

function categoryBlock(cat, cmds) {
  const lines = [`╭──【 ${icon(cat)} ${bold(cat)} — ${bold(cmds.length)} ${bold("cmd(s)")} 】`];
  for (let i = 0; i < cmds.length; i += 2) {
    const row = cmds.slice(i, i + 2).map((c) => `○ ${bold(c.name)}${tag(c)}`);
    lines.push(`│ ${row.join("   ")}`);
  }
  lines.push("╰────────────────────");
  return lines.join("\n");
}

function footer() {
  const p = config.PREFIX;
  return [
    `╭${LINE}•`,
    `│ 💡 ${p}${bold("help")} <${bold("commande")}>`,
    `│ 💡 ${p}${bold("help")} ${bold("categorie")}`,
    `│ 💡 ${p}${bold("help")} ${bold("search")} <${bold("mot")}>`,
    `│ 💡 ${p}${bold("help")} ${bold("aliases")}`,
    `│ ✨ * = sans préfixe · écris simplement ton message pour parler à l'IA`,
    `╰${LINE}•`,
  ].join("\n");
}

function detail(c) {
  const p = config.PREFIX;
  const lines = [
    `╭──【 ${icon(c.category)} ${bold(c.name)} 】`,
    `│ 📝 ${c.description}`,
    `│ 📌 ${bold("Usage")} : ${c.usePrefix ? p : ""}${c.usage}`,
    `│ 📂 ${bold("Catégorie")} : ${c.category}`,
    `│ 🔤 ${bold("Préfixe")} : ${c.usePrefix ? "requis" : "non requis"}`,
    `│ ⏱️ ${bold("Cooldown")} : ${c.cooldown}s`,
  ];
  if (c.aliases.length) lines.push(`│ 🏷️ ${bold("Alias")} : ${c.aliases.join(", ")}`);
  if (c.adminOnly) lines.push("│ 🔒 Réservé aux admins");
  lines.push("╰────────────────────");
  return lines.join("\n");
}

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const isAdmin = config.ADMINS.includes(id);
  const cmds = loadCommands(isAdmin);
  const { groups, names } = groupByCategory(cmds);
  const sub = (args[0] || "").toLowerCase();
  const p = config.PREFIX;

  // help  → liste complète
  if (!sub) {
    const blocks = [header(cmds.length, names.length), ...names.map((n) => categoryBlock(n, groups[n])), footer()];
    return send(id, blocks.join("\n\n"));
  }

  // help categorie → liste des catégories
  if (["categorie", "categories", "catégorie", "catégories", "cat"].includes(sub)) {
    const lines = names.map((n) => `${icon(n)} ${bold(n)} — ${groups[n].length} cmd(s)`);
    return send(id, `📂 ${bold("Catégories")}\n\n${lines.join("\n")}\n\n💡 ${p}help <catégorie>`);
  }

  // help aliases
  if (sub === "aliases" || sub === "alias") {
    const lines = cmds.filter((c) => c.aliases.length).map((c) => `○ ${bold(c.name)} → ${c.aliases.join(", ")}`);
    return send(id, `🏷️ ${bold("Alias")}\n\n${lines.join("\n") || "Aucun alias."}`);
  }

  // help search <mot>
  if (sub === "search" || sub === "recherche") {
    const q = args.slice(1).join(" ").toLowerCase();
    if (!q) return send(id, `🔎 Usage : ${p}help search <mot>`);
    const found = cmds.filter(
      (c) => c.name.includes(q) || c.description.toLowerCase().includes(q) || c.aliases.some((a) => a.toLowerCase().includes(q))
    );
    if (!found.length) return send(id, `🔎 Aucun résultat pour « ${q} ».`);
    const lines = found.slice(0, 15).map((c) => `○ ${bold(c.name)}${tag(c)} — ${c.description}`);
    return send(id, `🔎 ${bold("Résultats")} (${found.length})\n\n${lines.join("\n")}`);
  }

  // help <commande>
  const name = sub.startsWith(p) ? sub.slice(p.length) : sub;
  const cmd = cmds.find((c) => c.name === name || c.aliases.map((a) => a.toLowerCase()).includes(name));
  if (cmd) return send(id, detail(cmd));

  // help <catégorie>
  const cat = names.find((n) => n.toLowerCase() === sub);
  if (cat) {
    const lines = groups[cat].map((c) => `○ ${bold(c.name)}${tag(c)} — ${c.description}`);
    return send(id, `${icon(cat)} ${bold(cat)} — ${groups[cat].length} cmd(s)\n\n${lines.join("\n")}`);
  }

  return send(id, `❌ Commande ou catégorie « ${args[0]} » introuvable.\n💡 ${p}help search <mot>`);
};
