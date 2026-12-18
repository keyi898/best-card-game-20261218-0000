// render-table.js — everything the player sees on the table: both open
// hands, the telegraphed intent, life bars, energy pips and the live clash
// preview. Cards carry a huge value, a big suit shape and a cost medallion,
// so the table stays legible shrunk to a thumbnail.
import { suitById, suitShapeSvg, suitBeats } from './suits-and-deck.js';
import { STANCES, intentHint } from './keeper-ai.js';
import { PLAYER_MAX_LIFE, KEEPER_MAX_LIFE, intentStrike } from './duel-rules.js';

export function cardHtml(card, opts) {
  const o = opts || {};
  const suit = suitById(card.suit);
  const classes = ['card', 'suit-' + card.suit];
  if (o.selected) classes.push('selected');
  if (o.focused) classes.push('focused');
  if (o.intent) classes.push('intent-card');
  if (o.dimmed) classes.push('dimmed');
  if (o.dealt) classes.push('dealt');
  const pips = '◆'.repeat(card.cost);
  return '<div class="' + classes.join(' ') + '" data-uid="' + card.uid + '"' +
    (o.index !== undefined ? ' data-index="' + o.index + '"' : '') +
    ' style="--suit:' + suit.color + ';--suit-deep:' + suit.deep +
    ';--suit-soft:' + suit.soft + (o.dealt ? ';animation-delay:' + (o.index * 90) + 'ms' : '') + '">' +
    '<div class="card-top"><span class="card-value">' + card.value + '</span>' +
    '<span class="card-cost" title="costs ' + card.cost + ' energy">' + pips + '</span></div>' +
    '<div class="card-shape">' + suitShapeSvg(card.suit, o.small ? 44 : 62) + '</div>' +
    '<div class="card-name">' + suit.name.toUpperCase() + ' ' + card.value + '</div>' +
    (o.counterTag ? '<div class="counter-tag">COUNTERS</div>' : '') +
    (o.intent ? '<div class="intent-tag">INTENT</div>' : '') +
    (o.keyHint ? '<div class="key-hint">' + o.keyHint + '</div>' : '') +
    '</div>';
}

export function renderKeeperHand(state) {
  const el = document.getElementById('keeper-hand');
  el.innerHTML = state.keeperHand.map((card) =>
    cardHtml(card, { small: true, intent: state.intent && card.uid === state.intent.card.uid })
  ).join('');
}

export function renderPlayerHand(state, ui) {
  const el = document.getElementById('player-hand');
  el.innerHTML = state.playerHand.map((card, i) => cardHtml(card, {
    index: i,
    selected: ui.selected.has(card.uid),
    focused: ui.focusIndex === i && state.phase === 'choosing',
    counterTag: state.intent && suitBeats(card.suit, state.intent.card.suit),
    keyHint: String(i + 1),
    dealt: ui.justDealt,
  })).join('');
}

function lifeBarHtml(life, max, className) {
  const pct = Math.max(0, Math.min(100, (life / max) * 100));
  const low = pct <= 30 ? ' low' : '';
  return '<div class="life-track"><div class="life-fill ' + className + low +
    '" style="width:' + pct + '%"></div>' +
    '<span class="life-number">' + life + ' / ' + max + ' LIFE</span></div>';
}

export function renderBars(state) {
  document.getElementById('keeper-life').innerHTML =
    lifeBarHtml(state.keeperLife, KEEPER_MAX_LIFE, 'keeper-fill');
  document.getElementById('player-life').innerHTML =
    lifeBarHtml(state.playerLife, PLAYER_MAX_LIFE, 'player-fill');
  document.getElementById('round-label').textContent = 'ROUND ' + state.round;
  document.getElementById('score-label').textContent = 'SCORE ' + state.score;
  const enraged = state.keeperLife <= 20 && state.phase !== 'won';
  document.getElementById('keeper-name').innerHTML =
    'THE HOLLOW KEEPER' + (enraged ? ' <span class="enraged-tag">ENRAGED +3</span>' : '') +
    (state.resistedSuit ? ' <span class="resist-tag">RESISTS ' +
      suitById(state.resistedSuit).name.toUpperCase() + '</span>' : '');
}

export function renderEnergy(state, spent) {
  let pips = '';
  for (let i = 0; i < state.energy; i++) {
    pips += '<span class="energy-pip' + (i < spent ? ' spent' : ' lit') + '"></span>';
  }
  const shield = state.energy - spent;
  document.getElementById('energy-row').innerHTML =
    '<span class="energy-label">ENERGY</span>' + pips +
    '<span class="shield-label">unspent = 🛡 ' + Math.max(0, shield) + ' shield</span>';
}

export function renderIntent(state) {
  const intent = state.intent;
  const suit = suitById(intent.card.suit);
  const strike = intentStrike(state);
  const mods = [];
  if (state.keeperCharge) mods.push('charged +5');
  if (state.keeperWeakened) mods.push('weakened -3');
  if (state.keeperLife <= 20) mods.push('enraged +3');
  document.getElementById('intent-banner').innerHTML =
    '<span class="intent-suit" style="--suit:' + suit.color + '">' +
    suitShapeSvg(intent.card.suit, 30) + '</span>' +
    '<span class="intent-text">INTENT: <b>' + STANCES[intent.stance].name + '</b> ' +
    suit.name + ' ' + intent.card.value + ' — strikes for <b class="strike-num">' +
    strike + '</b>' + (mods.length ? ' (' + mods.join(', ') + ')' : '') +
    '<br><span class="intent-hint">' + intentHint(state) + '</span></span>';
}

export function renderPreview(state, preview) {
  const el = document.getElementById('clash-preview');
  if (!preview || preview.cards.length === 0) {
    el.innerHTML = '<div class="preview-empty">Pick 1–3 cards. Pairs, runs, ' +
      'flushes and rainbows stack — and a counter halves his strike.</div>';
    return;
  }
  const comboText = preview.combos.length
    ? preview.combos.map((c) => c.name + ' +' + c.bonus).join(' · ')
    : 'no combo';
  el.innerHTML =
    '<div class="preview-power">POWER <b>' + preview.power + '</b>' +
    ' <span class="preview-combos">' + comboText + '</span></div>' +
    '<div class="preview-line">⚔ You deal <b class="deal-num">' + preview.damageToKeeper +
    '</b> &nbsp;·&nbsp; 🛡 shield ' + preview.shield +
    ' &nbsp;·&nbsp; he strikes back for <b class="take-num">' + preview.damageToPlayer + '</b></div>' +
    (preview.blessing ? '<div class="preview-blessing">✦ ' + preview.blessing + '</div>' : '') +
    preview.notes.map((n) => '<div class="preview-note">' + n + '</div>').join('');
}

export function renderKeeperLine(text) {
  document.getElementById('keeper-line').textContent = text;
}

export function renderLog(lines) {
  document.getElementById('duel-log').innerHTML =
    lines.slice(-3).map((l) => '<div>' + l + '</div>').join('');
}
