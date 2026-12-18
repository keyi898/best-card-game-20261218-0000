// game-flow.js — the duel's heartbeat: state, rounds, input (mouse and
// keyboard), the clash animation sequence, title/win/loss screens, and a
// demo autopilot that plays real rounds through the same rules (used by the
// title screen's "watch a demo" link and for taking screenshots).
import {
  buildDeck, shuffleDeck, drawCards, makeRng, suitById,
} from './suits-and-deck.js';
import {
  PLAYER_MAX_LIFE, KEEPER_MAX_LIFE, HAND_SIZE, MAX_PLAY,
  energyForRound, previewClash, resolveClash, totalCost,
} from './duel-rules.js';
import { chooseKeeperIntent, keeperLine } from './keeper-ai.js';
import {
  renderKeeperHand, renderPlayerHand, renderBars, renderEnergy,
  renderIntent, renderPreview, renderKeeperLine, renderLog,
} from './render-table.js';
import {
  floatingNumber, burstSparks, shakeTable, flashVignette,
  emberConfetti, titleMotes,
} from './effects.js';
import {
  initSoundOnGesture, toggleMute, playCardSnap, playSelect, playDeselect,
  playError, playClash, playHurt, playHeal, playWinFanfare, playLossDirge,
} from './sound.js';

const ui = { selected: new Set(), focusIndex: 0, justDealt: false };
let state = null;
let logLines = [];

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

export function newDuelState(seed) {
  const rng = makeRng(seed);
  return {
    rng, deck: shuffleDeck(buildDeck(), rng), reshuffles: 0,
    playerHand: [], keeperHand: [], intent: null,
    playerLife: PLAYER_MAX_LIFE, keeperLife: KEEPER_MAX_LIFE,
    round: 0, energy: 0, phase: 'title', score: 0, bestCombo: 0,
    keeperCharge: 0, keeperWeakened: false, keeperWeakenedNext: false,
    bonusDrawNext: false, resistedSuit: null, lastLeadSuit: null,
    lastPlayerShield: 0, discardedThisRound: false, countersLanded: 0,
  };
}

function log(line) { logLines.push(line); renderLog(logLines); }

function selectedCards() {
  return state.playerHand.filter((c) => ui.selected.has(c.uid));
}

function currentPreview() {
  const cards = selectedCards();
  return cards.length ? previewClash(state, cards) : null;
}

function renderAll() {
  renderKeeperHand(state);
  renderPlayerHand(state, ui);
  renderBars(state);
  renderEnergy(state, totalCost(selectedCards()));
  if (state.intent) renderIntent(state);
  renderPreview(state, currentPreview());
  const clashBtn = document.getElementById('clash-button');
  clashBtn.disabled = state.phase !== 'choosing' || ui.selected.size === 0;
  document.getElementById('discard-button').disabled =
    state.phase !== 'choosing' || ui.selected.size === 0 || state.discardedThisRound;
}

function beginRound() {
  state.round++;
  state.energy = energyForRound(state.round);
  state.discardedThisRound = false;
  state.keeperWeakened = state.keeperWeakenedNext;
  state.keeperWeakenedNext = false;
  const targetHand = HAND_SIZE + (state.bonusDrawNext ? 1 : 0);
  state.bonusDrawNext = false;
  drawCards(state, 'player', Math.max(0, targetHand - state.playerHand.length));
  drawCards(state, 'keeper', Math.max(0, HAND_SIZE - state.keeperHand.length));
  chooseKeeperIntent(state);
  ui.selected.clear();
  ui.focusIndex = 0;
  ui.justDealt = true;
  state.phase = 'choosing';
  renderAll();
  state.playerHand.forEach((_, i) => setTimeout(() => playCardSnap(i), i * 90));
  setTimeout(() => { ui.justDealt = false; }, 900);
  const moment = state.keeperLife <= 20 ? 'enraged' : state.intent.stance;
  renderKeeperLine(keeperLine(state, moment));
}

function startDuel(seed) {
  state = newDuelState(seed);
  logLines = [];
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.add('hidden');
  log('The Hollow Keeper lays his hand face-up. "Read me, then."');
  beginRound();
}

function toggleCard(index) {
  if (!state || state.phase !== 'choosing') return;
  const card = state.playerHand[index];
  if (!card) return;
  ui.focusIndex = index;
  if (ui.selected.has(card.uid)) {
    ui.selected.delete(card.uid);
    playDeselect();
  } else {
    if (ui.selected.size >= MAX_PLAY) { playError(); return; }
    const wouldCost = totalCost(selectedCards()) + card.cost;
    if (wouldCost > state.energy) {
      playError();
      log('Not enough energy for that — unspent energy becomes shield.');
      return;
    }
    ui.selected.add(card.uid);
    playSelect();
  }
  renderAll();
}

