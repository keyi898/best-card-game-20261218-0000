// suits-and-deck.js — the four original suits of Ember & Tide, their colours,
// shapes and counter cycle, plus deck building and the seeded shuffle.
//
// Every suit is told apart by colour AND shape, never by text alone:
//   Ember = orange flame   Thorn = green leaf-spike
//   Gilt  = gold star      Tide  = blue wave-drop
// Counter cycle (each suit beats the next): Ember burns Thorn, Thorn cracks
// Gilt, Gilt dams Tide, Tide douses Ember.

export const SUITS = [
  { id: 'ember', name: 'Ember', color: '#ff7a2f', deep: '#8a2c08', soft: '#ffd9bd',
    blessing: 'Ember blessing: +2 damage', beats: 'thorn' },
  { id: 'thorn', name: 'Thorn', color: '#3ecf6e', deep: '#0d5c2a', soft: '#c9f5d6',
    blessing: 'Thorn blessing: Keeper weakened, next strike -3', beats: 'gilt' },
  { id: 'gilt', name: 'Gilt', color: '#ffc93c', deep: '#8a6108', soft: '#ffefc2',
    blessing: 'Gilt blessing: draw an extra card next round', beats: 'tide' },
  { id: 'tide', name: 'Tide', color: '#35b6ff', deep: '#0a4d7a', soft: '#c9ecff',
    blessing: 'Tide blessing: heal 4 life', beats: 'ember' },
];

export function suitById(id) {
  return SUITS.find((s) => s.id === id);
}

// Which suit counters the given one (the suit that beats it).
export function counterSuitOf(id) {
  return SUITS.find((s) => s.beats === id);
}

export function suitBeats(a, b) {
  return suitById(a).beats === b;
}

// Inline SVG shape for a suit, drawn fresh here — no image files, no fonts.
export function suitShapeSvg(id, size) {
  const paths = {
    ember: 'M50 4 C58 26 82 38 82 62 A32 32 0 1 1 18 62 C18 44 34 34 38 18 C44 28 48 30 50 38 C54 28 50 16 50 4 Z',
    thorn: 'M50 2 L64 38 L96 30 L70 56 L92 84 L58 72 L50 98 L42 72 L8 84 L30 56 L4 30 L36 38 Z',
    gilt: 'M50 2 L61 36 L97 36 L68 58 L79 94 L50 72 L21 94 L32 58 L3 36 L39 36 Z',
    tide: 'M50 2 C50 2 84 44 84 66 A34 32 0 1 1 16 66 C16 44 50 2 50 2 Z',
  };
  const s = suitById(id);
  return '<svg viewBox="0 0 100 100" width="' + size + '" height="' + size +
    '" aria-hidden="true"><path d="' + paths[id] + '" fill="' + s.color +
    '" stroke="' + s.deep + '" stroke-width="5" stroke-linejoin="round"/></svg>';
}

// Cost in energy: small cards are cheap, big cards eat the round's energy.
export function cardCost(value) {
  if (value <= 4) return 1;
  if (value <= 7) return 2;
  return 3;
}

let nextCardUid = 1;

export function makeCard(suitId, value) {
  return { uid: nextCardUid++, suit: suitId, value: value, cost: cardCost(value) };
}

// 64-card deck: every suit, values 2-9, two copies of each.
export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let value = 2; value <= 9; value++) {
      deck.push(makeCard(suit.id, value));
      deck.push(makeCard(suit.id, value));
    }
  }
  return deck;
}

// Small deterministic RNG so a ?seed= link (and the demo) replays identically.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffleDeck(deck, rng) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
  }
  return deck;
}

export function drawCards(state, who, count) {
  const hand = who === 'player' ? state.playerHand : state.keeperHand;
  for (let n = 0; n < count; n++) {
    if (state.deck.length === 0) {
      state.deck = shuffleDeck(buildDeck(), state.rng);
      state.reshuffles++;
    }
    hand.push(state.deck.pop());
  }
}
