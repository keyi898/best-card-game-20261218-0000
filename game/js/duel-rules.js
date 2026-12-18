// duel-rules.js — the pure rules of a clash: combo detection, the counter
// cycle, suit blessings, shield from unspent energy, and damage maths.
// No DOM in here, so the same file can be simulated headlessly in Node.
import { suitById, suitBeats } from './suits-and-deck.js';

export const PLAYER_MAX_LIFE = 50;
export const KEEPER_MAX_LIFE = 110;
export const HAND_SIZE = 5;
export const MAX_PLAY = 3;

// Energy grows as the duel heats up: 4, 5, 6, then 7 for the rest.
export function energyForRound(round) {
  return Math.min(3 + round, 6);
}

export function totalCost(cards) {
  return cards.reduce((sum, c) => sum + c.cost, 0);
}

// The suit you are "speaking" with: the majority suit of the play, or null
// on a tie (a rainbow play speaks with every voice at once).
export function majoritySuit(cards) {
  const counts = {};
  for (const c of cards) counts[c.suit] = (counts[c.suit] || 0) + 1;
  let best = null, bestCount = 0, tied = false;
  for (const id of Object.keys(counts)) {
    if (counts[id] > bestCount) { best = id; bestCount = counts[id]; tied = false; }
    else if (counts[id] === bestCount) { tied = true; }
  }
  return tied ? null : best;
}

// Combo bonuses stack: a pair can also be a flush, a run can also counter.
export function detectCombos(cards) {
  const combos = [];
  if (cards.length < 2) return combos;
  const values = cards.map((c) => c.value).sort((a, b) => a - b);
  const suits = new Set(cards.map((c) => c.suit));

  const valueCounts = {};
  for (const v of values) valueCounts[v] = (valueCounts[v] || 0) + 1;
  const biggestGroup = Math.max(...Object.values(valueCounts));
  if (biggestGroup === 3) combos.push({ name: 'Triad', bonus: 9 });
  else if (biggestGroup === 2) combos.push({ name: 'Pair', bonus: 4 });

  const distinct = [...new Set(values)];
  const isRun = distinct.length === cards.length &&
    distinct[distinct.length - 1] - distinct[0] === cards.length - 1;
  if (isRun && cards.length === 3) combos.push({ name: 'Run of Three', bonus: 6 });
  else if (isRun && cards.length === 2) combos.push({ name: 'Link', bonus: 2 });

  if (suits.size === 1) {
    combos.push({ name: suitById(cards[0].suit).name + ' Flush', bonus: cards.length === 3 ? 6 : 3 });
  } else if (cards.length === 3 && suits.size === 3) {
    combos.push({ name: 'Rainbow', bonus: 4 });
  }
  return combos;
}

// Work out everything a chosen play would do against the Keeper's telegraphed
// intent, before a single card moves. The table preview shows this verbatim,
// so what you read is exactly what happens.
export function previewClash(state, cards) {
  const intent = state.intent;
  const combos = detectCombos(cards);
  const comboBonus = combos.reduce((sum, c) => sum + c.bonus, 0);
  const base = cards.reduce((sum, c) => sum + c.value, 0);
  const lead = majoritySuit(cards);

  const counters = cards.some((c) => suitBeats(c.suit, intent.card.suit));
  const exposed = cards.length > 0 &&
    cards.every((c) => suitBeats(intent.card.suit, c.suit));

  let power = base + comboBonus;
  const notes = [];
  if (counters) { power += 3; notes.push('Counter! +3 power, his strike is halved'); }
  if (state.resistedSuit && lead === state.resistedSuit) {
    power -= 4;
    notes.push('He has learned your ' + suitById(lead).name + ': -4 power');
  }
  let blessing = null;
  if (lead === 'ember') { power += 2; blessing = suitById('ember').blessing; }
  else if (lead) { blessing = suitById(lead).blessing; }

  const guard = intent.stance === 'guarding' ? 4 : 0;
  const damageToKeeper = Math.max(0, power - guard);
  if (guard) notes.push('His guard soaks 4');

  const unspent = state.energy - totalCost(cards);
  const shield = Math.max(0, unspent);
  let strike = intentStrike(state);
  if (counters) strike = Math.floor(strike / 2);
  if (exposed) { strike += 3; notes.push('Exposed: every card loses to his suit, strike +3'); }
  const damageToPlayer = Math.max(0, strike - shield);

  return {
    cards, combos, comboBonus, base, lead, counters, exposed, power,
    damageToKeeper, shield, strike, damageToPlayer, blessing, notes,
    cost: totalCost(cards),
  };
}

