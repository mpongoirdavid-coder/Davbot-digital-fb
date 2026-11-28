// Récupération du contenu d'un message auquel l'utilisateur répond (reply)
const axios = require("axios");
const config = require("../../config.json");

async function getReplied(event) {
  const mid = event && event.message && event.message.reply_to && event.message.reply_to.mid;
  if (!mid) return { text: null, imageUrl: null };
  try {
    const token = global.PAGE_ACCESS_TOKEN || config.PAGE_ACCESS_TOKEN;
    const res = await axios.get(`https://graph.facebook.com/v20.0/${encodeURIComponent(mid)}`, {
      params: { fields: "message,attachments", access_token: token },
      timeout: 10000,
    });
    const d = res.data || {};
    const att = d.attachments && d.attachments.data && d.attachments.data[0];
    const imageUrl = att && ((att.image_data && att.image_data.url) || (/^image\//.test(att.mime_type || "") && att.file_url)) || null;
    return { text: d.message || null, imageUrl };
  } catch (e) {
    return { text: null, imageUrl: null };
  }
}

module.exports = { getReplied };
