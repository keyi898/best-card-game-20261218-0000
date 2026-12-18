// effects.js — the flourish layer: floating damage numbers, clash sparks,
// screen shake, healing motes and the win-screen ember confetti.
// Pure DOM/CSS particles, spawned by game-flow at the moment rules resolve.

export function floatingNumber(anchorEl, text, className) {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-num ' + (className || '');
  el.textContent = text;
  el.style.left = (rect.left + rect.width / 2 + (Math.random() * 60 - 30)) + 'px';
  el.style.top = (rect.top + rect.height / 3) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

export function burstSparks(anchorEl, color, count) {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  for (let i = 0; i < (count || 26); i++) {
    const spark = document.createElement('div');
    spark.className = 'spark';
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 150;
    spark.style.left = cx + 'px';
    spark.style.top = cy + 'px';
    spark.style.background = color;
    spark.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    spark.style.setProperty('--dy', Math.sin(angle) * dist - 40 + 'px');
    document.body.appendChild(spark);
    setTimeout(() => spark.remove(), 900);
  }
}

export function shakeTable(big) {
  const table = document.getElementById('table');
  if (!table) return;
  table.classList.remove('shake', 'shake-big');
  void table.offsetWidth; // restart the animation
  table.classList.add(big ? 'shake-big' : 'shake');
}

export function flashVignette(color) {
  const el = document.getElementById('vignette-flash');
  if (!el) return;
  el.style.background = 'radial-gradient(ellipse at center, transparent 45%, ' + color + ' 100%)';
  el.classList.remove('flash-on');
  void el.offsetWidth;
  el.classList.add('flash-on');
}

// Embers and gilt stars rain down the win screen — the flourish the
// Hollow Court earns when it finally lets you go.
export function emberConfetti(container) {
  const colors = ['#ff7a2f', '#ffc93c', '#35b6ff', '#3ecf6e', '#fff3d6'];
  for (let i = 0; i < 130; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    const size = 6 + Math.random() * 9;
    piece.style.left = Math.random() * 100 + '%';
    piece.style.width = size + 'px';
    piece.style.height = size * (0.5 + Math.random()) + 'px';
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = (Math.random() * 1.6) + 's';
    piece.style.animationDuration = (2.4 + Math.random() * 2.2) + 's';
    piece.style.setProperty('--sway', (Math.random() * 140 - 70) + 'px');
    piece.style.borderRadius = Math.random() < 0.4 ? '50%' : '2px';
    if (document.body.classList.contains('still')) {
      // Demo/still renders freeze the flourish mid-fall instead of hiding it.
      piece.style.top = (Math.random() * 92) + '%';
      piece.style.opacity = '0.95';
      piece.style.transform = 'rotate(' + Math.floor(Math.random() * 360) + 'deg)';
    }
    container.appendChild(piece);
  }
}

// A slow ring of drifting motes behind the title, so the court feels alive
// before a single card is dealt.
export function titleMotes(container) {
  for (let i = 0; i < 42; i++) {
    const mote = document.createElement('div');
    mote.className = 'mote';
    const size = 3 + Math.random() * 6;
    mote.style.left = Math.random() * 100 + '%';
    mote.style.top = Math.random() * 100 + '%';
    mote.style.width = size + 'px';
    mote.style.height = size + 'px';
    mote.style.animationDelay = (Math.random() * 8) + 's';
    mote.style.animationDuration = (7 + Math.random() * 9) + 's';
    container.appendChild(mote);
  }
}
