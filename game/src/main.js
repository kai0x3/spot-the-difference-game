// Twin Lanterns — a spot-the-difference game of hand-drawn twin pictures.
// Two near-identical paintings sit side by side; click (or steer the lantern
// reticle with the keyboard) every place where the twin quietly changed.
// Four scenes, hints, streaks, stars, and a counter of how many remain.

import { SCENES, PANEL_W, PANEL_H } from './art.js';
import { Sound } from './audio.js';

const W = 1280, H = 760;
const PANEL_Y = 104;
const LEFT_X = 24, RIGHT_X = W - 24 - PANEL_W;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'title',           // title | play | complete | campaign
  level: 0,
  found: new Set(),
  hintsLeft: 3,
  mistakes: 0,
  streak: 0,
  bestStreak: 0,
  score: 0,
  levelScore: 0,
  startedAt: 0,
  elapsed: 0,
  finishedIn: 0,
  hintAt: -1,                // diff index being hinted
  hintUntil: 0,
  marks: [],                 // {x,y,panel,t,ok} click feedback
  reticle: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, shown: false },
  results: [],               // per-level {time, score, stars}
  hover: null,
  message: '',
  messageUntil: 0,
};

function scene() { return SCENES[state.level]; }
function remaining() { return scene().diffs.length - state.found.size; }

function announce(text) { if (statusEl) statusEl.textContent = text; }
function say(text, ms) { state.message = text; state.messageUntil = performance.now() + (ms || 2600); }

function startLevel(i) {
  state.level = i;
  state.screen = 'play';
  state.found = new Set();
  state.hintsLeft = 3;
  state.mistakes = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.levelScore = 0;
  state.elapsed = 0;
  state.startedAt = performance.now();
  state.hintAt = -1;
  state.marks = [];
  state.reticle = { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, shown: false };
  say(scene().name + ' — find ' + scene().diffs.length + ' differences.', 3000);
  announce(scene().name + '. Find ' + scene().diffs.length + ' differences between the two pictures.');
}

function starsFor() {
  const t = state.finishedIn;
  const par = scene().diffs.length * 22;
  if (t <= par && state.mistakes <= 2 && state.hintsLeft >= 2) return 3;
  if (t <= par * 2.2 && state.mistakes <= 6) return 2;
  return 1;
}

function finishLevel() {
  state.finishedIn = state.elapsed;
  const timeBonus = Math.max(0, 900 - Math.floor(state.elapsed) * 3);
  state.levelScore += 500 + timeBonus + state.hintsLeft * 60;
  state.score += state.levelScore;
  state.results[state.level] = { time: state.finishedIn, score: state.levelScore, stars: starsFor() };
  state.screen = state.level === SCENES.length - 1 ? 'campaign' : 'complete';
  Sound.complete();
  announce('Scene complete. ' + state.results[state.level].stars + ' stars, score ' + state.levelScore + '.');
}

// A guess in panel space. Returns true when it lands on an unfound difference.
function guess(panel, x, y) {
  if (state.screen !== 'play') return false;
  const diffs = scene().diffs;
  let best = -1, bestD = Infinity;
  diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = Math.hypot(d.x - x, d.y - y);
    if (dist <= d.r && dist < bestD) { best = i; bestD = dist; }
  });
  const now = performance.now();
  if (best >= 0) {
    state.found.add(best);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gained = 120 + Math.min(state.streak - 1, 6) * 25;
    state.levelScore += gained;
    state.marks.push({ x: diffs[best].x, y: diffs[best].y, panel, t: now, ok: true, label: '+' + gained });
    if (state.hintAt === best) state.hintAt = -1;
    Sound.found(state.streak);
    say('Found: ' + diffs[best].label + '. ' + remaining() + ' to go.');
    announce('Found ' + diffs[best].label + '. ' + remaining() + ' differences remain.');
    if (remaining() === 0) setTimeout(finishLevel, 650);
    return true;
  }
  // Clicking an already-found ring is forgiven; anywhere else is a mistake.
  const onFound = diffs.some((d, i) => state.found.has(i) && Math.hypot(d.x - x, d.y - y) <= d.r);
  if (!onFound) {
    state.mistakes += 1;
    state.streak = 0;
    state.levelScore = Math.max(0, state.levelScore - 40);
    state.elapsed += 5; // five seconds of lantern oil spilled
    state.marks.push({ x, y, panel, t: now, ok: false, label: '+5s' });
    Sound.wrong();
    say('Same in both pictures. +5 seconds.');
    announce('Not a difference. Five seconds added. ' + remaining() + ' differences remain.');
  }
  return false;
}

