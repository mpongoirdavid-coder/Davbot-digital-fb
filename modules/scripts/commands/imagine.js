const axios = require("axios");
const fs = require("fs");
const os = require("os");
const path = require("path");

module.exports.config = {
  name: "imagine", author: "Davbot", version: "1.0", category: "AI",
  description: "Génère une image à partir d'une description.",
  usage: "imagine <description>   ex : imagine un dragon cyberpunk au coucher du soleil",
  aliases: ["dessine", "generate", "genere"], adminOnly: false, usePrefix: true, cooldown: 20,
};

module.exports.run = async function ({ event }) {
  const id = event.sender.id;
  const prompt = (event.argsText || "").trim();
  if (!prompt) return api.sendMessage("🎨 Usage : +imagine <description>\nEx : +imagine un chat astronaute, style réaliste", id);
  if (prompt.length > 500) return api.sendMessage("❌ Description trop longue (500 caractères max).", id);

  await api.sendMessage("🎨 Génération en cours… (jusqu'à 1 minute)", id);
  api.sendTypingIndicator(true, id).catch(() => {});
  const file = path.join(os.tmpdir(), `davbot_${Date.now()}.jpg`);
  try {
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`;
    const res = await axios.get(url, {
      params: { width: 1024, height: 1024, nologo: true, seed: Math.floor(Math.random() * 1e6) },
      responseType: "arraybuffer", timeout: 90000, maxContentLength: 15 * 1024 * 1024,
    });
    if (!String(res.headers["content-type"] || "").startsWith("image/")) throw new Error("réponse non image");
    fs.writeFileSync(file, res.data);
    await api.sendAttachment("image", file, id);
  } catch (e) {
    console.error("imagine:", e.message || e);
    await api.sendMessage("⚠️ Impossible de générer l'image pour le moment. Réessaie dans un instant.", id);
  } finally {
    fs.unlink(file, () => {});
  }
};
