const axios = require("axios");
const { getReplied } = require("../../lib/graph");

module.exports.config = {
  name: "translate", author: "Davbot", version: "1.0", category: "Utility",
  description: "Traduit un texte (langue détectée automatiquement). Langue cible par défaut : français.",
  usage: "translate <langue> <texte>   ex : translate en bonjour  (ou réponds à un message)",
  aliases: ["traduire", "tr", "trad"], adminOnly: false, usePrefix: true, cooldown: 3,
};

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  let target = "fr";
  let text = args.join(" ");

  const isLang = (s) => /^[a-z]{2,3}(-[a-z]{2,4})?$/i.test(s || "");
  if (isLang(args[0]) && (args.length > 1 || (event.message && event.message.reply_to))) {
    target = args[0];
    text = args.slice(1).join(" ");
  }
  if (!text && event.message && event.message.reply_to) text = (await getReplied(event)).text || "";
  if (!text) return api.sendMessage("🌐 Usage : +translate <langue> <texte>\nEx : +translate en Comment ça va ?\nCodes : en, fr, es, ar, de, it, pt, ja, zh-CN…", id);
  if (text.length > 1500) return api.sendMessage("❌ Texte trop long (1500 caractères max).", id);

  try {
    const res = await axios.get("https://translate.googleapis.com/translate_a/single", {
      params: { client: "gtx", sl: "auto", tl: target, dt: "t", q: text }, timeout: 15000,
    });
    const out = (res.data[0] || []).map((p) => p[0]).join("");
    if (!out) throw new Error("réponse vide");
    await api.sendMessage(`🌐 ${res.data[2] || "auto"} → ${target}\n\n${out}`, id);
  } catch (e) {
    console.error("translate:", e.message);
    await api.sendMessage("⚠️ Traduction impossible (langue invalide ou service indisponible).", id);
  }
};
