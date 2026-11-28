const axios = require("axios");

module.exports.config = {
  name: "currency", author: "Davbot", version: "1.0", category: "Utility",
  description: "Convertit un montant entre deux devises (taux du jour).",
  usage: "currency <montant> <de> <vers>   ex : currency 100 EUR XOF",
  aliases: ["convert", "devise", "convertir"], adminOnly: false, usePrefix: true, cooldown: 5,
};

const cache = new Map(); // base → { time, rates, date }

async function getRates(base) {
  const hit = cache.get(base);
  if (hit && Date.now() - hit.time < 3600 * 1000) return hit;
  const res = await axios.get(`https://open.er-api.com/v6/latest/${base}`, { timeout: 15000 });
  if (!res.data || res.data.result !== "success") throw new Error("devise inconnue");
  const entry = { time: Date.now(), rates: res.data.rates, date: res.data.time_last_update_utc };
  cache.set(base, entry);
  return entry;
}

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const words = args.filter((a) => !["to", "en", "vers", "->", "→", "="].includes(a.toLowerCase()));
  const amount = parseFloat((words[0] || "").replace(",", "."));
  const from = (words[1] || "").toUpperCase();
  const to = (words[2] || "").toUpperCase();
  if (!Number.isFinite(amount) || !/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) {
    return api.sendMessage("💱 Usage : +currency <montant> <de> <vers>\nEx : +currency 100 EUR XOF · +currency 50 usd eur", id);
  }
  try {
    const { rates, date } = await getRates(from);
    if (!(to in rates)) return api.sendMessage(`❌ Devise « ${to} » inconnue.`, id);
    const out = amount * rates[to];
    const f = (n) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
    await api.sendMessage(`💱 ${f(amount)} ${from} = ${f(out)} ${to}\n📈 1 ${from} = ${rates[to].toLocaleString("fr-FR", { maximumFractionDigits: 4 })} ${to}\n🕐 ${String(date).slice(0, 22)}`, id);
  } catch (e) {
    console.error("currency:", e.message);
    await api.sendMessage(`⚠️ Conversion impossible (${e.message === "devise inconnue" ? `devise « ${from} » inconnue` : "service indisponible"}).`, id);
  }
};
