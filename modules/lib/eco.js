// Économie Davbot : portefeuille, banque, séries, stats. Fichier : data/eco.json
const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "../../data/eco.json");
const CUR = "🪙";
const START = 1000;
const MIN_BET = 10;
const MAX_BET = 100000;

let data = { users: {} };
try {
  if (fs.existsSync(FILE)) data = { users: {}, ...JSON.parse(fs.readFileSync(FILE, "utf8")) };
} catch (e) {
  console.error("ECO: lecture impossible, nouvelle base :", e.message);
}

let timer = null;
function flush() {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE + ".tmp", JSON.stringify(data));
    fs.renameSync(FILE + ".tmp", FILE);
  } catch (e) {
    console.error("ECO: écriture impossible :", e.message);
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

const has = (id) => !!data.users[String(id)];

// Compte du joueur (créé au premier appel)
function acc(id) {
  id = String(id);
  if (!data.users[id]) {
    data.users[id] = {
      wallet: START, bank: 0, streak: 0,
      lastDaily: 0, lastWork: 0, lastRob: 0, lastFish: 0,
      won: 0, lost: 0, created: Date.now(),
    };
    save();
  }
  return data.users[id];
}

function add(id, n) {
  const a = acc(id);
  a.wallet = Math.max(0, a.wallet + Math.floor(n));
  save();
  return a.wallet;
}

// Retire n du portefeuille ; false si pas assez
function take(id, n) {
  const a = acc(id);
  n = Math.floor(n);
  if (n < 0 || a.wallet < n) return false;
  a.wallet -= n;
  save();
  return true;
}

// Fin d'un pari : on crédite le gain total (0 si perdu) et on met à jour les stats
function settle(id, bet, payout) {
  const a = acc(id);
  a.wallet += Math.floor(payout);
  const net = Math.floor(payout) - bet;
  if (net > 0) a.won += net;
  else a.lost += -net;
  save();
  return net;
}

const total = (a) => a.wallet + a.bank;

function ranking() {
  return Object.entries(data.users)
    .map(([id, a]) => ({ id, total: total(a), wallet: a.wallet, bank: a.bank }))
    .sort((x, y) => y.total - x.total);
}
function rank(id) {
  const list = ranking();
  return { pos: list.findIndex((u) => u.id === String(id)) + 1, of: list.length };
}

// Nombre avec espaces : 1 250 000
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const money = (n) => `${fmt(n)} ${CUR}`;

// "100", "2k", "1.5k", "2,5m", "all", "half"  →  entier ou null
function parseAmount(str, max) {
  let s = String(str || "").toLowerCase().replace(/[\s_]/g, "").replace(",", ".");
  if (["all", "max", "tout", "allin"].includes(s)) return { n: max, all: true };
  if (["half", "demi", "moitie", "moitié"].includes(s)) return { n: Math.floor(max / 2), all: false };
  const m = s.match(/^(\d+(?:\.\d+)?)(k|m)?$/);
  if (!m) return null;
  const n = Math.floor(parseFloat(m[1]) * (m[2] === "k" ? 1e3 : m[2] === "m" ? 1e6 : 1));
  return n >= 1 ? { n, all: false } : null;
}

// Valide une mise : { bet } ou { error }
function checkBet(id, str) {
  const a = acc(id);
  const p = parseAmount(str, a.wallet);
  if (!p) return { error: "Mise invalide. Exemples : 100 · 2k · all" };
  let bet = p.n;
  if (p.all && bet > MAX_BET) bet = MAX_BET;
  if (bet < MIN_BET) return { error: `Mise minimum : ${money(MIN_BET)}` };
  if (bet > MAX_BET) return { error: `Mise maximum : ${money(MAX_BET)}` };
  if (bet > a.wallet) return { error: `Pas assez dans ton portefeuille (${money(a.wallet)}). Retire de la banque : +bank ret <montant>` };
  return { bet };
}

const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

module.exports = { CUR, START, MIN_BET, MAX_BET, has, acc, add, take, settle, total, ranking, rank, fmt, money, parseAmount, checkBet, rand, pick, flush };