// The Keeper's incoming strike, with every modifier the player can read:
// stance, a charged-up blow, thorn-weakening, and low-life enrage.
export function intentStrike(state) {
  const intent = state.intent;
  let strike = intent.card.value;
  if (intent.stance === 'striking') strike += 2;
  if (intent.stance === 'guarding') strike -= 2;
  if (intent.stance === 'charging') strike = Math.ceil(strike / 2);
  if (intent.stance === 'draining') strike -= 1;
  strike += state.keeperCharge || 0;
  strike += 1 + Math.floor((state.round - 1) / 2); // the court deepens
  if (state.keeperWeakened) strike -= 3;
  if (state.keeperLife <= 20) strike += 3; // enrage
  return Math.max(1, strike);
}

// Apply a previewed clash to the state. Returns an event log the renderer
// animates and narrates, so rules and presentation never disagree.
export function resolveClash(state, preview) {
  const events = [];
  const intent = state.intent;

  state.keeperLife -= preview.damageToKeeper;
  events.push({ kind: 'hit-keeper', amount: preview.damageToKeeper });
  state.score += preview.damageToKeeper * 10 + preview.comboBonus * 15 +
    (preview.counters ? 50 : 0);
  state.bestCombo = Math.max(state.bestCombo, preview.comboBonus);

  if (preview.lead === 'tide' && state.playerLife > 0) {
    const healed = Math.min(4, PLAYER_MAX_LIFE - state.playerLife);
    state.playerLife += healed;
    if (healed > 0) events.push({ kind: 'heal-player', amount: healed });
  }
  if (preview.lead === 'thorn') {
    state.keeperWeakenedNext = true;
    events.push({ kind: 'weaken-keeper', amount: 3 });
  }
  if (preview.lead === 'gilt') {
    state.bonusDrawNext = true;
    state.score += 30;
    events.push({ kind: 'gilt-draw', amount: 1 });
  }

  if (state.keeperLife <= 0) {
    state.keeperLife = 0;
    state.phase = 'won';
    state.score += state.playerLife * 20 + Math.max(0, 600 - state.round * 60);
    return events;
  }

  // The Keeper answers with the card he showed you.
  state.playerLife -= preview.damageToPlayer;
  events.push({ kind: 'hit-player', amount: preview.damageToPlayer, shielded: preview.shield });
  if (intent.stance === 'draining') {
    const drained = Math.min(5, Math.ceil(preview.strike / 2));
    state.keeperLife = Math.min(KEEPER_MAX_LIFE, state.keeperLife + drained);
    events.push({ kind: 'drain', amount: drained });
  }
  if (intent.stance === 'charging') {
    state.keeperCharge = 5;
    events.push({ kind: 'charge', amount: 5 });
  } else {
    state.keeperCharge = 0;
  }

  if (state.playerLife <= 0) {
    state.playerLife = 0;
    state.phase = 'lost';
    return events;
  }

  // He learns: lean on one suit twice running and he resists it next round.
  if (preview.lead && preview.lead === state.lastLeadSuit) {
    state.resistedSuit = preview.lead;
    events.push({ kind: 'learns', suit: preview.lead });
  } else {
    state.resistedSuit = null;
  }
  state.lastLeadSuit = preview.lead;
  return events;
}
