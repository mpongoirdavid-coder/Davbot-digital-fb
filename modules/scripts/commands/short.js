const axios = require("axios");

module.exports.config = {
  name: "short", author: "Davbot", version: "1.0", category: "Utility",
  description: "Raccourcit un lien (is.gd).",
  usage: "short <lien>", aliases: ["shorten", "raccourcir", "shorturl"], adminOnly: false, usePrefix: true, cooldown: 5,
};

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const url = (args[0] || "").trim();
  if (!/^https?:\/\/\S+\.\S+/i.test(url)) return api.sendMessage("🔗 Usage : +short <lien>\nLe lien doit commencer par http:// ou https://", id);
  try {
    const res = await axios.get("https://is.gd/create.php", { params: { format: "json", url }, timeout: 15000, validateStatus: () => true });
    if (!res.data || !res.data.shorturl) return api.sendMessage(`❌ ${(res.data && res.data.errormessage) || "Impossible de raccourcir ce lien."}`, id);
    await api.sendMessage(`🔗 Lien raccourci :\n${res.data.shorturl}`, id);
  } catch (e) {
    console.error("short:", e.message);
    await api.sendMessage("⚠️ Service de raccourcissement indisponible.", id);
  }
};
