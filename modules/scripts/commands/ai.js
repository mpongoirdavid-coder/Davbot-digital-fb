// =========================================
// 🤖 AI ULTIMATE v4.1
// by Delfa Frost
//
// 🆕 v4.0 :
//   - Récupération du nom Facebook via Graph API
//   - Suivi automatique de tous les utilisateurs (PSID + nom)
//   - Catégorie Admin Temporaire (accès illimité révocable)
//   - !admin addtemp <id>    → promouvoir en admin temp
//   - !admin removetemp <id> → révoquer l'admin temp
//   - !admin list            → liste tous les utilisateurs
//   - !admin temps           → liste les admins temporaires
//   - !admin stats           → statistiques globales
//   - !whoami                → affiche ton nom + ID + rôle
//
// 👑 Hiérarchie des rôles :
//   ADMIN      → permanent, hardcodé, illimité, toutes commandes
//   TEMP_ADMIN → promu par admin, illimité images, pas de cmds admin
//   USER       → 15 images / 12h avec reset auto
// =========================================

'use strict';

const fs       = require('fs');
const path     = require('path');
const axios    = require('axios');
const FormData = require('form-data');
const { sendMessage } = require('../handles/sendMessage');

// =========================================
// ⚙️ CONFIGURATION
// =========================================

const CONFIG = {
  // ── Mémoire ──────────────────────────────
  MAX_MEMORY        : 10,
  MAX_IMAGES_MEMORY : 10,

  // ── Timeouts ─────────────────────────────
  IMAGE_TIMEOUT_MS  : 180_000,
  CHAT_TIMEOUT_MS   : 25_000,  // 25 secondes — aligné sur gpt4.js

  // ── Cache ────────────────────────────────
  CACHE_MAX_AGE_MS  : 2 * 60 * 60 * 1000,

  // ── Anti-spam ────────────────────────────
  RATE_LIMIT_MS     : 4_000,
  RATE_LIMIT_MAX    : 5,
  RATE_WINDOW_MS    : 30_000,

  // ── Système Premium ───────────────────────
  // PSID de l'admin principal (Delfa Frost).
  // Reconnu automatiquement — inviolable.
  ADMIN_PSIDS       : ['26601730022856776'],
  MAX_IMAGES_USER   : 10,
  COOLDOWN_MS       : 12 * 60 * 60 * 1000,
};

// =========================================
// 🎨 STYLES D'IMAGE
// =========================================

const IMAGE_STYLES = {
  anime      : 'anime style, vibrant colors, sharp lineart, Studio Ghibli quality',
  realistic  : 'photorealistic, 8k, hyperdetailed, cinematic lighting, RAW photo',
  cyberpunk  : 'cyberpunk aesthetic, neon lights, rain, futuristic city, blade runner',
  cartoon    : 'cartoon style, bold outlines, flat colors, Disney/Pixar quality',
  fantasy    : 'epic fantasy, magical atmosphere, intricate details, artstation trending',
  minimal    : 'minimalist design, clean lines, pastel colors, soft shadows',
  pixel      : 'pixel art, 16-bit retro style, vibrant palette',
  horror     : 'dark horror atmosphere, eerie lighting, unsettling, creepy details',
  watercolor : 'watercolor painting, soft edges, artistic brush strokes, pastel tones',
};

// =========================================
// 📦 MODULE
// =========================================

