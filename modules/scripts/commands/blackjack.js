const eco = require("../../lib/eco");
const { card, usage, P, bold } = require("../../lib/ui");
const { send } = require("../../lib/format");

module.exports.config = {
  name: "blackjack", author: "Davbot", version: "1.0", category: "Game",
  description: "Blackjack contre le croupier (tirer / rester / doubler).",
  usage: "blackjack <mise> | blackjack hit | blackjack stand | blackjack double", aliases: ["bj", "21"], adminOnly: false, usePrefix: true, cooldown: 2,
};

const games = new Map(); // id → { bet, deck, player, dealer, at }
const TTL = 5 * 60 * 1000;
const SUITS = ["♠️", "♥️", "♦️", "♣️"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

function newDeck() {
  const d = [];
  for (const s of SUITS) for (const r of RANKS) d.push({ r, s });
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
function value(hand) {
  let v = 0, aces = 0;
  for (const c of hand) {
    if (c.r === "A") { aces++; v += 11; } else if ("JQK".includes(c.r)) v += 10; else v += +c.r;
  }
  while (v > 21 && aces) { v -= 10; aces--; }
  return v;
}
const show = (hand) => hand.map((c) => `${c.r}${c.s}`).join(" ");

function table(g, hideDealer) {
  return [
    `🧑 Toi : ${show(g.player)}  →  ${bold(value(g.player))}`,
    hideDealer ? `🎩 Croupier : ${g.dealer[0].r}${g.dealer[0].s} 🂠` : `🎩 Croupier : ${show(g.dealer)}  →  ${bold(value(g.dealer))}`,
    `💰 Mise : ${bold(eco.money(g.bet))}`,
  ];
}

async function finish(id, g, forced) {
  games.delete(id);
  const p = value(g.player);
  if (p <= 21) while (value(g.dealer) < 17) g.dealer.push(g.deck.pop());
  const d = value(g.dealer);
  let payout = 0, label;
  if (forced === "bj") { payout = Math.floor(g.bet * 2.5); label = "🃏 BLACKJACK ! (x2.5)"; }
  else if (p > 21) label = "💥 Tu dépasses 21…";
  else if (d > 21) { payout = g.bet * 2; label = "🎉 Le croupier dépasse 21 !"; }
  else if (p > d) { payout = g.bet * 2; label = "🏆 Tu gagnes !"; }
  else if (p === d) { payout = g.bet; label = "🤝 Égalité, mise rendue"; }
  else label = "💀 Le croupier gagne…";
  const net = eco.settle(id, g.bet, payout);
  await send(id, card("🃏", "BLACKJACK", [
    ...table(g, false),
    label,
    net > 0 ? `✅ Gain : ${bold("+" + eco.money(net))}` : net === 0 ? "↔️ Mise rendue" : `❌ Perdu : ${bold(eco.money(g.bet))}`,
    `👛 Portefeuille : ${bold(eco.money(eco.acc(id).wallet))}`,
  ]));
}

module.exports.run = async function ({ event, args }) {
  const id = event.sender.id;
  const sub = (args[0] || "").toLowerCase();
  let g = games.get(id);
  if (g && Date.now() - g.at > TTL) { games.delete(id); g = null; } // partie abandonnée : mise perdue

  const act = ["hit", "tirer", "t", "h"].includes(sub) ? "hit" : ["stand", "rester", "stay", "s", "r"].includes(sub) ? "stand" : ["double", "d"].includes(sub) ? "double" : null;
  const ctl = [`💡 ${P()}bj hit (tirer) · ${P()}bj stand (rester) · ${P()}bj double`];

  if (act) {
    if (!g) return send(id, usage("🃏", "BLACKJACK", [`📌 ${P()}blackjack <mise> pour commencer`], "Aucune partie en cours."));
    g.at = Date.now();
    if (act === "hit") {
      g.player.push(g.deck.pop());
      if (value(g.player) >= 21) return finish(id, g);
      return send(id, card("🃏", "BLACKJACK", table(g, true), ctl));
    }
    if (act === "double") {
      if (g.player.length !== 2) return send(id, usage("🃏", "BLACKJACK", ctl, "Doubler n'est possible qu'au premier tour."));
      if (!eco.take(id, g.bet)) return send(id, usage("🃏", "BLACKJACK", ctl, "Pas assez pour doubler."));
      g.bet *= 2;
      g.player.push(g.deck.pop());
      return finish(id, g);
    }
    return finish(id, g);
  }

  const help = [`📌 ${P()}blackjack <mise>   ex : ${P()}bj 200`, `🎯 Approche 21 sans dépasser · Blackjack = x2.5`, ...ctl];
  if (g) return send(id, card("🃏", "BLACKJACK — EN COURS", table(g, true), ctl));
  if (!args[0]) return send(id, usage("🃏", "BLACKJACK", help));
  const chk = eco.checkBet(id, args[0]);
  if (chk.error) return send(id, usage("🃏", "BLACKJACK", help, chk.error));

  eco.take(id, chk.bet);
  const deck = newDeck();
  g = { bet: chk.bet, deck, player: [deck.pop(), deck.pop()], dealer: [deck.pop(), deck.pop()], at: Date.now() };
  games.set(id, g);
  if (value(g.player) === 21) return finish(id, g, "bj");
  await send(id, card("🃏", "BLACKJACK", table(g, true), ctl));
};
