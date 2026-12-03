// Mise en forme "style help" : ╭───•  │  ╰───•
const config = require("../../config.json");
const { bold } = require("./format");

const LINE = "─────────────────────";
const P = () => config.PREFIX;

// Carte : titre + lignes (+ pied optionnel)
function card(icon, title, lines, foot) {
  const out = [`╭${LINE}•`, `│ ${icon} ${bold(title)}`, `├${LINE}•`, ...lines.map((l) => `│ ${l}`)];
  if (foot && foot.length) out.push(`├${LINE}•`, ...foot.map((l) => `│ ${l}`));
  out.push(`╰${LINE}•`);
  return out.join("\n");
}

// Carte d'aide d'usage (quand les arguments sont manquants / invalides)
function usage(icon, title, lines, error) {
  const body = error ? [`❌ ${error}`, ...lines] : lines;
  return card(icon, title, body);
}

module.exports = { card, usage, LINE, P, bold };