module.exports = {

  name        : 'ai',
  author      : 'Delfa Frost',
  description : 'Ultimate AI System v4.1 — Chat · Image · Édition · Premium',
  version     : '4.1.0',

  // ─── STATE EN MÉMOIRE ─────────────────────
  imageMemory        : {},
  conversationMemory : {},
  userStyles         : {},
  rateLimitMap       : {},
  nameCache          : {},   // { userId: 'Prénom Nom' } — cache des noms FB

  // =========================================
  // 🚀 MAIN EXECUTE
  // =========================================

  async execute(senderId, args, pageAccessToken, event) {
    try {

      // ── Cache folder ──────────────────────
      const cacheFolder = path.join(__dirname, 'cache');
      if (!fs.existsSync(cacheFolder)) {
        fs.mkdirSync(cacheFolder, { recursive: true });
      }

      // ── Nettoyage cache auto ───────────────
      this.cleanOldCache(cacheFolder);

      // ── Rate limiting ─────────────────────
      if (this.isRateLimited(senderId)) {
        return sendMessage(senderId, {
          text: '⏳ | Doucement ! Attends quelques secondes.',
        }, pageAccessToken);
      }

      // ── Enregistrement utilisateur ────────
      // Chaque fois que quelqu'un interagit, on sauvegarde son PSID + nom
      await this.trackUser(senderId, pageAccessToken);

      const prompt = args.join(' ').trim();

      // ── Sauvegarde image en PJ ────────────
      if (event?.message?.attachments?.[0]?.type === 'image') {
        this.addImageMemory(senderId, {
          type      : 'url',
          value     : event.message.attachments[0].payload.url,
          createdAt : Date.now(),
        });
      }

      // ── Commandes spéciales ───────────────
      const handled = await this.handleSpecialCommands(senderId, prompt, pageAccessToken, event);
      if (handled) return;

      // ── Prompt vide ───────────────────────
      if (!prompt) {
        if (event?.message?.attachments) return;
        return sendMessage(senderId, { text: this.buildHelpMessage(senderId) }, pageAccessToken);
      }

      // ── Typing indicator ──────────────────
      await this.sendTypingOn(senderId, pageAccessToken);

      // ── Détection d'intention ─────────────
      const { intent } = this.detectIntent(prompt, event);

      if (intent === 'generate_image') {
        return await this.generateImage(senderId, prompt, pageAccessToken, cacheFolder);
      }
      if (intent === 'edit_image') {
        return await this.editImage(senderId, prompt, pageAccessToken, event, cacheFolder);
      }

      return await this.chatAI(senderId, prompt, pageAccessToken);

    } catch (err) {
      console.error('[AI] MAIN ERROR:', err.message);
      return sendMessage(senderId, {
        text: '❌ | Une erreur inattendue est survenue.',
      }, pageAccessToken);
    }
  },

  // =========================================
  // 👤 SUIVI & NOM FACEBOOK
  // =========================================

  // Récupère le nom Facebook via Graph API
  async getFacebookName(psid, token) {
    // Vérifier le cache en mémoire d'abord
    if (this.nameCache[psid]) return this.nameCache[psid];

    try {
      const { data } = await axios.get(
        `https://graph.facebook.com/v22.0/${psid}`,
        {
          params  : { fields: 'name,first_name', access_token: token },
          timeout : 6_000,
        }
      );
      const name = data?.name || data?.first_name || 'Utilisateur';
      this.nameCache[psid] = name;
      return name;
    } catch (e) {
      console.warn(`[AI] Nom Facebook introuvable pour ${psid}:`, e.message);
      return 'Utilisateur';
    }
  },

  // Enregistre un utilisateur dès sa première interaction
  async trackUser(userId, token) {
    try {
      const db   = this.loadDb();
      const name = await this.getFacebookName(userId, token);

      if (!db[userId]) {
        // Première interaction — créer le profil
        db[userId] = {
          userId,
          name,
          role            : 'user',
          imagesUsed      : 0,
          remainingImages : CONFIG.MAX_IMAGES_USER,
          lastResetTime   : Date.now(),
          cooldownEnd     : null,
          unlimitedAccess : false,
          firstSeen       : Date.now(),
          lastSeen        : Date.now(),
        };
      } else {
        // Mise à jour du nom et de la dernière visite
        db[userId].name     = name;
        db[userId].lastSeen = Date.now();
      }

      this.saveDb(db);
    } catch (e) {
      console.warn('[AI] trackUser error:', e.message);
    }
  },

  // =========================================
  // ⌨️ COMMANDES SPÉCIALES
  // =========================================

  async handleSpecialCommands(senderId, prompt, token, event) {
    if (!prompt) return false;
    const lower    = prompt.toLowerCase().trim();
    const isAdmin  = this.isAdmin(senderId);
    const isTempAdmin = this.isTempAdmin(senderId);
    const userName = await this.getFacebookName(senderId, token);

    // ─────────────────────────────────────────
    // !whoami — nom Facebook + ID + rôle
    // ─────────────────────────────────────────
    if (lower === '!status') {
      const data = this.getUserData(senderId);

      // ── Admin principal → affichage fixe et soigné ──
      if (isAdmin) {
        await sendMessage(senderId, {
          text:
`🪪 Ton profil

👤 Nom : ʚʆɞ Delfa Frost ʚʆɞ
🔑 ID  : ${senderId}
🏅 Rôle : 👑 Administrateur (permanent)
✅ Accès illimité`,
        }, token);
        return true;
      }

      // ── Admin temporaire ──────────────────────────
      if (isTempAdmin) {
        await sendMessage(senderId, {
          text:
`🪪 Ton profil

👤 Nom : ${userName}
🔑 ID  : ${senderId}
🏅 Rôle : ⭐ Admin Temporaire
✅ Accès illimité`,
        }, token);
        return true;
      }

      // ── Utilisateur normal ────────────────────────
      const timeLeft = this.getTimeUntilReset(data.lastResetTime);
      await sendMessage(senderId, {
        text:
`🪪 Ton profil

👤 Nom : ${userName}
🔑 ID  : ${senderId}
🏅 Rôle : 👤 Utilisateur
📊 Images restantes : ${data.remainingImages} / ${CONFIG.MAX_IMAGES_USER}
⏳ Reset dans : ${timeLeft}`,
      }, token);
      return true;
    }

    // ─────────────────────────────────────────
    // !help — liste toutes les fonctionnalités
    // ─────────────────────────────────────────
    if (lower === '!help' || lower === 'help') {
      const isAdm  = this.isAdmin(senderId);
      const isTemp = this.isTempAdmin(senderId);

      const userSection =
`╔══════════════════════════╗
  🤖 AI ULTIMATE v4.1 — AIDE
╚══════════════════════════╝

━━━━━━━━━━━━━━━
🎨 GÉNÉRATION D'IMAGE
━━━━━━━━━━━━━━━
Envoie une description pour générer une image :
• Génère Naruto en mode Hokage
• Crée un dragon cyberpunk 4K
• Dessine un samouraï réaliste
• Un logo minimaliste pour une startup

━━━━━━━━━━━━━━━
🛠️ MODIFICATION D'IMAGE
━━━━━━━━━━━━━━━
• Envoie une image + instruction
• Ou reply à une image existante
Exemples :
• "Mets un fond animé"
• "Change la couleur en rouge"
• "Ajoute des effets cyberpunk"

━━━━━━━━━━━━━━━
💬 DISCUSSION IA
━━━━━━━━━━━━━━━
Pose n'importe quelle question :
• Pourquoi les IA sont payantes ?
• Comment fonctionne le machine learning ?
• Explique-moi la blockchain
L'IA se souvient de tes 10 derniers messages.

━━━━━━━━━━━━━━━
⌨️ COMMANDES
━━━━━━━━━━━━━━━
!help       → affiche ce menu
!status     → ton profil (nom, ID, rôle, stats)
!mémoire    → état de ta session
!reset      → efface ta mémoire de conversation
!style      → voir les styles disponibles
!style <nom> → changer le style d'image

━━━━━━━━━━━━━━━
🎨 STYLES D'IMAGE
━━━━━━━━━━━━━━━
• anime       • realistic
• cyberpunk   • cartoon
• fantasy     • minimal
• pixel       • horror
• watercolor

━━━━━━━━━━━━━━━
📊 LIMITE
━━━━━━━━━━━━━━━
• 10 générations/modifications par 12h
• Compteur partagé (génération + édition)
• Reset automatique après 12h exactes`;

      const tempSection =
`
━━━━━━━━━━━━━━━
⭐ ADMIN TEMPORAIRE
━━━━━━━━━━━━━━━
• Génération illimitée
• Modification illimitée
• Aucun cooldown`;

      const adminSection =
`
━━━━━━━━━━━━━━━
👑 COMMANDES ADMIN
━━━━━━━━━━━━━━━
!admin stats           → statistiques globales
!admin list            → liste tous les utilisateurs
!admin temps           → liste les admins temporaires
!admin addtemp <id>    → promouvoir en admin temp
!admin removetemp <id> → révoquer un admin temp
!admin reset <id>      → reset le compteur d'un user
!admin resetall        → reset tous les utilisateurs`;

      let msg = userSection;
      if (isTemp)  msg += tempSection;
      if (isAdm)   msg += adminSection;

      await sendMessage(senderId, { text: msg }, token);
      return true;
    }

    // ─────────────────────────────────────────
    // !reset — vider la mémoire conversation
    // ─────────────────────────────────────────
    if (lower === '!reset' || lower === 'reset mémoire') {
      this.conversationMemory[senderId] = [];
      this.imageMemory[senderId]        = [];
      this.userStyles[senderId]         = null;
      await sendMessage(senderId, {
        text: '🗑️ | Mémoire effacée ! On repart de zéro.',
      }, token);
      return true;
    }

    // ─────────────────────────────────────────
    // !style — changer le style d'image
    // ─────────────────────────────────────────
    if (lower.startsWith('!style')) {
      const styleName = lower.replace('!style', '').trim();
      if (!styleName) {
        const list = Object.keys(IMAGE_STYLES).map(s => `• ${s}`).join('\n');
        await sendMessage(senderId, {
          text: `🎨 Styles disponibles :\n${list}\n\nExemple : !style anime`,
        }, token);
        return true;
      }
      if (IMAGE_STYLES[styleName]) {
        this.userStyles[senderId] = styleName;
        await sendMessage(senderId, { text: `✅ Style défini : ${styleName}` }, token);
      } else {
        await sendMessage(senderId, {
          text: `❌ Style inconnu.\nDisponibles : ${Object.keys(IMAGE_STYLES).join(', ')}`,
        }, token);
      }
      return true;
    }

    // ─────────────────────────────────────────
    // !mémoire — état de la session
    // ─────────────────────────────────────────
    if (['!mémoire', '!memoire', '!memory'].includes(lower)) {
      const mem   = this.conversationMemory[senderId] || [];
      const imgs  = (this.imageMemory[senderId] || []).length;
      const style = this.userStyles[senderId] || 'aucun';
      const data  = this.getUserData(senderId);

      let roleLabel = '👤 Utilisateur';
      if (isAdmin)     roleLabel = '👑 Admin permanent';
      else if (isTempAdmin) roleLabel = '⭐ Admin temporaire';

      let statsLine = '';
      if (!isAdmin && !isTempAdmin) {
        const timeLeft = this.getTimeUntilReset(data.lastResetTime);
        statsLine = `\n• Images restantes : ${data.remainingImages} / ${CONFIG.MAX_IMAGES_USER}\n• Reset dans : ${timeLeft}`;
      } else {
        statsLine = '\n• Accès : Illimité';
      }

      await sendMessage(senderId, {
        text:
`🧠 État de ta session

👤 ${userName}
🏅 Rôle : ${roleLabel}
💬 ${mem.length} message(s) en mémoire
🖼️ ${imgs} image(s) en mémoire
🎨 Style : ${style}${statsLine}`,
      }, token);
      return true;
    }

    // ─────────────────────────────────────────
    // !admin — commandes réservées à l'admin principal
    // ─────────────────────────────────────────
    if (lower.startsWith('!admin')) {
      if (!isAdmin) {
        await sendMessage(senderId, {
          text: '🔒 | Accès refusé. Commande réservée à l\'administrateur principal.',
        }, token);
        return true;
      }

      const sub = prompt.trim().slice(6).trim(); // ce qui suit "!admin"

      // ── !admin stats ──────────────────────
      if (!sub || sub === 'stats') {
        const db         = this.loadDb();
        const total      = Object.keys(db).length;
        const admins     = Object.values(db).filter(u => u.role === 'temp_admin').length;
        const blocked    = Object.values(db).filter(u =>
          u.role === 'user' && u.remainingImages <= 0
        ).length;
        const active     = total - blocked - admins - 1; // -1 pour l'admin principal

        await sendMessage(senderId, {
          text:
`📊 Statistiques — AI Bot

👥 Utilisateurs : ${total}
⭐ Admins temp  : ${admins}
✅ Actifs       : ${active}
⛔ En cooldown  : ${blocked}

👑 Admin principal : ${userName}`,
        }, token);
        return true;
      }

      // ── !admin list ───────────────────────
      if (sub === 'list') {
        const db    = this.loadDb();
        const users = Object.values(db);
        if (!users.length) {
          await sendMessage(senderId, { text: '📋 Aucun utilisateur enregistré.' }, token);
          return true;
        }

        // Paginer si trop d'utilisateurs (max 15 par message)
        const lines = users.map(u => {
          let icon = '👤';
          if (CONFIG.ADMIN_PSIDS.includes(u.userId)) icon = '👑';
          else if (u.role === 'temp_admin')           icon = '⭐';
          const name = u.name || 'Inconnu';
          const seen = u.lastSeen
            ? new Date(u.lastSeen).toLocaleDateString('fr-FR')
            : '?';
          return `${icon} ${name}\n   ID : ${u.userId}\n   Vu : ${seen}`;
        });

        // Découper en blocs de 10
        const chunks = [];
        for (let i = 0; i < lines.length; i += 10) {
          chunks.push(lines.slice(i, i + 10));
        }

        for (let i = 0; i < chunks.length; i++) {
          await sendMessage(senderId, {
            text: `📋 Utilisateurs (${i + 1}/${chunks.length}) :\n\n${chunks[i].join('\n\n')}`,
          }, token);
        }
        return true;
      }

      // ── !admin temps ──────────────────────
      if (sub === 'temps') {
        const db    = this.loadDb();
        const temps = Object.values(db).filter(u => u.role === 'temp_admin');
        if (!temps.length) {
          await sendMessage(senderId, { text: '⭐ Aucun admin temporaire actif.' }, token);
          return true;
        }
        const lines = temps.map(u =>
          `⭐ ${u.name || 'Inconnu'}\n   ID : ${u.userId}\n   Depuis : ${new Date(u.tempAdminSince || 0).toLocaleDateString('fr-FR')}`
        ).join('\n\n');
        await sendMessage(senderId, {
          text: `⭐ Admins Temporaires (${temps.length}) :\n\n${lines}`,
        }, token);
        return true;
      }

      // ── !admin addtemp <id> ───────────────
      if (sub.toLowerCase().startsWith('addtemp ')) {
        const targetId = sub.slice(8).trim();
        if (!targetId) {
          await sendMessage(senderId, { text: '❌ Usage : !admin addtemp <ID>' }, token);
          return true;
        }
        if (CONFIG.ADMIN_PSIDS.includes(targetId)) {
          await sendMessage(senderId, { text: '⚠️ Cet utilisateur est déjà admin principal.' }, token);
          return true;
        }

        // Récupérer le nom de la cible
        const targetName = await this.getFacebookName(targetId, token);

        // Promouvoir en admin temporaire
        const db = this.loadDb();
        db[targetId] = {
          ...(db[targetId] || {
            userId          : targetId,
            imagesUsed      : 0,
            remainingImages : CONFIG.MAX_IMAGES_USER,
            lastResetTime   : Date.now(),
            cooldownEnd     : null,
            firstSeen       : Date.now(),
          }),
          name            : targetName,
          role            : 'temp_admin',
          unlimitedAccess : true,
          tempAdminSince  : Date.now(),
          lastSeen        : Date.now(),
        };
        this.saveDb(db);

        await sendMessage(senderId, {
          text:
`✅ Admin temporaire ajouté !

⭐ Nom : ${targetName}
🔑 ID  : ${targetId}

Accès accordé :
• Génération illimitée
• Modification illimitée
• Aucun cooldown

Pour révoquer : !admin removetemp ${targetId}`,
        }, token);
        return true;
      }

      // ── !admin removetemp <id> ────────────
      if (sub.toLowerCase().startsWith('removetemp ')) {
        const targetId = sub.slice(11).trim();
        if (!targetId) {
          await sendMessage(senderId, { text: '❌ Usage : !admin removetemp <ID>' }, token);
          return true;
        }

        const db = this.loadDb();
        if (!db[targetId] || db[targetId].role !== 'temp_admin') {
          await sendMessage(senderId, { text: `❌ ${targetId} n'est pas admin temporaire.` }, token);
          return true;
        }

        const targetName = db[targetId].name || 'Inconnu';

        // Rétrograder en utilisateur normal
        db[targetId].role            = 'user';
        db[targetId].unlimitedAccess = false;
        db[targetId].tempAdminSince  = null;
        db[targetId].remainingImages = CONFIG.MAX_IMAGES_USER;
        db[targetId].imagesUsed      = 0;
        db[targetId].lastResetTime   = Date.now();
        db[targetId].cooldownEnd     = null;
        this.saveDb(db);

        await sendMessage(senderId, {
          text:
`🚫 Admin temporaire révoqué.

👤 Nom : ${targetName}
🔑 ID  : ${targetId}

Cet utilisateur est repassé en mode Utilisateur normal (15 images / 12h).`,
        }, token);
        return true;
      }

      // ── !admin reset <id> ─────────────────
      if (sub.toLowerCase().startsWith('reset ')) {
        const targetId = sub.slice(6).trim();
        const db       = this.loadDb();
        if (!db[targetId]) {
          await sendMessage(senderId, { text: `❌ Utilisateur ${targetId} introuvable.` }, token);
          return true;
        }
        db[targetId].imagesUsed      = 0;
        db[targetId].remainingImages = CONFIG.MAX_IMAGES_USER;
        db[targetId].lastResetTime   = Date.now();
        db[targetId].cooldownEnd     = null;
        this.saveDb(db);
        const n = db[targetId].name || targetId;
        await sendMessage(senderId, { text: `✅ Compteur de ${n} réinitialisé.` }, token);
        return true;
      }

      // ── !admin resetall ───────────────────
      if (sub === 'resetall') {
        const db = this.loadDb();
        let count = 0;
        for (const uid of Object.keys(db)) {
          if (db[uid].role === 'user') {
            db[uid].imagesUsed      = 0;
            db[uid].remainingImages = CONFIG.MAX_IMAGES_USER;
            db[uid].lastResetTime   = Date.now();
            db[uid].cooldownEnd     = null;
            count++;
          }
        }
        this.saveDb(db);
        await sendMessage(senderId, { text: `✅ ${count} utilisateur(s) réinitialisé(s).` }, token);
        return true;
      }

      // ── Aide admin ────────────────────────
      await sendMessage(senderId, {
        text:
`👑 Commandes Admin :

📊 !admin stats
📋 !admin list
⭐ !admin temps
➕ !admin addtemp <id>
➖ !admin removetemp <id>
🔄 !admin reset <id>
🔄 !admin resetall`,
      }, token);
      return true;
    }

    return false;
  },

  // =========================================
  // 👑 SYSTÈME DE RÔLES
  // =========================================

  // Admin permanent — hardcodé, inviolable
  isAdmin(userId) {
    return CONFIG.ADMIN_PSIDS.includes(String(userId).trim());
  },

  // Admin temporaire — promu par l'admin principal
  isTempAdmin(userId) {
    if (this.isAdmin(userId)) return false; // déjà admin permanent
    try {
      const db = this.loadDb();
      return db[userId]?.role === 'temp_admin' && db[userId]?.unlimitedAccess === true;
    } catch { return false; }
  },

  // Accès illimité = admin permanent OU admin temp
  hasUnlimitedAccess(userId) {
    return this.isAdmin(userId) || this.isTempAdmin(userId);
  },

  // =========================================
  // 👤 DONNÉES UTILISATEUR
  // =========================================

  getUserData(userId) {
    const db = this.loadDb();
    if (!db[userId]) {
      db[userId] = {
        userId,
        name            : 'Inconnu',
        role            : 'user',
        imagesUsed      : 0,
        remainingImages : CONFIG.MAX_IMAGES_USER,
        lastResetTime   : Date.now(),
        cooldownEnd     : null,
        unlimitedAccess : false,
        firstSeen       : Date.now(),
        lastSeen        : Date.now(),
      };
      this.saveDb(db);
    }
    return db[userId];
  },

  saveUserData(userId, updates) {
    const db   = this.loadDb();
    db[userId] = { ...(db[userId] || {}), ...updates };
    this.saveDb(db);
  },

  loadDb() {
    try {
      const p = this.getDbPath();
      if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch (e) { console.warn('[AI] DB load error:', e.message); }
    return {};
  },

  saveDb(db) {
    try {
      const p   = this.getDbPath();
      const dir = path.dirname(p);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(p, JSON.stringify(db, null, 2));
    } catch (e) { console.error('[AI] DB save error:', e.message); }
  },

  getDbPath() {
    return path.join(__dirname, 'data', 'users.json');
  },

  // =========================================
  // 🎟️ SYSTÈME DE LIMITES IMAGE
  // =========================================

  checkAndResetCooldown(userId) {
    if (this.hasUnlimitedAccess(userId)) return this.getUserData(userId);
    const data    = this.getUserData(userId);
    const elapsed = Date.now() - data.lastResetTime;
    if (elapsed >= CONFIG.COOLDOWN_MS) {
      this.saveUserData(userId, {
        imagesUsed      : 0,
        remainingImages : CONFIG.MAX_IMAGES_USER,
        lastResetTime   : Date.now(),
        cooldownEnd     : null,
      });
      return this.getUserData(userId);
    }
    return data;
  },

  checkImageAccess(userId) {
    if (this.hasUnlimitedAccess(userId)) {
      const isPerma = this.isAdmin(userId);
      return { allowed: true, isAdmin: isPerma, isTempAdmin: !isPerma };
    }
    const data = this.checkAndResetCooldown(userId);
    if (data.remainingImages <= 0) {
      return {
        allowed     : false,
        isAdmin     : false,
        isTempAdmin : false,
        timeLeft    : this.getTimeUntilReset(data.lastResetTime),
        remaining   : 0,
      };
    }
    return { allowed: true, isAdmin: false, isTempAdmin: false, remaining: data.remainingImages };
  },

  consumeImageCredit(userId) {
    if (this.hasUnlimitedAccess(userId)) return;
    const data = this.getUserData(userId);
    const next = Math.max(0, (data.remainingImages || 0) - 1);
    this.saveUserData(userId, {
      imagesUsed      : (data.imagesUsed || 0) + 1,
      remainingImages : next,
      cooldownEnd     : next <= 0 ? Date.now() + CONFIG.COOLDOWN_MS : data.cooldownEnd,
    });
  },

  getTimeUntilReset(lastResetTime) {
    const rem = Math.max(0, CONFIG.COOLDOWN_MS - (Date.now() - lastResetTime));
    const h   = Math.floor(rem / 3_600_000);
    const m   = Math.floor((rem % 3_600_000) / 60_000);
    const s   = Math.floor((rem % 60_000) / 1000);
    if (h > 0) return `${h}h ${m}min`;
    if (m > 0) return `${m}min ${s}s`;
    return `${s}s`;
  },

  buildSuccessMessage(userId) {
    if (this.isAdmin(userId))     return '👑 Accès Admin — illimité.';
    if (this.isTempAdmin(userId)) return '⭐ Accès Admin Temporaire — illimité.';
    const data     = this.getUserData(userId);
    const timeLeft = this.getTimeUntilReset(data.lastResetTime);
    return `✅ Image traitée !\n\n📊 Restantes : ${data.remainingImages} / ${CONFIG.MAX_IMAGES_USER}\n⏳ Reset dans : ${timeLeft}`;
  },

  buildLimitMessage(timeLeft) {
    return `⚠️ Limite atteinte.\n\nTu as utilisé tes ${CONFIG.MAX_IMAGES_USER} images disponibles.\n\n⏳ Réessaie dans : ${timeLeft}`;
  },

  // =========================================
  // 🎨 GENERATE IMAGE
  // =========================================

  async generateImage(senderId, prompt, token, cacheFolder) {
    try {
      const access = this.checkImageAccess(senderId);
      if (!access.allowed) {
        return sendMessage(senderId, { text: this.buildLimitMessage(access.timeLeft) }, token);
      }

      let statusMsg = `🎨 Génération en cours... (${access.remaining} restantes)`;
      if (access.isAdmin)     statusMsg = '👑 Admin — génération illimitée...';
      if (access.isTempAdmin) statusMsg = '⭐ Admin Temp — génération illimitée...';

      await sendMessage(senderId, { text: statusMsg }, token);

      const style      = this.userStyles[senderId];
      const styleText  = style ? IMAGE_STYLES[style] + ', ' : '';
      const fullPrompt = styleText + prompt;

      const imageBuffer = await this.fetchImageWithRetry(
        'https://gem-tw6a.onrender.com/generate',
        { prompt: fullPrompt, ratio: '1:1', format: 'jpg' },
        3
      );

      if (!imageBuffer) {
        return sendMessage(senderId, { text: '❌ | Impossible de générer l\'image.' }, token);
      }

      const filePath = path.join(cacheFolder, `gen_${Date.now()}.jpg`);
      fs.writeFileSync(filePath, imageBuffer);

      await this.sendImageFile(senderId, filePath, token);
      this.consumeImageCredit(senderId);
      this.addImageMemory(senderId, { type: 'file', value: filePath, createdAt: Date.now() });
      await sendMessage(senderId, { text: this.buildSuccessMessage(senderId) }, token);

      if (!style && !this.hasUnlimitedAccess(senderId)) {
        await sendMessage(senderId, {
          text: '💡 Astuce : !style anime (ou realistic, cyberpunk…)',
        }, token);
      }

    } catch (err) {
      console.error('[AI] GENERATE ERROR:', err.message);
      return sendMessage(senderId, { text: '❌ | Erreur lors de la génération.' }, token);
    }
  },

  // =========================================
  // 🛠️ EDIT IMAGE
  // =========================================

  async editImage(senderId, instruction, token, event, cacheFolder) {
    try {
      const access = this.checkImageAccess(senderId);
      if (!access.allowed) {
        return sendMessage(senderId, { text: this.buildLimitMessage(access.timeLeft) }, token);
      }

      let statusMsg = `🛠️ Modification en cours... (${access.remaining} restantes)`;
      if (access.isAdmin)     statusMsg = '👑 Admin — modification illimitée...';
      if (access.isTempAdmin) statusMsg = '⭐ Admin Temp — modification illimitée...';

      await sendMessage(senderId, { text: statusMsg }, token);

      let imageBuffer = null;

      // Image en PJ directe
      if (event?.message?.attachments?.[0]?.type === 'image') {
        try {
          const url = event.message.attachments[0].payload.url;
          const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 20_000 });
          imageBuffer = res.data;
        } catch (e) { console.warn('[AI] PJ fetch failed:', e.message); }
      }

      // Image dans le reply
      if (!imageBuffer) {
        const mid = event?.message?.reply_to?.mid || event?.message?.reply_to?.message_id;
        if (mid) {
          try {
            const { data } = await axios.get(
              `https://graph.facebook.com/v22.0/${mid}`,
              { params: { fields: 'attachments', access_token: token }, timeout: 10_000 }
            );
            const url = data?.attachments?.data?.[0]?.image_data?.url;
            if (url) {
              const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 20_000 });
              imageBuffer = res.data;
            }
          } catch (e) { console.warn('[AI] Reply fetch failed:', e.message); }
        }
      }

      // Fallback mémoire image
      if (!imageBuffer) {
        const imgs = this.imageMemory[senderId] || [];
        if (!imgs.length) {
          return sendMessage(senderId, {
            text: '⚠️ | Aucune image trouvée. Envoie une image ou reply à une image.',
          }, token);
        }
        const latest = imgs[0];
        try {
          if (latest.type === 'file') {
            if (!fs.existsSync(latest.value)) {
              return sendMessage(senderId, { text: '❌ | Image supprimée. Renvoie-en une.' }, token);
            }
            imageBuffer = fs.readFileSync(latest.value);
          } else {
            const res = await axios.get(latest.value, { responseType: 'arraybuffer', timeout: 20_000 });
            imageBuffer = res.data;
          }
        } catch (e) {
          return sendMessage(senderId, { text: '❌ | Impossible de récupérer l\'image.' }, token);
        }
      }

      const imgBase64  = Buffer.from(imageBuffer).toString('base64');
      const editBuffer = await this.fetchImageWithRetry(
        'https://gem-tw6a.onrender.com/edit',
        { prompt: instruction, image: imgBase64, format: 'jpg' },
        2
      );

      if (!editBuffer) {
        return sendMessage(senderId, { text: '❌ | Impossible de modifier l\'image.' }, token);
      }

      const editedPath = path.join(cacheFolder, `edit_${Date.now()}.jpg`);
      fs.writeFileSync(editedPath, editBuffer);

      await this.sendImageFile(senderId, editedPath, token);
      this.consumeImageCredit(senderId);
      this.addImageMemory(senderId, { type: 'file', value: editedPath, createdAt: Date.now() });
      await sendMessage(senderId, { text: this.buildSuccessMessage(senderId) }, token);

    } catch (err) {
      console.error('[AI] EDIT ERROR:', err.message);
      return sendMessage(senderId, { text: '❌ | Erreur lors de la modification.' }, token);
    }
  },

  // =========================================
  // 💬 CHAT AI
  // =========================================

  async chatAI(senderId, prompt, token) {
    try {
      const lang    = this.detectLanguage(prompt);
      const history = this.getMemory(senderId)
        .map(m => `${m.role === 'user' ? 'Utilisateur' : 'Assistant'}: ${m.content}`)
        .join('\n');

      // System prompt aligné sur gpt4.js — naturel et conversationnel
      const systemPrompt = lang === 'en'
        ? `You are a natural conversational AI, like ChatGPT.
Answer directly and clearly.
Remember the context.
Clear, human and fluid response.`
        : `Tu es une IA conversationnelle naturelle, comme ChatGPT.
Tu réponds directement à la question.
Tu te souviens du contexte.
Réponse claire, humaine et fluide.
Sans formatage markdown (pas de **, pas de #).`;

      const finalPrompt =
`${systemPrompt}

Historique :
${history || 'Aucun historique.'}

Question :
${prompt}`;

      const reply = await this.fastApis(finalPrompt);

      if (!reply) {
        return sendMessage(senderId, {
          text: 'Je rencontre un souci technique, peux-tu reformuler ta question ?',
        }, token);
      }

      const finalText = this.cleanText(reply);

      // Découper en morceaux si la réponse est longue (comme gpt4.js)
      const messages = this.splitTextBySentence(finalText);
      for (const msg of messages) {
        await sendMessage(senderId, { text: msg }, token);
      }

      this.saveMemory(senderId, 'user',      prompt);
      this.saveMemory(senderId, 'assistant', finalText);

    } catch (err) {
      console.error('[AI] CHAT ERROR:', err.message);
      return sendMessage(senderId, { text: 'Une erreur est survenue. Réessaie plus tard.' }, token);
    }
  },

  // =========================================
  // ⚡ FAST APIs
  // =========================================

  async fastApis(prompt) {

    // ─── Même logique que gpt4.js — fiable et éprouvée ───
    //
    // Copilot reçoit toutes les requêtes en priorité.
    // Si Copilot échoue → transfert séquentiel aux APIs
    // de secours dans l'ordre, jusqu'à obtenir une réponse.
    // Extraction simplifiée identique à gpt4.js.

    const apis = [
      {
        name   : 'Copilot',
        url    : 'https://delfaapiai.vercel.app/ai/copilot',
        params : { message: prompt, model: 'default' },
      },
      {
        name   : 'OSS',
        url    : 'https://delfaapiai.vercel.app/ai/oss',
        params : { text: prompt },
      },
      {
        name   : 'Venice',
        url    : 'https://delfaapiai.vercel.app/ai/venice',
        params : { question: prompt },
      },
      {
        name   : 'ChatGPT-4',
        url    : 'https://delfaapiai.vercel.app/ai/chatgptfree',
        params : { prompt, model: 'chatgpt4' },
      },
      {
        name   : 'ChatGPT-3',
        url    : 'https://delfaapiai.vercel.app/ai/chatgptfree',
        params : { prompt, model: 'chatgpt3' },
      },
    ];

    for (const api of apis) {
      try {
        const { data } = await axios.get(api.url, {
          params  : api.params,
          timeout : CONFIG.CHAT_TIMEOUT_MS,
        });

        // Extraction identique à gpt4.js
        const reply =
          data.answer   ||
          data.response ||
          data.result   ||
          data.message  ||
          data.text     ||
          null;

        if (reply && reply.trim().length > 5) {
          console.log(`[AI] ✅ Réponse via ${api.name}`);
          return reply.trim();
        }

      } catch (err) {
        console.warn(`[AI] ⚠️ ${api.name} indisponible`);
      }
    }

    return null;
  },

  // =========================================
  // 🔄 RETRY IMAGE API
  // =========================================

  async fetchImageWithRetry(url, body, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const res = await axios.post(url, body, {
          responseType : 'arraybuffer',
          timeout      : CONFIG.IMAGE_TIMEOUT_MS,
          headers      : { 'Content-Type': 'application/json' },
        });
        return res.data;
      } catch (err) {
        console.warn(`[AI] Retry ${attempt}/${maxRetries}: ${err.message}`);
        if (attempt < maxRetries) await this.sleep(2000 * attempt);
      }
    }
    return null;
  },

  // =========================================
  // 🧠 DETECT INTENT
  // =========================================

  detectIntent(prompt, event = {}) {
    const text = prompt.toLowerCase().trim();

    const hasReply = !!(event?.message?.reply_to?.mid || event?.message?.reply_to?.message_id);
    const hasImage = event?.message?.attachments?.[0]?.type === 'image';
    if (hasReply || (hasImage && text.length > 2)) return { intent: 'edit_image' };

    const questionStarters = [
      /^pourquoi\b/i, /^comment\b/i, /^quelle?s?\b/i, /^quels?\b/i,
      /^qu[' ]/i, /^que\b/i, /^qui\b/i, /^quand\b/i, /^combien\b/i,
      /^est[\- ]ce (que|qu')/i, /^c[' ]?est quoi\b/i, /^c[' ]?est comment\b/i,
      /^dis[\- ]moi\b/i, /^explique/i, /^parle[\- ]moi\b/i,
      /^tu (peux|sais|connais|as)\b/i, /^peux[\- ]tu\b/i, /^sais[\- ]tu\b/i,
      /^d[' ]?où\b/i, /^selon\b/i,
      /^what\b/i, /^why\b/i, /^how\b/i, /^when\b/i, /^where\b/i, /^who\b/i,
      /^can you\b/i, /^do you\b/i,
    ];
    for (const p of questionStarters) {
      if (p.test(text)) return { intent: 'chat' };
    }

    const questionKeywords = [
      /\?/, /\bc[''']est quoi\b/i, /\bqu[''']est[\- ]ce que\b/i,
      /\bça (signifie|veut dire)\b/i, /\bcomment (ça|fonctionne)\b/i,
      /\bla différence entre\b/i, /\best[\- ]ce que\b/i,
      /\bpourquoi\b/i, /\bà quoi ça sert\b/i,
    ];
    for (const p of questionKeywords) {
      if (p.test(text)) return { intent: 'chat' };
    }

    const generateCommands = [
      /^g[eé]n[eè]re?\b/i, /^cr[eé]e?\b/i, /^dessine?\b/i, /^produis?\b/i,
      /^imagine\b/i, /^generate\b/i, /^create\b/i, /^draw\b/i, /^make\b/i,
      /^paint\b/i, /^render\b/i,
      /fais[\- ]moi (une?|un)\s+(image|photo|dessin|illustration|logo|wallpaper|avatar|affiche)/i,
      /cr[eé]e[\- ](une?|un)\s+(image|photo|dessin|illustration|logo|wallpaper|avatar)/i,
      /g[eé]n[eè]re[\- ](une?|un)\s+(image|photo|dessin|illustration|logo|wallpaper)/i,
      /^(une?|un) (image|dessin|illustration|logo|wallpaper|avatar|affiche|poster)\b/i,
    ];
    for (const p of generateCommands) {
      if (p.test(text)) return { intent: 'generate_image' };
    }

    const looksLikeQuestion =
      /\b(est|sont|était|a|ont|as|avez)\b/i.test(text) ||
      text.endsWith('?') ||
      /^(dis|sais|connais|parle|raconte|explique)/i.test(text) ||
      text.split(' ').length <= 2;

    if (!looksLikeQuestion) {
      const visualNouns = ['wallpaper', 'fanart', 'artwork', 'thumbnail', 'meme',
        'sticker', 'banner', "fond d'écran", 'poster', 'affiche', 'illustration', 'logo'];
      const visualAdjectives = ['cyberpunk', 'réaliste', 'pixel art', '4k', 'hd', 'stylisé', 'cartoon', 'épique'];
      if (visualNouns.some(w => text.includes(w)) && text.split(' ').length >= 3) return { intent: 'generate_image' };
      if (visualAdjectives.some(w => text.includes(w)) && text.split(' ').length >= 4) return { intent: 'generate_image' };
    }

    return { intent: 'chat' };
  },

  // =========================================
  // 🌍 DÉTECTION DE LANGUE
  // =========================================

  detectLanguage(text) {
    const frWords = ['pourquoi', 'comment', 'quelle', 'bonjour', 'salut', 'merci',
                     'génère', 'crée', 'explique', 'dis', 'moi', 'une', 'les', 'est'];
    return frWords.filter(w => text.toLowerCase().includes(w)).length >= 1 ? 'fr' : 'en';
  },

  // =========================================
  // 🛡️ RATE LIMITING
  // =========================================

  isRateLimited(userId) {
    const now  = Date.now();
    const data = this.rateLimitMap[userId] || { count: 0, windowStart: now, lastReq: 0 };
    if (now - data.lastReq < CONFIG.RATE_LIMIT_MS) return true;
    if (now - data.windowStart > CONFIG.RATE_WINDOW_MS) { data.count = 0; data.windowStart = now; }
    data.count++;
    data.lastReq              = now;
    this.rateLimitMap[userId] = data;
    return data.count > CONFIG.RATE_LIMIT_MAX;
  },

  // =========================================
  // 🗑️ CACHE AUTO-CLEAN
  // =========================================

  cleanOldCache(cacheFolder) {
    try {
      const now = Date.now();
      for (const file of fs.readdirSync(cacheFolder)) {
        const fp = path.join(cacheFolder, file);
        try { if (now - fs.statSync(fp).mtimeMs > CONFIG.CACHE_MAX_AGE_MS) fs.unlinkSync(fp); } catch {}
      }
    } catch (e) { console.warn('[AI] Cache cleanup error:', e.message); }
  },

  // =========================================
  // ✉️ TYPING INDICATOR
  // =========================================

  async sendTypingOn(senderId, token) {
    try {
      await axios.post(
        `https://graph.facebook.com/v22.0/me/messages?access_token=${token}`,
        { recipient: { id: senderId }, sender_action: 'typing_on' },
        { timeout: 5000 }
      );
    } catch {}
  },

  // =========================================
  // 🧠 MÉMOIRE CONVERSATION
  // =========================================

  getMemory(userId) {
    if (!this.conversationMemory[userId]) this.conversationMemory[userId] = [];
    return this.conversationMemory[userId];
  },

  saveMemory(userId, role, content) {
    const mem = this.getMemory(userId);
    mem.push({ role, content, ts: Date.now() });
    if (mem.length > CONFIG.MAX_MEMORY) mem.splice(0, mem.length - CONFIG.MAX_MEMORY);
  },

  addImageMemory(senderId, imageData) {
    if (!this.imageMemory[senderId]) this.imageMemory[senderId] = [];
    this.imageMemory[senderId].unshift(imageData);
    this.imageMemory[senderId] = this.imageMemory[senderId].slice(0, CONFIG.MAX_IMAGES_MEMORY);
  },

  // =========================================
  // 🧹 NETTOYAGE TEXTE
  // =========================================

  cleanText(text) {
    if (!text || typeof text !== 'string') return '';
    return text
      .replace(/\*\*/g, '').replace(/\*/g, '').replace(/\|/g, '')
      .replace(/#{1,6}\s/g, '').replace(/\n{3,}/g, '\n\n').trim();
  },

  // Découpe un long texte en morceaux de max 1800 caractères
  // en respectant les fins de phrases (.  !  ?)
  splitTextBySentence(text, maxLength = 1800) {
    const sentences = text.match(/[^.!?]+[.!?]+|\s*$/g) || [];
    const chunks = [];
    let current = '';
    for (const sentence of sentences) {
      if ((current + sentence).length > maxLength) {
        if (current.trim()) chunks.push(current.trim());
        current = sentence;
      } else {
        current += sentence;
      }
    }
    if (current.trim()) chunks.push(current.trim());
    return chunks.length ? chunks : [text];
  },

  // =========================================
  // 🖼️ ENVOI IMAGE (multipart)
  // =========================================

  async sendImageFile(senderId, filePath, token) {
    const form = new FormData();
    form.append('recipient', JSON.stringify({ id: senderId }));
    form.append('message', JSON.stringify({ attachment: { type: 'image', payload: {} } }));
    form.append('filedata', fs.createReadStream(filePath));
    await axios.post(
      `https://graph.facebook.com/v22.0/me/messages?access_token=${token}`,
      form,
      { headers: form.getHeaders(), maxBodyLength: Infinity, timeout: 30_000 }
    );
  },

  // =========================================
  // 📋 MESSAGE D'AIDE
  // =========================================

  buildHelpMessage(senderId) {
    const style   = this.userStyles[senderId] || 'aucun';
    const isAdmin = this.isAdmin(senderId);
    const isTemp  = this.isTempAdmin(senderId);
    const data    = (!isAdmin && !isTemp) ? this.checkAndResetCooldown(senderId) : null;

    let roleLine  = `📊 Images restantes : ${data?.remainingImages} / ${CONFIG.MAX_IMAGES_USER}`;
    if (isAdmin) roleLine = '👑 Rôle : Administrateur (illimité)';
    if (isTemp)  roleLine = '⭐ Rôle : Admin Temporaire (illimité)';

    return `🤖 AI ULTIMATE v4.1

💬 Discussion intelligente
🎨 Génération d'image
🛠️ Modification d'image

━━━━━━━━━━━━━━━
Exemples :
• Génère Naruto en mode Hokage
• Crée un dragon cyberpunk 4K
• Pourquoi les IA sont payantes ?

━━━━━━━━━━━━━━━
Commandes :
• !help   — toutes les fonctionnalités
• !status  — ton profil complet
• !style anime — changer le style
• !reset — effacer la mémoire
• !mémoire — voir l'état

🎨 Style actif : ${style}
${roleLine}
━━━━━━━━━━━━━━━
✅ Reply à une image = modification auto`;
  },

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },
};
