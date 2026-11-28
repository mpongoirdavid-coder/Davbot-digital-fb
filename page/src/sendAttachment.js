const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");

module.exports = function (event) {
  // attachmentType : 'image' | 'audio' | 'video' | 'file'
  // attachment     : URL http(s) OU chemin d'un fichier local
  return async function sendAttachment(attachmentType, attachment, senderID) {
    const recipientID = senderID || (event.sender && event.sender.id);
    if (!["audio", "file", "image", "video"].includes(attachmentType)) {
      throw { error: "Unsupported attachment type." };
    }
    const endpoint = `https://graph.facebook.com/v20.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`;
    try {
      if (/^https?:\/\//i.test(attachment)) {
        const res = await axios.post(endpoint, {
          recipient: { id: recipientID },
          message: { attachment: { type: attachmentType, payload: { url: attachment, is_reusable: true } } },
          messaging_type: "RESPONSE",
        });
        return res.data;
      }
      // Fichier local : envoi multipart
      const form = new FormData();
      form.append("recipient", JSON.stringify({ id: recipientID }));
      form.append("message", JSON.stringify({ attachment: { type: attachmentType, payload: { is_reusable: true } } }));
      form.append("messaging_type", "RESPONSE");
      form.append("filedata", fs.createReadStream(attachment));
      const res = await axios.post(endpoint, form, {
        headers: form.getHeaders(),
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      });
      return res.data;
    } catch (err) {
      throw err.response ? err.response.data : err.message;
    }
  };
};
