module.exports.config = {
  name: "time", author: "Davbot", version: "1.0", category: "Utility",
  description: "Heure et date dans une ville ou un fuseau horaire.",
  usage: "time [ville]   ex : time Tokyo · time Europe/Paris", aliases: ["heure", "date"], adminOnly: false, usePrefix: true, cooldown: 3,
};

const ZONES = {
  paris: "Europe/Paris", france: "Europe/Paris", londres: "Europe/London", london: "Europe/London",
  bruxelles: "Europe/Brussels", berlin: "Europe/Berlin", madrid: "Europe/Madrid", rome: "Europe/Rome", moscou: "Europe/Moscow",
  abidjan: "Africa/Abidjan", dakar: "Africa/Dakar", bamako: "Africa/Bamako", ouagadougou: "Africa/Ouagadougou",
  lome: "Africa/Lome", lomé: "Africa/Lome", cotonou: "Africa/Porto-Novo", accra: "Africa/Accra", lagos: "Africa/Lagos",
  douala: "Africa/Douala", yaounde: "Africa/Douala", yaoundé: "Africa/Douala", kinshasa: "Africa/Kinshasa", lubumbashi: "Africa/Lubumbashi",
  brazzaville: "Africa/Brazzaville", libreville: "Africa/Libreville", antananarivo: "Indian/Antananarivo", madagascar: "Indian/Antananarivo",
  nairobi: "Africa/Nairobi", johannesburg: "Africa/Johannesburg", casablanca: "Africa/Casablanca", alger: "Africa/Algiers",
  tunis: "Africa/Tunis", le_caire: "Africa/Cairo", caire: "Africa/Cairo", cairo: "Africa/Cairo",
  dubai: "Asia/Dubai", dubaï: "Asia/Dubai", tokyo: "Asia/Tokyo", pekin: "Asia/Shanghai", pékin: "Asia/Shanghai", beijing: "Asia/Shanghai",
  shanghai: "Asia/Shanghai", delhi: "Asia/Kolkata", mumbai: "Asia/Kolkata", singapour: "Asia/Singapore", singapore: "Asia/Singapore",
  newyork: "America/New_York", "new-york": "America/New_York", montreal: "America/Toronto", montréal: "America/Toronto",
  chicago: "America/Chicago", losangeles: "America/Los_Angeles", "los-angeles": "America/Los_Angeles",
  saopaulo: "America/Sao_Paulo", "sao-paulo": "America/Sao_Paulo", sydney: "Australia/Sydney", utc: "UTC",
};

function show(tz) {
  return new Date().toLocaleString("fr-FR", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const q = args.join(" ").trim();
  if (!q) {
    const lines = [["🌍 UTC", "UTC"], ["🇫🇷 Paris", "Europe/Paris"], ["🇺🇸 New York", "America/New_York"], ["🇯🇵 Tokyo", "Asia/Tokyo"]]
      .map(([label, tz]) => `${label} : ${new Date().toLocaleTimeString("fr-FR", { timeZone: tz, hour: "2-digit", minute: "2-digit" })}`);
    return api.sendMessage(`🕐 Heure actuelle\n\n${lines.join("\n")}\n\n💡 +time <ville> pour une ville précise`, id);
  }
  const key = q.toLowerCase().replace(/\s+/g, "-");
  const tz = ZONES[key] || ZONES[key.replace(/-/g, "")] || q;
  let text;
  try {
    text = `🕐 ${q}\n${show(tz)}\n🌐 ${tz}`;
  } catch (e) {
    return api.sendMessage(`❌ Ville ou fuseau « ${q} » inconnu.\nEssaie un fuseau IANA : Europe/Paris, Africa/Abidjan, Asia/Tokyo…`, id);
  }
  await api.sendMessage(text, id);
};
module.exports.show = show;
