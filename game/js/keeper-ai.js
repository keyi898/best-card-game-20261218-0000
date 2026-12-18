// keeper-ai.js — the Hollow Keeper, an opponent you can read and counter.
// He plays open-handed: his whole hand is face-up, and before every clash he
// raises one card as his INTENT with a stance you can plan around:
//   Striking  — a heavy blow (+2 strike)
//   Guarding  — soaks 4 of your damage, strikes softer
//   Charging  — a soft tap now, +5 strike next round (telegraphed!)
//   Draining  — strikes and heals himself
// He adapts: hurt, he guards and drains; facing a wall of shield, he charges;
// leaning on one suit teaches him to resist it (handled in duel-rules.js).
import { suitById, counterSuitOf } from './suits-and-deck.js';

export const STANCES = {
  striking: { name: 'STRIKING', blurb: 'a heavy blow, +2 strike' },
  guarding: { name: 'GUARDING', blurb: 'soaks 4 damage, strikes softer' },
  charging: { name: 'CHARGING', blurb: 'soft now, +5 strike next round' },
  draining: { name: 'DRAINING', blurb: 'strikes and heals himself' },
};

const KEEPER_LINES = {
  striking: ['"Come then. Break against this."', '"I have waited a century for a hand like this."'],
  guarding: ['"Strike, little ember. I am stone."', '"You will tire before I do."'],
  charging: ['"Patience... the deep water rises."', '"Feel that? The court is holding its breath."'],
  draining: ['"Your warmth will keep me a while longer."', '"Nothing here is wasted. Least of all you."'],
  enraged: ['"ENOUGH. The court burns with me!"', '"You dare? YOU DARE?"'],
  hurt: ['"Ah — so the little ember bites."', '"A crack. How... novel."'],
  countered: ['"Read like an open book. Hmph."', '"You knew. You always know."'],
};

export function keeperLine(state, moment) {
  const pool = KEEPER_LINES[moment] || KEEPER_LINES.striking;
  return pool[Math.floor(state.rng() * pool.length)];
}

// Choose the intent card + stance for the coming clash. The choice is
// deliberately legible: it follows the state of the duel, with a little
// seeded variety so no two duels read exactly alike.
export function chooseKeeperIntent(state) {
  const hand = state.keeperHand;
  const byValue = [...hand].sort((a, b) => b.value - a.value);
  const strongest = byValue[0];
  const weakest = byValue[byValue.length - 1];
  const middle = byValue[Math.floor(byValue.length / 2)];
  const roll = state.rng();
  const enraged = state.keeperLife <= 20;

  let card = middle;
  let stance = 'striking';

  if (enraged) {
    stance = 'striking'; card = strongest;
  } else if (state.keeperLife <= 34 && roll < 0.55) {
    stance = roll < 0.3 ? 'draining' : 'guarding';
    card = stance === 'draining' ? strongest : middle;
  } else if (state.round >= 2 && state.lastPlayerShield >= 3 && roll < 0.6) {
    // You keep hiding behind unspent energy — he charges through it.
    stance = 'charging'; card = weakest;
  } else if (state.playerLife <= 16 && roll < 0.7) {
    stance = 'striking'; card = strongest; // smells the finish
  } else if (roll < 0.18) {
    stance = 'charging'; card = weakest;
  } else if (roll < 0.36) {
    stance = 'guarding'; card = middle;
  } else if (roll < 0.48 && state.keeperLife < 75) {
    stance = 'draining'; card = strongest;
  } else {
    stance = 'striking'; card = roll < 0.75 ? strongest : middle;
  }

  // Never waste a charge: if last round charged, this round must land it.
  if (state.keeperCharge > 0 && stance === 'charging') {
    stance = 'striking'; card = strongest;
  }

  state.intent = { card, stance };
  return state.intent;
}

// One plain sentence telling the player exactly how to answer the intent.
export function intentHint(state) {
  const intent = state.intent;
  const counter = counterSuitOf(intent.card.suit);
  const suit = suitById(intent.card.suit);
  return 'His ' + suit.name + ' ' + intent.card.value + ' is ' +
    STANCES[intent.stance].name.toLowerCase() + ' — answer with ' +
    counter.name + ' to counter it.';
}