function discardSelected() {
  if (!state || state.phase !== 'choosing' || state.discardedThisRound) return;
  const cards = selectedCards();
  if (!cards.length) return;
  state.playerHand = state.playerHand.filter((c) => !ui.selected.has(c.uid));
  drawCards(state, 'player', cards.length);
  ui.selected.clear();
  state.discardedThisRound = true;
  ui.justDealt = true;
  playCardSnap(2);
  log('You burn ' + cards.length + ' card(s) and draw fresh — once a round.');
  renderAll();
  setTimeout(() => { ui.justDealt = false; }, 900);
}

async function clash() {
  if (!state || state.phase !== 'choosing' || ui.selected.size === 0) return;
  const preview = currentPreview();
  const played = selectedCards();
  state.phase = 'animating';
  state.lastPlayerShield = preview.shield;
  if (preview.counters) state.countersLanded++;
  renderAll();

  // Cards leap to the centre of the court and snap together.
  document.querySelectorAll('#player-hand .card.selected')
    .forEach((el) => el.classList.add('played-fly'));
  const intentEl = document.querySelector('#keeper-hand .intent-card');
  if (intentEl) intentEl.classList.add('intent-fly');
  playCardSnap(4);
  await sleep(520);

  const events = resolveClash(state, preview);
  playClash(preview.counters);
  shakeTable(preview.damageToKeeper >= 16);
  burstSparks(document.getElementById('arena'),
    preview.lead ? suitById(preview.lead).color : '#ffffff',
    preview.counters ? 44 : 26);
  if (preview.counters) flashVignette('rgba(255,201,60,0.35)');
  floatingNumber(document.getElementById('keeper-life'),
    '-' + preview.damageToKeeper, 'hurt-keeper');
  log('Round ' + state.round + ': power ' + preview.power + ' — you deal ' +
    preview.damageToKeeper + (preview.counters ? ' (COUNTER!)' : '') + '.');

  // Played cards and his intent card leave the table.
  state.playerHand = state.playerHand.filter((c) => !ui.selected.has(c.uid));
  state.keeperHand = state.keeperHand.filter((c) => c.uid !== state.intent.card.uid);
  ui.selected.clear();
  renderAll();
  await sleep(650);

  for (const ev of events) {
    if (ev.kind === 'hit-player' && ev.amount > 0) {
      floatingNumber(document.getElementById('player-life'), '-' + ev.amount, 'hurt-player');
      flashVignette('rgba(255,60,60,0.4)');
      playHurt();
      log('He strikes back for ' + ev.amount +
        (ev.shielded ? ' (your shield soaked ' + ev.shielded + ')' : '') + '.');
    }
    if (ev.kind === 'hit-player' && ev.amount === 0) {
      floatingNumber(document.getElementById('player-life'), 'BLOCKED', 'blocked');
      log('His strike breaks on your shield. Nothing gets through.');
    }
    if (ev.kind === 'heal-player') {
      floatingNumber(document.getElementById('player-life'), '+' + ev.amount + ' LIFE', 'heal');
      playHeal();
    }
    if (ev.kind === 'drain') log('He drains ' + ev.amount + ' life back.');
    if (ev.kind === 'charge') log('He is CHARGING — next strike +5. Counter it or shield up!');
    if (ev.kind === 'learns') {
      log('He has learned your ' + suitById(ev.suit).name + ' — it will hit softer next round.');
      renderKeeperLine(keeperLine(state, 'countered'));
    }
  }
  renderAll();
  await sleep(700);

  if (state.phase === 'won' || state.phase === 'lost') { showEndScreen(); return; }
  beginRound();
}

function showEndScreen() {
  const won = state.phase === 'won';
  const screen = document.getElementById('end-screen');
  screen.classList.remove('hidden');
  screen.classList.toggle('won', won);
  screen.classList.toggle('lost', !won);
  document.getElementById('end-title').textContent =
    won ? 'THE COURT IS YOURS' : 'THE KEEPER KEEPS YOU';
  document.getElementById('end-subtitle').textContent = won
    ? 'The Hollow Keeper bows, and lays down his open hand for the last time.'
    : 'Your embers cool on the stone. He shuffles, patient as winter.';
  document.getElementById('end-stats').innerHTML =
    '<div><b>' + state.score + '</b><span>final score</span></div>' +
    '<div><b>' + state.round + '</b><span>rounds</span></div>' +
    '<div><b>' + state.countersLanded + '</b><span>counters landed</span></div>' +
    '<div><b>+' + state.bestCombo + '</b><span>best combo bonus</span></div>' +
    '<div><b>' + state.playerLife + '</b><span>your life left</span></div>';
  const confettiBox = document.getElementById('confetti-box');
  confettiBox.innerHTML = '';
  if (won) { emberConfetti(confettiBox); playWinFanfare(); }
  else playLossDirge();
  renderAll();
}

