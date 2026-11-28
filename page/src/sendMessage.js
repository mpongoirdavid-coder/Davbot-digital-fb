const axios = require("axios");

module.exports = function (event) {
  return function sendMessage(text, senderID) {
    const recipientID = senderID || (event.sender && event.sender.id);

    // Function to split the message into chunks
    function splitMessage(text) {
      const maxLength = 2000;
      const messages = [];
      let remainingText = text;

      while (remainingText.length > maxLength) {
        // Find the last newline character within the maxLength limit
        let splitIndex = remainingText.lastIndexOf("\n", maxLength);

        if (splitIndex === -1) {
          splitIndex = maxLength;
        } else {
          splitIndex += 1; // Include the newline character in the split
        }

        messages.push(remainingText.slice(0, splitIndex).trim());
        remainingText = remainingText.slice(splitIndex).trim();
      }

      messages.push(remainingText);
      return messages;
    }

    const messages = splitMessage(text);

    // Envoi séquentiel pour conserver l'ordre des morceaux
    return (async () => {
      const results = [];
      for (const message of messages) {
        results.push(
          await Graph({
            recipient: { id: recipientID },
            message: { text: message },
            messaging_type: "RESPONSE",
          })
        );
      }
      return results;
    })();
  };

  function Graph(form) {
    return axios
      .post(
        `https://graph.facebook.com/v20.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`,
        form
      )
      .then((res) => res.data)
      .catch((err) => {
        throw err.response ? err.response.data : err.message;
      });
  }
};

// If an error occurs please contact @YanMaglinte
// FB: https://www.facebook.com/yandeva.me
