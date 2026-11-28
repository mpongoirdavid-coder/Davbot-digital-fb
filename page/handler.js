const fs = require("fs");
const path = require("path");
const config = require("../config.json");
const { getTheme } = require("../website/web.js");
const db = require("../modules/lib/db.js");
const cooldowns = {}; // cooldown par utilisateur et par commande

const say = (text, id) => api.sendMessage(text, id).catch((e) => console.error("sendMessage:", e));

const TRACKED = ["message", "message_reply", "attachments", "postback", "quick_reply"];

module.exports = async function (event) {
  const modulesPath = path.join(__dirname, "../modules/scripts/commands");
  const eventsPath = path.join(__dirname, "../modules/scripts/events");
  const commandFiles = fs.readdirSync(modulesPath).filter((file) => file.endsWith(".js"));

  // Ignore les messages du bot lui-même (évite les boucles) sauf si selfListen est activé
  if (event?.message?.is_echo) {
    if (!config.selfListen) return;
    event.sender.id = event.recipient.id;
  }

  const senderId = event.sender.id;
  const isAdmin = config.ADMINS.includes(senderId);

  // Suivi des utilisateurs + blocage des bannis
  if (TRACKED.includes(event.type)) {
    if (db.isBanned(senderId) && !isAdmin) return;
    const user = db.touch(senderId);
    if (!user.name) db.getName(senderId); // récupération du nom en arrière-plan
  }

  // Texte de la commande : premier mot = nom, le reste = arguments (retours à la ligne conservés dans argsText)
  const messageText = event.message?.text || event.postback?.title || "";
  const match = messageText.match(/^\s*(\S+)([\s\S]*)$/);
  const rawCommandName = match ? match[1] : "";
  const argsText = match ? match[2].trim() : "";
  const args = argsText ? argsText.split(/\s+/) : [];
  event.argsText = argsText;
  event.commandMatched = false;

  let command = null;
  for (const file of commandFiles) {
    let cmd;
    try {
      cmd = require(path.join(modulesPath, file));
    } catch (error) {
      console.error(`Erreur de chargement de ${file}:`, error.message);
      continue;
    }
    if (!cmd || !cmd.config || typeof cmd.config.name !== "string") {
      console.log(`Skipped command: ${file} - missing or invalid config.`);
      continue;
    }

    const names = [cmd.config.name, ...(cmd.config.aliases || [])].map((n) => n.toLowerCase());
    const typed = rawCommandName.toLowerCase();

    if (cmd.config.usePrefix) {
      if (!typed.startsWith(config.PREFIX)) continue;
      if (names.includes(typed.slice(config.PREFIX.length))) {
        command = cmd;
        break;
      }
    } else {
      // Sans préfixe : tolère la ponctuation finale ("ai, bonjour" / "ia: salut")
      if (names.includes(typed.replace(/[,:;!?.]+$/, ""))) {
        command = cmd;
        break;
      }
      // L'utilisateur a mis le préfixe alors que la commande n'en a pas besoin
      if (typed.startsWith(config.PREFIX) && names.includes(typed.slice(config.PREFIX.length))) {
        event.commandMatched = true;
        say(`La commande "${cmd.config.name}" s'utilise sans préfixe. Réessaie sans "${config.PREFIX}".`, senderId);
        break;
      }
    }
  }

  if (command) {
    event.commandMatched = true;
    const cfg = command.config;

    if (cfg.adminOnly && !isAdmin) {
      say("⛔ Tu n'as pas la permission d'utiliser cette commande.", senderId);
    } else {
      const cooldownTime = cfg.cooldown || 0;
      const userCooldown = cooldowns[senderId] || {};
      const lastUsed = userCooldown[cfg.name] || 0;
      const now = Date.now();

      if (!isAdmin && cooldownTime > 0 && now - lastUsed < cooldownTime * 1000) {
        const remaining = Math.ceil((cooldownTime * 1000 - (now - lastUsed)) / 1000);
        say(`⏳ Patiente ${remaining} seconde(s) avant de réutiliser cette commande.`, senderId);
      } else {
        cooldowns[senderId] = { ...userCooldown, [cfg.name]: now };
        console.log(getTheme().gradient(`SYSTEM:`), `${cfg.name} command was executed!`);
        try {
          await command.run({ event, args });
        } catch (error) {
          console.error(`Error executing ${cfg.name}:`, error);
          say("⚠️ Une erreur est survenue pendant l'exécution de la commande.", senderId);
        }
      }
    }
  }

  // Événements (s'exécutent toujours ; l'IA automatique ignore les messages déjà traités comme commande)
  const eventFiles = fs.readdirSync(eventsPath).filter((file) => file.endsWith(".js"));
  for (const file of eventFiles) {
    const ev = require(path.join(eventsPath, file));
    if (!ev.config?.selfListen && event.message?.is_echo) return;
    try {
      await ev.run({ event, args });
    } catch (error) {
      console.error(`Error executing event handler ${file}:`, error);
    }
  }
};
