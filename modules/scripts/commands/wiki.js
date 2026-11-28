const axios = require("axios");

module.exports.config = {
  name: "wiki", author: "Davbot", version: "1.0", category: "Utility",
  description: "Résumé Wikipédia (français) sur un sujet.",
  usage: "wiki <sujet>   ex : wiki Nelson Mandela", aliases: ["wikipedia", "wikipédia"], adminOnly: false, usePrefix: true, cooldown: 5,
};

const headers = { "User-Agent": "DavbotPagebot/2.0 (Messenger bot)", Accept: "application/json" };

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const q = args.join(" ").trim();
  if (!q) return api.sendMessage("📚 Usage : +wiki <sujet>\nEx : +wiki Côte d'Ivoire", id);
  try {
    const s = await axios.get("https://fr.wikipedia.org/w/api.php", {
      params: { action: "query", list: "search", srsearch: q, srlimit: 1, format: "json" }, headers, timeout: 15000,
    });
    const hit = s.data.query && s.data.query.search && s.data.query.search[0];
    if (!hit) return api.sendMessage(`❌ Aucun article trouvé pour « ${q} ».`, id);
    const r = await axios.get(`https://fr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title)}`, { headers, timeout: 15000 });
    let extract = r.data.extract || "Pas de résumé disponible.";
    if (extract.length > 1200) extract = extract.slice(0, 1200).replace(/\s+\S*$/, "") + "…";
    const url = r.data.content_urls && r.data.content_urls.desktop && r.data.content_urls.desktop.page;
    await api.sendMessage(`📚 ${r.data.title}\n\n${extract}${url ? `\n\n🔗 ${url}` : ""}`, id);
  } catch (e) {
    console.error("wiki:", e.message);
    await api.sendMessage("⚠️ Wikipédia est indisponible pour le moment.", id);
  }
};
