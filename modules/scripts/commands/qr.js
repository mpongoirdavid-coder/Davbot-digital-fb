module.exports.config = {
  name: "qr", author: "Davbot", version: "1.0", category: "Utility",
  description: "Génère un QR code à partir d'un texte ou d'un lien.",
  usage: "qr <texte ou lien>", aliases: ["qrcode"], adminOnly: false, usePrefix: true, cooldown: 5,
};

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const text = (event.argsText || "").trim();
  if (!text) return api.sendMessage("🔳 Usage : +qr <texte ou lien>", id);
  if (text.length > 900) return api.sendMessage("❌ Texte trop long (900 caractères max).", id);
  const url = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&margin=10&format=png&data=${encodeURIComponent(text)}`;
  try {
    await api.sendAttachment("image", url, id);
  } catch (e) {
    console.error("qr:", e);
    await api.sendMessage("⚠️ Impossible de générer le QR code.", id);
  }
};