function useHint() {
  if (state.screen !== 'play' || state.hintsLeft <= 0) return;
  const open = scene().diffs.map((d, i) => i).filter((i) => !state.found.has(i));
  if (!open.length) return;
  state.hintAt = open[Math.floor(Math.random() * open.length)];
  state.hintUntil = performance.now() + 2400;
  state.hintsLeft -= 1;
  state.levelScore = Math.max(0, state.levelScore - 60);
  Sound.hint();
  say('The lantern glows near one difference…');
}

// ---------- layout helpers ----------
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = (r.width - W * scale) / 2, oy = (r.height - H * scale) / 2;
  return { x: (ev.clientX - r.left - ox) / scale, y: (ev.clientY - r.top - oy) / scale };
}

const buttons = [];
function button(id, x, y, w, h, label, action, enabled) {
  buttons.push({ id, x, y, w, h, label, action, enabled: enabled !== false });
}

canvas.addEventListener('pointermove', (ev) => { state.hover = toGame(ev); });
canvas.addEventListener('pointerdown', (ev) => {
  Sound.unlock();
  const p = toGame(ev);
  for (const b of buttons) {
    if (b.enabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      Sound.click(); b.action(); return;
    }
  }
  if (state.screen === 'title') { startLevel(0); return; }
  if (state.screen !== 'play') return;
  for (const [panel, px] of [[0, LEFT_X], [1, RIGHT_X]]) {
    if (p.x >= px && p.x <= px + PANEL_W && p.y >= PANEL_Y && p.y <= PANEL_Y + PANEL_H) {
      state.reticle = { panel, x: p.x - px, y: p.y - PANEL_Y, shown: false };
      guess(panel, p.x - px, p.y - PANEL_Y);
      return;
    }
  }
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  Sound.unlock();
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) { startLevel(0); ev.preventDefault(); return; }
  if ((state.screen === 'complete' || state.screen === 'campaign') && (k === 'enter' || k === ' ')) {
    if (state.screen === 'complete') startLevel(state.level + 1);
    else { state.score = 0; state.results = []; startLevel(0); }
    ev.preventDefault(); return;
  }
  if (k === 'm') { say(Sound.toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
  if (state.screen !== 'play') return;
  const step = ev.shiftKey ? 6 : 22;
  const r = state.reticle;
  if (k === 'arrowleft' || k === 'a') { r.x = Math.max(8, r.x - step); r.shown = true; }
  else if (k === 'arrowright' || k === 'd') { r.x = Math.min(PANEL_W - 8, r.x + step); r.shown = true; }
  else if (k === 'arrowup' || k === 'w') { r.y = Math.max(8, r.y - step); r.shown = true; }
  else if (k === 'arrowdown' || k === 's') { r.y = Math.min(PANEL_H - 8, r.y + step); r.shown = true; }
  else if (k === 'tab') { r.panel = 1 - r.panel; r.shown = true; }
  else if (k === 'enter' || k === ' ') { guess(r.panel, r.x, r.y); }
  else if (k === 'h') useHint();
  else if (k === 'r') startLevel(state.level);
  else if (['1', '2', '3', '4'].includes(k)) startLevel(Number(k) - 1);
  else return;
  ev.preventDefault();
});

// ---------- drawing ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(str, x, y, size, col, align, weight) {
  ctx.font = (weight || 600) + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.fillStyle = col;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function fmtTime(s) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return m + ':' + String(sec).padStart(2, '0');
}

function drawBackdrop(now) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b1430'); g.addColorStop(0.6, '#241a3d'); g.addColorStop(1, '#170f28');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // drifting festival lanterns behind the frame
  for (let i = 0; i < 14; i++) {
    const lx = (i * 173 + 60) % W;
    const ly = 40 + ((i * 97) % 660) + Math.sin(now / 1600 + i * 1.7) * 7;
    const r = 7 + (i % 3) * 3;
    const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 4.4);
    glow.addColorStop(0, 'rgba(255,190,100,0.20)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, r * 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(lx, ly, r * 0.78, r, 0, 0, Math.PI * 2);
    ctx.fillStyle = ['#e4572e', '#f2b138', '#d64570'][i % 3]; ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
  }
}

