# Mise à jour Davbot — IA sans préfixe + nouvelles commandes

## Installation
1. Copie le contenu de ce zip dans ton projet Pagebot (accepte de remplacer les fichiers).
   `config.json` n'est PAS inclus : ton fichier actuel reste intact.
2. `npm install` (ajoute `form-data`).
3. Mets ton ID dans `ADMINS` de `config.json` (tape `+uid` pour le connaître).
4. Relance le bot.

## IA Davbot (sans préfixe)
- Écris simplement ton message : l'IA répond (texte, photo, reply).
- Ou : `ai ...`, `ia ...`, `davbot, ...`, `bot: ...` · `ai reset` efface la mémoire.
- Admin : `+autoai on|off` active/désactive la réponse automatique.

## Commandes (préfixe `+`)
INFO : help · uid · profile · ping · uptime · prefix
AI : ai · imagine
UTILITY : calc · weather · translate · wiki · qr · short · currency · time · password
FUN : dice · flip · choose
ADMIN : users · stats · ban · unban · broadcast · autoai

Aide : `+help` · `+help <commande>` · `+help categorie` · `+help search <mot>` · `+help aliases`

## Corrections du framework
- `sendAttachment` : envoi d'images/audio/vidéo/fichiers par URL ou fichier local (l'ancien code refusait les URL).
- `sendMessage` : les morceaux de messages longs partent dans l'ordre ; destinataire par défaut corrigé.
- `handler.js` : alias de commandes, ponctuation tolérée ("ai, salut"), anti-boucle sur les échos,
  suivi des utilisateurs, bannissement, erreurs captées.
