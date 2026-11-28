// Petite base JSON : utilisateurs, bannis, réglages. Fichier : data/users.json
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const config = require("../../config.json");

const FILE = path.join(__dirname, "../../data/users.json");
let data = { users: {}, settings: { autoAI: true }, stats: { messages: 0, since: Date.now() } };

try {
  if (fs.existsSync(FILE)) {
    const saved = JSON.parse(fs.readFileSync(FILE, "utf8"));
    data = {
      users: saved.users || {},
      settings: { autoAI: true, ...(saved.settings || {}) },
      stats: { messages: 0, since: Date.now(), ...(saved.stats || {}) },
    };
  }
} catch (e) {
  console.error("DB: lecture impossible, nouvelle base :", e.message);
}

let timer = null;
function flush() {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE + ".tmp", JSON.stringify(data));
    fs.renameSync(FILE + ".tmp", FILE);
  } catch (e) {
    console.error("DB: écriture impossible :", e.message);
  }
}
function save() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    flush();
  }, 2000);
  if (timer.unref) timer.unref();
}
process.on("exit", flush);
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    flush();
    process.exit(0);
  });
}

function touch(id) {
  id = String(id);
  const now = Date.now();
  let u = data.users[id];
  if (!u) u = data.users[id] = { id, name: null, firstSeen: now, lastSeen: now, count: 0, banned: false };
  u.lastSeen = now;
  u.count++;
  data.stats.messages++;
  save();
  return u;
}

const get = (id) => data.users[String(id)] || null;
const all = () => Object.values(data.users);
const isBanned = (id) => !!(data.users[String(id)] && data.users[String(id)].banned);

function setBanned(id, banned) {
  id = String(id);
  if (!data.users[id]) data.users[id] = { id, name: null, firstSeen: Date.now(), lastSeen: 0, count: 0, banned: false };
  data.users[id].banned = !!banned;
  save();
}

// Nom Facebook (mis en cache). Ne lève jamais d'erreur.
async function getName(id) {
  id = String(id);
  const u = data.users[id];
  if (u && u.name) return u.name;
  if (u && u.nameFail && Date.now() - u.nameFail < 3600 * 1000) return null;
  try {
    const token = global.PAGE_ACCESS_TOKEN || config.PAGE_ACCESS_TOKEN;
    const res = await axios.get(`https://graph.facebook.com/v20.0/${id}`, {
      params: { fields: "first_name,last_name,name", access_token: token },
      timeout: 8000,
    });
    const d = res.data || {};
    const name = d.name || [d.first_name, d.last_name].filter(Boolean).join(" ") || null;
    if (name && u) {
      u.name = name;
      save();
    }
    return name;
  } catch (e) {
    if (u) {
      u.nameFail = Date.now();
      save();
    }
    return null;
  }
}

const settings = {
  get: (key) => data.settings[key],
  set: (key, value) => {
    data.settings[key] = value;
    save();
  },
};
const stats = () => data.stats;

module.exports = { touch, get, all, isBanned, setBanned, getName, settings, stats, flush };