// ---- Demo autopilot: plays real rounds through the real rules. ----
export function chooseBestPlay(s, strong) {
  const hand = s.playerHand;
  let best = null, bestScore = strong ? -Infinity : Infinity;
  const subsets = [];
  for (let i = 0; i < hand.length; i++) subsets.push([hand[i]]);
  for (let i = 0; i < hand.length; i++)
    for (let j = i + 1; j < hand.length; j++) subsets.push([hand[i], hand[j]]);
  for (let i = 0; i < hand.length; i++)
    for (let j = i + 1; j < hand.length; j++)
      for (let k = j + 1; k < hand.length; k++) subsets.push([hand[i], hand[j], hand[k]]);
  for (const cards of subsets) {
    if (totalCost(cards) > s.energy) continue;
    const p = previewClash(s, cards);
    const value = p.damageToKeeper * 2 - p.damageToPlayer * 1.6 +
      p.comboBonus + (p.counters ? 6 : 0) + (p.lead === 'tide' ? 2 : 0);
    if (strong ? value > bestScore : value < bestScore) {
      bestScore = value; best = cards;
    }
  }
  return best || [hand[0]];
}

function playDemoRound(strong) {
  const cards = chooseBestPlay(state, strong);
  const preview = previewClash(state, cards);
  state.lastPlayerShield = preview.shield;
  if (preview.counters) state.countersLanded++;
  log('Round ' + state.round + ': power ' + preview.power + ' — you deal ' +
    preview.damageToKeeper + (preview.counters ? ' (COUNTER!)' : '') +
    ', he strikes back for ' + preview.damageToPlayer + '.');
  const intentUid = state.intent.card.uid;
  resolveClash(state, preview);
  state.playerHand = state.playerHand.filter((c) => !cards.includes(c));
  state.keeperHand = state.keeperHand.filter((c) => c.uid !== intentUid);
}

function runDemo(mode, seed) {
  document.body.classList.add('still');
  startDuel(seed);
  if (mode === 'table') {
    for (let r = 0; r < 3 && state.phase === 'choosing'; r++) {
      playDemoRound(true);
      if (state.phase === 'choosing') beginRound();
    }
    // Leave a tempting combo selected so the preview panel is alive.
    const cards = chooseBestPlay(state, true);
    ui.selected = new Set(cards.map((c) => c.uid));
    renderKeeperLine(keeperLine(state, state.intent.stance));
    renderAll();
    return;
  }
  const strong = mode === 'win';
  let guard = 0;
  while (state.phase === 'choosing' && guard++ < 40) {
    playDemoRound(strong);
    if (state.phase === 'choosing') beginRound();
  }
  renderAll();
  showEndScreen();
}

// ---- Input wiring ----
function onKeyDown(event) {
  initSoundOnGesture();
  const key = event.key;
  if (key === 'm' || key === 'M') {
    document.getElementById('mute-button').textContent = toggleMute() ? '🔇' : '🔊';
    return;
  }
  if (!state || state.phase === 'title') {
    if (key === 'Enter' || key === ' ') { event.preventDefault(); startDuel(Date.now() % 100000); }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (key === 'Enter' || key === ' ') { event.preventDefault(); startDuel(Date.now() % 100000); }
    return;
  }
  if (key >= '1' && key <= '6') toggleCard(Number(key) - 1);
  else if (key === 'ArrowLeft') { ui.focusIndex = Math.max(0, ui.focusIndex - 1); renderAll(); }
  else if (key === 'ArrowRight') {
    ui.focusIndex = Math.min(state.playerHand.length - 1, ui.focusIndex + 1); renderAll();
  } else if (key === ' ') { event.preventDefault(); toggleCard(ui.focusIndex); }
  else if (key === 'Enter') clash();
  else if (key === 'd' || key === 'D') discardSelected();
}

export function bootGame() {
  titleMotes(document.getElementById('title-motes'));
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed')) || 1972;
  state = newDuelState(seed);
  // A dressed table behind the title, so the court is never empty.
  drawCards(state, 'player', HAND_SIZE);
  drawCards(state, 'keeper', HAND_SIZE);
  state.round = 1;
  state.energy = energyForRound(1);
  chooseKeeperIntent(state);
  renderAll();
  renderKeeperLine('"Another ember comes to be read."');
  log('Pick 1–3 cards, then CLASH. Counter his suit to halve his strike.');

  document.getElementById('start-button').addEventListener('click', () => {
    initSoundOnGesture(); startDuel(Date.now() % 100000);
  });
  document.getElementById('demo-button').addEventListener('click', () => {
    initSoundOnGesture(); runDemo('table', seed);
  });
  document.getElementById('again-button').addEventListener('click', () => {
    initSoundOnGesture(); startDuel(Date.now() % 100000);
  });
  document.getElementById('clash-button').addEventListener('click', () => {
    initSoundOnGesture(); clash();
  });
  document.getElementById('discard-button').addEventListener('click', discardSelected);
  document.getElementById('mute-button').addEventListener('click', (e) => {
    initSoundOnGesture();
    e.target.textContent = toggleMute() ? '🔇' : '🔊';
  });
  document.getElementById('player-hand').addEventListener('click', (e) => {
    initSoundOnGesture();
    const cardEl = e.target.closest('.card');
    if (cardEl) toggleCard(Number(cardEl.dataset.index));
  });
  document.addEventListener('keydown', onKeyDown);

  const demo = params.get('demo');
  if (demo === 'table' || demo === 'win' || demo === 'loss') runDemo(demo, seed);
}
