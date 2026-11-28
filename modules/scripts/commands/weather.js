const axios = require("axios");

module.exports.config = {
  name: "weather", author: "Davbot", version: "1.0", category: "Utility",
  description: "Météo actuelle et prévisions sur 3 jours pour une ville.",
  usage: "weather <ville>   ex : weather Paris", aliases: ["meteo", "météo"], adminOnly: false, usePrefix: true, cooldown: 5,
};

// Codes météo WMO → [emoji, description]
const WMO = {
  0: ["☀️", "Ciel dégagé"], 1: ["🌤️", "Plutôt dégagé"], 2: ["⛅", "Partiellement nuageux"], 3: ["☁️", "Couvert"],
  45: ["🌫️", "Brouillard"], 48: ["🌫️", "Brouillard givrant"],
  51: ["🌦️", "Bruine légère"], 53: ["🌦️", "Bruine"], 55: ["🌦️", "Bruine forte"],
  61: ["🌧️", "Pluie légère"], 63: ["🌧️", "Pluie"], 65: ["🌧️", "Forte pluie"],
  66: ["🌧️", "Pluie verglaçante"], 67: ["🌧️", "Pluie verglaçante forte"],
  71: ["🌨️", "Neige légère"], 73: ["🌨️", "Neige"], 75: ["❄️", "Forte neige"], 77: ["❄️", "Grains de neige"],
  80: ["🌦️", "Averses légères"], 81: ["🌧️", "Averses"], 82: ["⛈️", "Averses violentes"],
  85: ["🌨️", "Averses de neige"], 86: ["🌨️", "Fortes averses de neige"],
  95: ["⛈️", "Orage"], 96: ["⛈️", "Orage avec grêle"], 99: ["⛈️", "Orage violent avec grêle"],
};
const wmo = (c) => WMO[c] || ["🌡️", "Conditions inconnues"];
module.exports.wmo = wmo;

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const city = args.join(" ").trim();
  if (!city) return api.sendMessage("🌍 Usage : +weather <ville>\nEx : +weather Abidjan", id);
  try {
    const geo = await axios.get("https://geocoding-api.open-meteo.com/v1/search", {
      params: { name: city, count: 1, language: "fr" }, timeout: 15000,
    });
    const place = geo.data && geo.data.results && geo.data.results[0];
    if (!place) return api.sendMessage(`❌ Ville « ${city} » introuvable.`, id);

    const w = await axios.get("https://api.open-meteo.com/v1/forecast", {
      params: {
        latitude: place.latitude, longitude: place.longitude, timezone: "auto", forecast_days: 3,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
      },
      timeout: 15000,
    });
    const c = w.data.current, d = w.data.daily;
    const [emoji, desc] = wmo(c.weather_code);
    const where = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
    let text = `${emoji} Météo — ${where}\n\n🌡️ ${Math.round(c.temperature_2m)}°C (ressenti ${Math.round(c.apparent_temperature)}°C) · ${desc}\n💧 Humidité : ${c.relative_humidity_2m}%\n💨 Vent : ${Math.round(c.wind_speed_10m)} km/h\n\n📅 Prévisions`;
    for (let i = 0; i < d.time.length; i++) {
      const day = new Date(d.time[i] + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
      text += `\n${wmo(d.weather_code[i])[0]} ${day} : ${Math.round(d.temperature_2m_min[i])}° / ${Math.round(d.temperature_2m_max[i])}° · pluie ${d.precipitation_probability_max[i] ?? 0}%`;
    }
    await api.sendMessage(text, id);
  } catch (e) {
    console.error("weather:", e.message);
    await api.sendMessage("⚠️ Service météo indisponible, réessaie plus tard.", id);
  }
};