function drawPanel(panel, px, now) {
  // wooden frame
  rr(px - 10, PANEL_Y - 10, PANEL_W + 20, PANEL_H + 20, 14);
  ctx.fillStyle = '#4a2f1d'; ctx.fill();
  ctx.strokeStyle = '#e8b13c'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.save();
  rr(px, PANEL_Y, PANEL_W, PANEL_H, 8); ctx.clip();
  ctx.translate(px, PANEL_Y);
  scene().paint(ctx, panel);
  // found rings mirrored on both pictures
  scene().diffs.forEach((d, i) => {
    if (!state.found.has(i)) return;
    const pulse = 1 + Math.sin(now / 420 + i) * 0.05;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.82 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.82 * pulse + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,217,77,0.35)'; ctx.lineWidth = 3; ctx.stroke();
    // little check flag
    ctx.beginPath(); ctx.arc(d.x + d.r * 0.58, d.y - d.r * 0.58, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#2e9e5b'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(d.x + d.r * 0.58 - 5, d.y - d.r * 0.58);
    ctx.lineTo(d.x + d.r * 0.58 - 1.5, d.y - d.r * 0.58 + 4);
    ctx.lineTo(d.x + d.r * 0.58 + 5.5, d.y - d.r * 0.58 - 4.5);
    ctx.stroke();
  });
  // hint glow
  if (state.hintAt >= 0 && now < state.hintUntil) {
    const d = scene().diffs[state.hintAt];
    const a = 0.45 + Math.sin(now / 130) * 0.3;
    const glow = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, 74);
    glow.addColorStop(0, 'rgba(255,230,150,' + a + ')'); glow.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(d.x, d.y, 74, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(d.x, d.y, 40 + Math.sin(now / 130) * 6, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,230,150,' + (a + 0.25) + ')'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.stroke(); ctx.setLineDash([]);
  }
  // click feedback
  state.marks = state.marks.filter((m) => now - m.t < 1100);
  for (const m of state.marks) {
    if (m.panel !== panel) continue;
    const age = (now - m.t) / 1100;
    ctx.globalAlpha = 1 - age;
    if (!m.ok) {
      ctx.strokeStyle = '#ff5a4d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      const s = 15;
      ctx.beginPath();
      ctx.moveTo(m.x - s, m.y - s); ctx.lineTo(m.x + s, m.y + s);
      ctx.moveTo(m.x + s, m.y - s); ctx.lineTo(m.x - s, m.y + s);
      ctx.stroke();
    }
    text(m.label, m.x, m.y - 34 - age * 26, 21, m.ok ? '#ffe27a' : '#ff8a7a', 'center', 800);
    ctx.globalAlpha = 1;
  }
  // keyboard reticle: a small lantern ring
  const r = state.reticle;
  if (r.shown && r.panel === panel && state.screen === 'play') {
    ctx.beginPath(); ctx.arc(r.x, r.y, 26, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 8, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(242,177,56,0.9)'; ctx.fill();
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.restore();
  text(panel === 0 ? 'ORIGINAL' : 'THE TWIN', px + PANEL_W / 2, PANEL_Y - 24, 15, '#cbb8e8', 'center', 700);
}

function drawHud(now) {
  text('🏮 Twin Lanterns', 24, 34, 30, '#ffe9b0', 'left', 800);
  text(scene().name + '  ·  scene ' + (state.level + 1) + ' of ' + SCENES.length, 24, 66, 17, '#cbb8e8', 'left', 600);
  // the counter the whole game turns on
  const remain = remaining();
  rr(W / 2 - 168, 12, 336, 72, 16);
  ctx.fillStyle = 'rgba(255,217,77,0.13)'; ctx.fill();
  ctx.strokeStyle = '#e8b13c'; ctx.lineWidth = 2.5; ctx.stroke();
  text(String(remain), W / 2 - 96, 49, 52, '#ffd94d', 'center', 800);
  text(remain === 1 ? 'difference' : 'differences', W / 2 - 52, 36, 18, '#ffe9b0', 'left', 700);
  text('still hiding', W / 2 - 52, 60, 18, '#ffe9b0', 'left', 700);
  // found pips
  scene().diffs.forEach((d, i) => {
    const px = W / 2 + 44 + (i % 5) * 26, py = 32 + Math.floor(i / 5) * 30;
    ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fillStyle = state.found.has(i) ? '#2e9e5b' : 'rgba(255,255,255,0.16)'; ctx.fill();
    ctx.strokeStyle = state.found.has(i) ? '#bff0d2' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
    if (state.found.has(i)) text('✓', px, py + 1, 12, '#fff', 'center', 800);
  });
  text('⏱ ' + fmtTime(state.elapsed), W - 24, 32, 26, '#fff', 'right', 800);
  text('Score ' + (state.score + state.levelScore) + (state.streak > 1 ? '   🔥 streak ×' + state.streak : ''), W - 24, 64, 17, '#cbb8e8', 'right', 700);
  if (state.message && now < state.messageUntil) {
    text(state.message, W / 2, PANEL_Y + PANEL_H + 26, 20, '#ffe9b0', 'center', 700);
  }
}

function drawButtons(now) {
  const y = H - 56;
  const defs = [
    ['hint', '💡 Hint (' + state.hintsLeft + ')  [H]', () => useHint(), state.hintsLeft > 0],
    ['restart', '↺ Restart  [R]', () => startLevel(state.level), true],
    ['sound', Sound.muted ? '🔇 Sound  [M]' : '🔊 Sound  [M]', () => say(Sound.toggleMute() ? 'Sound off.' : 'Sound on.'), true],
  ];
  let x = 24;
  for (const [id, label, action, enabled] of defs) {
    const w = 196;
    button(id, x, y, w, 42, label, action, enabled);
    const hov = state.hover && state.hover.x >= x && state.hover.x <= x + w && state.hover.y >= y && state.hover.y <= y + 42;
    rr(x, y, w, 42, 11);
    ctx.fillStyle = !enabled ? 'rgba(255,255,255,0.06)' : hov ? 'rgba(255,217,77,0.28)' : 'rgba(255,217,77,0.14)';
    ctx.fill();
    ctx.strokeStyle = enabled ? '#e8b13c' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
    text(label, x + w / 2, y + 22, 17, enabled ? '#ffe9b0' : '#8d84a8', 'center', 700);
    x += w + 14;
  }
  // scene picker
  text('Scenes:', W - 24 - 4 * 54 - 76, y + 22, 16, '#cbb8e8', 'right', 700);
  SCENES.forEach((s, i) => {
    const bx = W - 24 - (4 - i) * 54;
    button('scene' + i, bx, y, 46, 42, String(i + 1), () => startLevel(i), true);
    rr(bx, y, 46, 42, 11);
    ctx.fillStyle = i === state.level ? '#e8b13c' : 'rgba(255,255,255,0.10)'; ctx.fill();
    const done = state.results[i];
    text(done ? '★'.repeat(done.stars) : String(i + 1), bx + 23, y + 22, done ? 13 : 19, i === state.level ? '#2c1c10' : '#ffe9b0', 'center', 800);
  });
  text('Click either picture where they differ · arrows/WASD + Enter also work · Tab swaps picture', W / 2, y - 12, 14, '#9d8fc0', 'center', 600);
}

function drawTitle(now) {
  drawPanel(0, LEFT_X, now);
  drawPanel(1, RIGHT_X, now);
  ctx.fillStyle = 'rgba(16,10,30,0.72)'; ctx.fillRect(0, 0, W, H);
  text('🏮 Twin Lanterns 🏮', W / 2, 168, 76, '#ffe9b0', 'center', 800);
  text('SPOT THE DIFFERENCE', W / 2, 226, 30, '#ffd94d', 'center', 800);
  const lines = [
    'Four hand-painted scenes, each with a twin that quietly changed.',
    'Click every place where the two pictures differ — the counter',
    'always tells you how many are still hiding.',
    '',
    'Hints glow, streaks pay, wrong clicks spill five seconds of oil.',
    'Keyboard: arrows or WASD steer the lantern, Enter marks, H hints.',
  ];
  lines.forEach((ln, i) => text(ln, W / 2, 292 + i * 34, 22, '#e8ddf7', 'center', 600));
  SCENES.forEach((s, i) => {
    text((i + 1) + '. ' + s.name + ' — ' + s.diffs.length + ' differences', W / 2, 512 + i * 32, 20, '#cbb8e8', 'center', 700);
  });
  const pulse = 0.75 + Math.sin(now / 380) * 0.25;
  ctx.globalAlpha = pulse;
  text('Click anywhere, or press Enter, to light the first lantern', W / 2, 676, 24, '#ffd94d', 'center', 800);
  ctx.globalAlpha = 1;
}

function drawComplete(now) {
  drawPanel(0, LEFT_X, now);
  drawPanel(1, RIGHT_X, now);
  drawHud(now);
  ctx.fillStyle = 'rgba(16,10,30,0.66)'; ctx.fillRect(0, 0, W, H);
  const res = state.results[state.level];
  if (state.screen === 'campaign') {
    text('🎉 Every twin unmasked!', W / 2, 190, 56, '#ffe9b0', 'center', 800);
    const totalStars = state.results.reduce((a, r) => a + (r ? r.stars : 0), 0);
    text('Total score ' + state.score + '   ·   ' + totalStars + ' of ' + SCENES.length * 3 + ' stars', W / 2, 252, 28, '#ffd94d', 'center', 800);
    SCENES.forEach((s, i) => {
      const r = state.results[i];
      text(s.name + '   ' + (r ? '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars) + '   ' + fmtTime(r.time) + '   ' + r.score + ' pts' : '—'),
        W / 2, 322 + i * 40, 23, '#e8ddf7', 'center', 700);
    });
    text('Press Enter or click Play again to hunt once more', W / 2, 540, 22, '#cbb8e8', 'center', 700);
    button('again', W / 2 - 130, 576, 260, 54, 'Play again', () => { state.score = 0; state.results = []; startLevel(0); }, true);
    rr(W / 2 - 130, 576, 260, 54, 14); ctx.fillStyle = '#e8b13c'; ctx.fill();
    text('▶ Play again', W / 2, 604, 24, '#2c1c10', 'center', 800);
    return;
  }
  text('✨ Scene complete!', W / 2, 216, 58, '#ffe9b0', 'center', 800);
  text('★'.repeat(res.stars) + '☆'.repeat(3 - res.stars), W / 2, 292, 64, '#ffd94d', 'center', 800);
  text(scene().name + ' solved in ' + fmtTime(res.time) + ' · ' + state.mistakes + ' wrong clicks · best streak ×' + state.bestStreak,
    W / 2, 356, 23, '#e8ddf7', 'center', 700);
  text('Scene score ' + res.score + '   ·   total ' + state.score, W / 2, 396, 25, '#ffd94d', 'center', 800);
  text('Next: ' + SCENES[state.level + 1].name + ' — ' + SCENES[state.level + 1].blurb, W / 2, 452, 21, '#cbb8e8', 'center', 600);
  button('next', W / 2 - 150, 500, 300, 58, 'Next scene', () => startLevel(state.level + 1), true);
  rr(W / 2 - 150, 500, 300, 58, 14); ctx.fillStyle = '#e8b13c'; ctx.fill();
  text('▶ Next scene  [Enter]', W / 2, 530, 24, '#2c1c10', 'center', 800);
}

let lastTick = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000);
  lastTick = now;
  if (state.screen === 'play' && remaining() > 0) state.elapsed += dt;

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#141021'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);

  buttons.length = 0;
  drawBackdrop(now);
  if (state.screen === 'title') {
    drawTitle(now);
  } else if (state.screen === 'complete' || state.screen === 'campaign') {
    drawComplete(now);
  } else {
    drawHud(now);
    drawPanel(0, LEFT_X, now);
    drawPanel(1, RIGHT_X, now);
    drawButtons(now);
  }
  requestAnimationFrame(frame);
}

// Screenshot presets: real mid-game states, driven through the same guess()
// path a player uses, so the pictures show found rings, pips and the counter.
if (shot) {
  const presets = {
    1: { level: 0, found: [2, 6, 8], elapsed: 74, hints: 3, streak: 3 },
    2: { level: 1, found: [2, 4], elapsed: 96, hints: 2, streak: 2, hint: 5 },
    3: { level: 2, found: [1, 3, 6], elapsed: 128, hints: 2, streak: 3 },
    4: { level: 3, found: [0, 2, 5], elapsed: 61, hints: 3, streak: 3 },
  };
  const p = presets[shot] || presets[1];
  startLevel(p.level);
  state.elapsed = p.elapsed;
  state.hintsLeft = p.hints;
  for (const i of p.found) {
    const d = scene().diffs[i];
    guess(0, d.x, d.y);
  }
  state.streak = p.streak;
  state.message = 'Found: ' + scene().diffs[p.found[p.found.length - 1]].label + '. ' + remaining() + ' to go.';
  state.messageUntil = performance.now() + 60000;
  if (p.hint !== undefined) {
    state.hintAt = p.hint;
    state.hintUntil = performance.now() + 60000;
  }
  state.reticle = { panel: 1, x: 300, y: 250, shown: true };
} else {
  startLevel(0);
  state.screen = 'title';
}
requestAnimationFrame(frame);
