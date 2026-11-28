// Calculatrice sécurisée (aucun eval) : + - * / ^ % ( ) pi e sqrt abs sin cos tan log ln floor ceil round
module.exports.config = {
  name: "calc", author: "Davbot", version: "1.0", category: "Utility",
  description: "Calculatrice : + - * / ^ % ( ) sqrt sin cos log pi…",
  usage: "calc <expression>   ex : calc (12+8)*3 / 4", aliases: ["calcul", "math"], adminOnly: false, usePrefix: true, cooldown: 2,
};

const FUNCS = {
  sqrt: Math.sqrt, abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan,
  log: Math.log10, ln: Math.log, floor: Math.floor, ceil: Math.ceil, round: Math.round,
};
const CONSTS = { pi: Math.PI, e: Math.E };

function evaluate(input) {
  const src = input.toLowerCase().replace(/×|x(?=\s*[\d(.])/g, "*").replace(/÷/g, "/").replace(/,/g, ".");
  const tokens = [];
  const re = /\s*(\d+\.?\d*|\.\d+|[a-z]+|[-+*/^%()])/gy;
  let m, last = 0;
  while ((m = re.exec(src))) { tokens.push(m[1]); last = re.lastIndex; }
  if (src.slice(last).trim()) throw new Error("Caractère non reconnu");
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];

  function expr() {
    let v = term();
    while (peek() === "+" || peek() === "-") v = next() === "+" ? v + term() : v - term();
    return v;
  }
  function term() {
    let v = unary();
    while (peek() === "*" || peek() === "/") v = next() === "*" ? v * unary() : v / unary();
    return v;
  }
  function unary() {
    if (peek() === "-") { next(); return -unary(); }
    if (peek() === "+") { next(); return unary(); }
    return power();
  }
  function power() {
    let base = postfix();
    if (peek() === "^") { next(); base = Math.pow(base, unary()); }
    return base;
  }
  function postfix() {
    let v = primary();
    while (peek() === "%") { next(); v /= 100; }
    return v;
  }
  function primary() {
    const t = next();
    if (t === undefined) throw new Error("Expression incomplète");
    if (/^[\d.]/.test(t)) return parseFloat(t);
    if (t === "(") {
      const v = expr();
      if (next() !== ")") throw new Error("Parenthèse manquante");
      return v;
    }
    if (t in CONSTS) return CONSTS[t];
    if (t in FUNCS) {
      if (next() !== "(") throw new Error(`${t} attend des parenthèses`);
      const v = expr();
      if (next() !== ")") throw new Error("Parenthèse manquante");
      return FUNCS[t](v);
    }
    throw new Error(`« ${t} » non reconnu`);
  }

  const result = expr();
  if (i < tokens.length) throw new Error("Expression invalide");
  return result;
}

module.exports.evaluate = evaluate;

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const input = args.join(" ").trim();
  if (!input) return api.sendMessage("🧮 Usage : +calc <expression>\nEx : +calc (12+8)*3/4 · +calc sqrt(144) · +calc 15% * 200", id);
  if (input.length > 200) return api.sendMessage("❌ Expression trop longue.", id);
  try {
    const r = evaluate(input);
    if (!Number.isFinite(r)) return api.sendMessage("❌ Résultat invalide (division par zéro ?).", id);
    const out = Number(r.toPrecision(12));
    await api.sendMessage(`🧮 ${input} = ${out.toLocaleString("fr-FR", { maximumFractionDigits: 10 })}`, id);
  } catch (e) {
    await api.sendMessage(`❌ ${e.message}`, id);
  }
};
