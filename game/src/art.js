// Twin Lanterns — hand-drawn scene art.
// Every scene is painted twice from the same code: variant 0 is the original
// picture, variant 1 is its twin with a designed set of small changes. Each
// change is listed in the scene's `diffs` with the exact spot a player must
// click, so the picture and the answer key can never drift apart.
// Panel space is 604 x 540 units; all coordinates below live in that space.

export const PANEL_W = 604;
export const PANEL_H = 540;

// ---------- small painting helpers ----------
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w || 2; c.lineCap = 'round'; c.stroke();
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [at, col] of stops) g.addColorStop(at, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function glow(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
// A paper lantern: ribbed oval, cap and tassel. `lit` adds the warm halo.
function lantern(c, x, y, s, body, lit) {
  if (lit) glow(c, x, y, 46 * s, 'rgba(255,190,90,0.35)');
  ell(c, x, y, 17 * s, 21 * s, body);
  c.strokeStyle = 'rgba(90,40,20,0.45)'; c.lineWidth = 1.4;
  for (const f of [-0.62, -0.3, 0, 0.3, 0.62]) {
    c.beginPath(); c.ellipse(x, y, Math.max(2, 17 * s * Math.sqrt(1 - f * f)), 21 * s, 0, 0, Math.PI * 2); c.stroke();
  }
  rr(c, x - 7 * s, y - 25 * s, 14 * s, 6 * s, 2); c.fillStyle = '#7a4a21'; c.fill();
  rr(c, x - 7 * s, y + 19 * s, 14 * s, 6 * s, 2); c.fillStyle = '#7a4a21'; c.fill();
  line(c, x, y + 25 * s, x, y + 36 * s, '#c0392b', 2.4);
  circ(c, x, y + 39 * s, 3 * s, '#e8b13c');
}
function star(c, x, y, r, col) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.fillStyle = col; c.fill();
}
function cloud(c, x, y, s, col) {
  ell(c, x, y, 34 * s, 15 * s, col);
  ell(c, x - 24 * s, y + 5 * s, 24 * s, 11 * s, col);
  ell(c, x + 26 * s, y + 5 * s, 26 * s, 12 * s, col);
  ell(c, x + 2 * s, y - 9 * s, 24 * s, 13 * s, col);
}
function tree(c, x, y, s, leaf, trunk) {
  rr(c, x - 5 * s, y - 46 * s, 10 * s, 48 * s, 4); c.fillStyle = trunk || '#5d3d22'; c.fill();
  circ(c, x, y - 78 * s, 34 * s, leaf);
  circ(c, x - 26 * s, y - 56 * s, 24 * s, leaf);
  circ(c, x + 26 * s, y - 56 * s, 24 * s, leaf);
  circ(c, x - 8 * s, y - 92 * s, 22 * s, leaf);
}
function bird(c, x, y, s, col) {
  c.beginPath();
  c.moveTo(x - 12 * s, y);
  c.quadraticCurveTo(x - 4 * s, y - 8 * s, x, y);
  c.quadraticCurveTo(x + 4 * s, y - 8 * s, x + 12 * s, y);
  c.strokeStyle = col; c.lineWidth = 2.4 * s; c.lineCap = 'round'; c.stroke();
}
function cat(c, x, y, s, fur) {
  ell(c, x, y, 20 * s, 12 * s, fur);                       // body
  circ(c, x + 17 * s, y - 10 * s, 10 * s, fur);            // head
  poly(c, [[x + 10 * s, y - 17 * s], [x + 13 * s, y - 27 * s], [x + 17 * s, y - 18 * s]], fur);
  poly(c, [[x + 19 * s, y - 18 * s], [x + 24 * s, y - 27 * s], [x + 26 * s, y - 16 * s]], fur);
  c.beginPath();                                          // tail curl
  c.moveTo(x - 18 * s, y + 2 * s);
  c.quadraticCurveTo(x - 34 * s, y - 4 * s, x - 30 * s, y - 18 * s);
  c.strokeStyle = fur; c.lineWidth = 5 * s; c.lineCap = 'round'; c.stroke();
  circ(c, x + 20 * s, y - 11 * s, 1.8 * s, '#241a12');     // eye
}
function flagString(c, x1, y1, x2, y2, sag, cols, skip) {
  const n = 9;
  c.beginPath(); c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2);
  c.strokeStyle = 'rgba(40,26,18,0.7)'; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < n; i++) {
    if (i === skip) continue;
    const t = (i + 0.5) / n;
    const qx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const qy = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    poly(c, [[qx - 11, qy], [qx + 11, qy], [qx, qy + 24]], cols[i % cols.length]);
  }
}

// ---------- scene 1: the lantern workshop ----------
function workshop(c, v) {
  grad(c, 0, 0, PANEL_W, PANEL_H, [[0, '#3a2a4d'], [0.55, '#5b3a52'], [1, '#7a4a3a']]);
  // back wall planks
  c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = 2;
  for (let x = 40; x < PANEL_W; x += 56) line(c, x, 0, x, 430, 'rgba(0,0,0,0.16)', 2);
  // round window with night sky
  circ(c, 478, 118, 74, '#1d2b52');
  circ(c, 478, 118, 74); c.strokeStyle = '#8a5a2b'; c.lineWidth = 10; c.stroke();
  circ(c, 478, 118, 66); c.strokeStyle = '#6d4420'; c.lineWidth = 3; c.stroke();
  line(c, 478, 52, 478, 184, '#8a5a2b', 6); line(c, 412, 118, 544, 118, '#8a5a2b', 6);
  circ(c, 508, 88, 17, '#f4e3b2'); circ(c, 500, 82, 15, '#1d2b52'); // crescent moon
  for (const [sx, sy] of [[440, 80], [458, 140], [520, 148], [446, 108]]) star(c, sx, sy, 5, '#ffe9a8');
  if (v === 0) star(c, 498, 128, 6, '#ffe9a8');            // DIFF: star in window
  // shelf with jars and books
  rr(c, 36, 196, 250, 12, 3); c.fillStyle = '#6d4420'; c.fill();
  const jarCols = ['#c96f4a', '#7fae7a', '#5b8fb9', '#d9a441'];
  jarCols.forEach((col, i) => {
    const jx = 62 + i * 44;
    rr(c, jx, 158, 30, 38, 7); c.fillStyle = col; c.fill();
    rr(c, jx + 4, 150, 22, 10, 3); c.fillStyle = '#8a5a2b'; c.fill();
    ell(c, jx + 10, 172, 5, 9, 'rgba(255,255,255,0.35)');
  });
  // books leaning at the shelf end (one book changes colour in the twin)
  const bookCols = ['#a33b3b', v === 0 ? '#3b6ea3' : '#3ba35f', '#d9a441', '#7a4a8c'];
  bookCols.forEach((col, i) => { rr(c, 238 + i * 13, 152, 11, 44, 2); c.fillStyle = col; c.fill(); });
  // hanging lanterns from the ceiling beam
  rr(c, 0, 0, PANEL_W, 26, 0); c.fillStyle = '#4a2f1d'; c.fill();
  const hangs = [[92, 96, '#e4572e', true], [196, 128, '#f2b138', true], [300, 88, '#d64570', true], [386, 140, '#f2b138', true]];
  hangs.forEach(([hx, hy, col, lit], i) => {
    line(c, hx, 26, hx, hy - 24, '#2c1c10', 2.5);
    lantern(c, hx, hy, 1, col, lit && !(v === 1 && i === 1)); // DIFF: 2nd lantern unlit in twin
  });
  // workbench
  rr(c, 30, 392, 544, 26, 5); c.fillStyle = '#8a5a2b'; c.fill();
  rr(c, 30, 418, 544, 16, 0); c.fillStyle = '#6d4420'; c.fill();
  for (const lx of [52, 522]) { rr(c, lx, 434, 26, 92, 4); c.fillStyle = '#5d3a1c'; c.fill(); }
  grad(c, 0, 526, PANEL_W, 14, [[0, '#4a2f1d'], [1, '#38220f']]);
  // big lantern being painted on the bench
  lantern(c, 150, 330, 2.1, '#f6e3c1', true);
  star(c, 150, 322, 15, '#c0392b');
  if (v === 0) circ(c, 126, 352, 6, '#c0392b');            // DIFF: red dot on big lantern
  // paint pots
  const pots = [[262, '#c0392b'], [306, '#2e6da4'], [350, '#e8b13c']];
  pots.forEach(([px, col], i) => {
    if (v === 1 && i === 2) return;                        // DIFF: yellow pot missing
    rr(c, px, 362, 36, 30, 5); c.fillStyle = '#e8dcc4'; c.fill();
    ell(c, px + 18, 364, 16, 6, col);
  });
  // brush cup with brushes
  rr(c, 428, 350, 40, 42, 5); c.fillStyle = '#5b8fb9'; c.fill();
  line(c, 438, 352, 428, 306, '#8a5a2b', 5); circ(c, 427, 302, 6, '#c0392b');
  line(c, 452, 352, 458, 300, '#8a5a2b', 5); circ(c, 459, 296, 6, '#2e6da4');
  if (v === 0) { line(c, 446, 352, 444, 312, '#8a5a2b', 5); circ(c, 444, 308, 6, '#e8b13c'); } // DIFF: third brush
  // stool with the workshop cat
  rr(c, 492, 452, 78, 14, 5); c.fillStyle = '#7a4a21'; c.fill();
  for (const lx of [502, 548]) { rr(c, lx, 466, 12, 60, 3); c.fillStyle = '#5d3a1c'; c.fill(); }
  cat(c, 528, 438, 1.05, v === 0 ? '#e08a3c' : '#8d8d99'); // DIFF: cat colour
  // floor rug + scattered paper scraps
  ell(c, 250, 512, 190, 22, '#7a2f3f'); ell(c, 250, 512, 150, 15, '#93384c'); ell(c, 250, 512, 104, 9, '#b04a5e');
  for (const [px, py] of [[96, 486], [330, 496], [420, 482]]) {
    rr(c, px, py, 30, 20, 3); c.fillStyle = '#efe3c8'; c.fill();
  }
  if (v === 0) { rr(c, 196, 474, 30, 20, 3); c.fillStyle = '#efe3c8'; c.fill(); } // DIFF: extra paper scrap
  // wall clock
  circ(c, 70, 84, 34, '#f2e6c9'); circ(c, 70, 84, 34); c.strokeStyle = '#6d4420'; c.lineWidth = 6; c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    line(c, 70 + Math.cos(a) * 26, 84 + Math.sin(a) * 26, 70 + Math.cos(a) * 30, 84 + Math.sin(a) * 30, '#5d3a1c', 2.5);
  }
  line(c, 70, 84, 70, 62, '#3a2a1a', 4);                   // minute hand up
  const ha = v === 0 ? -0.6 : 0.9;                          // DIFF: hour hand moved
  line(c, 70, 84, 70 + Math.sin(ha) * 17, 84 - Math.cos(ha) * 17, '#3a2a1a', 5);
  circ(c, 70, 84, 4, '#c0392b');
}

// ---------- scene 2: night market lane ----------
function market(c, v) {
  grad(c, 0, 0, PANEL_W, PANEL_H, [[0, '#1c2450'], [0.5, '#3c2a5e'], [0.78, '#6e3a5c'], [1, '#8c4a4a']]);
  for (const [sx, sy, sr] of [[60, 52, 4], [150, 34, 3], [262, 60, 4], [380, 38, 3], [520, 56, 4], [452, 90, 3], [96, 96, 3]]) star(c, sx, sy, sr, '#ffe9a8');
  circ(c, 540, 64, 26, '#f4e3b2'); circ(c, 528, 56, 23, '#232a58');
  // rooftops silhouette
  poly(c, [[0, 250], [0, 170], [70, 132], [140, 170], [140, 250]], '#2a2148');
  poly(c, [[140, 250], [140, 196], [226, 158], [312, 196], [312, 250]], '#33265a');
  poly(c, [[392, 250], [392, 180], [478, 140], [564, 180], [564, 250]], '#2a2148');
  poly(c, [[540, 250], [540, 210], [604, 186], [604, 250]], '#33265a');
  // lit windows (one dark in the twin)
  const wins = [[46, 196], [92, 216], [196, 214], [252, 228], [440, 206], [500, 224], [572, 228]];
  wins.forEach(([wx, wy], i) => {
    const dark = v === 1 && i === 3;
    rr(c, wx, wy, 22, 28, 3); c.fillStyle = dark ? '#1a1533' : '#ffd98a'; c.fill();
    line(c, wx + 11, wy, wx + 11, wy + 28, '#8a5a2b', 2.5);
  });
  // bunting across the lane (one flag missing in the twin)
  flagString(c, 8, 120, 300, 96, 46, ['#e4572e', '#f2b138', '#3ba35f', '#d64570'], v === 1 ? 4 : -1);
  flagString(c, 300, 96, 596, 124, 46, ['#3b6ea3', '#f2b138', '#e4572e', '#7a4a8c'], -1);
  // string lights
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, lx = 20 + t * 564, ly = 168 + Math.sin(t * Math.PI) * 30;
    glow(c, lx, ly + 8, 20, 'rgba(255,200,100,0.4)');
    circ(c, lx, ly + 8, 5, '#ffd98a');
  }
  // street
  grad(c, 0, 430, PANEL_W, 110, [[0, '#4a3350'], [1, '#33233c']]);
  c.strokeStyle = 'rgba(255,220,170,0.14)'; c.lineWidth = 3;
  for (let i = 0; i < 5; i++) line(c, 0, 452 + i * 20, PANEL_W, 452 + i * 20, 'rgba(255,220,170,0.12)', 3);
  // left stall: fruit
  poly(c, [[18, 300], [196, 300], [178, 258], [36, 258]], '#c0392b');
  for (let i = 0; i < 6; i++) poly(c, [[36 + i * 24, 258], [60 + i * 24, 258], [54 + i * 24, 300], [30 + i * 24, 300]], i % 2 ? '#e8dcc4' : '#c0392b');
  rr(c, 34, 352, 148, 84, 5); c.fillStyle = '#6d4420'; c.fill();
  rr(c, 26, 338, 164, 18, 4); c.fillStyle = '#8a5a2b'; c.fill();
  const fruits = ['#e4572e', '#f2b138', '#c0392b', '#7fae7a'];
  fruits.forEach((col, row) => {
    for (let i = 0; i < 5 - row; i++) circ(c, 58 + i * 26 + row * 13, 332 - row * 17, 12, col);
  });
  lantern(c, 52, 316, 0.8, '#f2b138', true);
  // right stall: lanterns for sale
  poly(c, [[408, 300], [586, 300], [568, 258], [426, 258]], '#2e6da4');
  for (let i = 0; i < 6; i++) poly(c, [[426 + i * 24, 258], [450 + i * 24, 258], [444 + i * 24, 300], [420 + i * 24, 300]], i % 2 ? '#e8dcc4' : '#2e6da4');
  rr(c, 424, 352, 148, 84, 5); c.fillStyle = '#6d4420'; c.fill();
  rr(c, 416, 338, 164, 18, 4); c.fillStyle = '#8a5a2b'; c.fill();
  const sale = [[452, '#e4572e'], [500, '#d64570'], [548, '#f2b138']];
  sale.forEach(([lx, col], i) => {
    line(c, lx, 300, lx, 312, '#2c1c10', 2);
    lantern(c, lx, 336, 0.95, v === 1 && i === 1 ? '#3ba35f' : col, true); // DIFF: middle lantern colour
  });
  // middle cart with steamer baskets
  rr(c, 238, 376, 128, 60, 6); c.fillStyle = '#7a4a21'; c.fill();
  circ(c, 262, 448, 17, '#3a2a1a'); circ(c, 342, 448, 17, '#3a2a1a');
  circ(c, 262, 448, 7, '#8a5a2b'); circ(c, 342, 448, 7, '#8a5a2b');
  for (let i = 0; i < 3; i++) { ell(c, 302, 368 - i * 17, 44 - i * 4, 12, i % 2 ? '#c9a15e' : '#dbb878'); }
  // steam curls (one missing in the twin)
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 4; c.lineCap = 'round';
  const steam = (sx) => { c.beginPath(); c.moveTo(sx, 322); c.quadraticCurveTo(sx - 8, 304, sx, 288); c.quadraticCurveTo(sx + 8, 272, sx, 258); c.stroke(); };
  steam(282); if (v === 0) steam(322);                     // DIFF: steam curl
  lantern(c, 302, 238, 1.05, '#e4572e', true);
  line(c, 302, 196, 302, 214, '#2c1c10', 2.5);
  // crates and a barrel
  rr(c, 196, 404, 44, 40, 4); c.fillStyle = '#8a5a2b'; c.fill();
  line(c, 196, 404, 240, 444, '#6d4420', 4); line(c, 240, 404, 196, 444, '#6d4420', 4);
  if (v === 0) { rr(c, 204, 368, 40, 36, 4); c.fillStyle = '#a06a35'; c.fill(); line(c, 204, 368, 244, 404, '#7a4a21', 4); } // DIFF: stacked crate
  ell(c, 392, 404, 24, 8, '#8a5a2b'); rr(c, 368, 404, 48, 44, 6); c.fillStyle = '#7a4a21'; c.fill();
  line(c, 368, 418, 416, 418, '#5d3a1c', 4); line(c, 368, 434, 416, 434, '#5d3a1c', 4);
  // cat asleep on the fruit stall counter
  cat(c, 150, 330, 0.85, '#4a4a58');
  // hanging sign (star vs moon in the twin)
  rr(c, 238, 128, 128, 40, 8); c.fillStyle = '#4a2f1d'; c.fill();
  c.strokeStyle = '#e8b13c'; c.lineWidth = 3; rr(c, 244, 134, 116, 28, 6); c.stroke();
  if (v === 0) star(c, 302, 148, 13, '#ffd98a');
  else { circ(c, 302, 148, 12, '#ffd98a'); circ(c, 296, 143, 10, '#4a2f1d'); } // DIFF: sign symbol
}

// ---------- scene 3: observatory garden ----------
function observatory(c, v) {
  grad(c, 0, 0, PANEL_W, PANEL_H, [[0, '#101c3f'], [0.55, '#1d2b52'], [0.8, '#2c4470'], [1, '#37557e']]);
  const stars = [[40, 60], [110, 36], [180, 78], [250, 44], [330, 66], [420, 40], [500, 74], [566, 44], [76, 130], [520, 140], [300, 110], [150, 150]];
  stars.forEach(([sx, sy], i) => { if (!(v === 1 && i === 5)) star(c, sx, sy, 4.5, '#ffe9a8'); }); // DIFF: one star gone
  // big moon
  glow(c, 96, 96, 90, 'rgba(244,227,178,0.35)');
  circ(c, 96, 96, 42, '#f4e3b2');
  circ(c, 82, 84, 8, '#e2cf9c'); circ(c, 110, 110, 6, '#e2cf9c'); circ(c, 104, 78, 5, '#e2cf9c');
  // shooting star (only in the original)
  if (v === 0) {
    line(c, 430, 70, 492, 108, 'rgba(255,240,200,0.9)', 3.5);
    star(c, 496, 111, 7, '#fff3cf');
  }                                                          // DIFF: shooting star
  // hills
  ell(c, 90, 470, 260, 110, '#1e3a34');
  ell(c, 520, 480, 280, 120, '#24443c');
  grad(c, 0, 440, PANEL_W, 100, [[0, '#2c5244'], [1, '#1e3a30']]);
  // observatory tower + dome
  rr(c, 388, 268, 150, 196, 8); c.fillStyle = '#8d99b5'; c.fill();
  rr(c, 388, 268, 150, 196, 8); c.strokeStyle = 'rgba(30,40,70,0.35)'; c.lineWidth = 3; c.stroke();
  for (let i = 0; i < 4; i++) line(c, 388, 308 + i * 40, 538, 308 + i * 40, 'rgba(30,40,70,0.25)', 3);
  c.beginPath(); c.arc(463, 268, 84, Math.PI, 0); c.closePath(); c.fillStyle = '#c7d2e8'; c.fill();
  c.beginPath(); c.arc(463, 268, 84, Math.PI, 0); c.strokeStyle = '#7d8cab'; c.lineWidth = 4; c.stroke();
  // dome slit + telescope (angle changes in the twin)
  poly(c, [[448, 268], [478, 268], [486, 196], [456, 192]], '#22304f');
  const ta = v === 0 ? -0.72 : -0.38;                       // DIFF: telescope angle
  const tx = 463 + Math.cos(ta) * 92, ty = 232 + Math.sin(ta) * 92;
  line(c, 463, 244, tx, ty, '#d9a441', 15);
  line(c, 463, 244, tx, ty, '#b9832f', 7);
  circ(c, tx, ty, 11, '#8a5a2b');
  // tower door + window
  rr(c, 440, 392, 46, 72, 20); c.fillStyle = '#5d3a1c'; c.fill();
  circ(c, 476, 430, 4, '#e8b13c');
  rr(c, 412, 322, 30, 38, 14); c.fillStyle = v === 0 ? '#ffd98a' : '#22304f'; c.fill(); // DIFF: window lit/dark
  line(c, 427, 322, 427, 360, '#5d3a1c', 3);
  // pine trees
  const pine = (x, y, s) => {
    rr(c, x - 4 * s, y - 26 * s, 8 * s, 28 * s, 3); c.fillStyle = '#4a2f1d'; c.fill();
    poly(c, [[x - 30 * s, y - 20 * s], [x + 30 * s, y - 20 * s], [x, y - 74 * s]], '#1f4d3a');
    poly(c, [[x - 23 * s, y - 52 * s], [x + 23 * s, y - 52 * s], [x, y - 100 * s]], '#27614a');
    poly(c, [[x - 15 * s, y - 80 * s], [x + 15 * s, y - 80 * s], [x, y - 122 * s]], '#2f7355');
  };
  pine(66, 470, 1.15); pine(150, 486, 0.9); pine(566, 478, 1.0);
  if (v === 0) pine(238, 492, 0.75);                        // DIFF: extra pine
  // path of stepping stones to the door
  const stones = [[452, 486], [420, 502], [382, 514], [338, 524], [292, 532]];
  stones.forEach(([sx, sy], i) => ell(c, sx, sy, 26 - i * 2, 9, '#9aa7bd'));
  // garden lanterns along the path (one unlit in the twin)
  const gl = [[486, 478], [398, 496], [312, 510]];
  gl.forEach(([lx, ly], i) => {
    rr(c, lx - 3, ly - 34, 6, 36, 2); c.fillStyle = '#3a2a1a'; c.fill();
    lantern(c, lx, ly - 48, 0.72, '#f2b138', !(v === 1 && i === 1)); // DIFF: path lantern unlit
  });
  // telescope on a tripod in the garden + star chart table
  line(c, 196, 430, 168, 486, '#5d3a1c', 6); line(c, 196, 430, 224, 486, '#5d3a1c', 6); line(c, 196, 430, 196, 488, '#5d3a1c', 6);
  line(c, 168, 452, 244, 398, '#b9832f', 13); circ(c, 248, 395, 9, '#8a5a2b');
  rr(c, 96, 452, 76, 10, 3); c.fillStyle = '#6d4420'; c.fill();
  for (const lx of [104, 156]) { rr(c, lx, 462, 9, 30, 3); c.fillStyle = '#5d3a1c'; c.fill(); }
  rr(c, 104, 436, 60, 18, 3); c.fillStyle = '#efe3c8'; c.fill();
  star(c, 122, 445, 5, '#3b6ea3'); star(c, 146, 445, 4, '#c0392b');
  if (v === 0) circ(c, 134, 445, 3.5, '#2e6da4');           // DIFF: dot on star chart
  // owl on a branch
  line(c, 40, 300, 150, 282, '#4a2f1d', 9);
  ell(c, 104, 262, 17, 22, '#8a6a4a');
  circ(c, 97, 250, 8, '#f2e6c9'); circ(c, 111, 250, 8, '#f2e6c9');
  circ(c, 97, 250, 3.4, '#241a12'); circ(c, 111, 250, 3.4, '#241a12');
  poly(c, [[100, 258], [108, 258], [104, 264]], '#e8b13c');
  if (v === 0) { ell(c, 104, 276, 10, 12, '#c9a878'); }     // DIFF: owl belly patch
  // fireflies
  for (const [fx, fy] of [[286, 420], [340, 452], [250, 466], [540, 420], [70, 420]]) {
    glow(c, fx, fy, 14, 'rgba(255,240,160,0.55)'); circ(c, fx, fy, 2.6, '#fff3a8');
  }
}

// ---------- scene 4: harbour at dawn ----------
function harbour(c, v) {
  grad(c, 0, 0, PANEL_W, 330, [[0, '#7fb2d9'], [0.55, '#f2c48d'], [1, '#f7a56b']]);
  // rising sun + rays
  glow(c, 302, 318, 150, 'rgba(255,190,110,0.55)');
  circ(c, 302, 322, 52, '#ffd98a');
  circ(c, 302, 322, 42, '#ffe9b0');
  cloud(c, 108, 84, 1.1, 'rgba(255,244,230,0.92)');
  cloud(c, 470, 64, 0.95, 'rgba(255,244,230,0.9)');
  if (v === 0) cloud(c, 316, 118, 0.8, 'rgba(255,240,224,0.85)'); // DIFF: middle cloud
  bird(c, 180, 140, 1, '#3a4a63'); bird(c, 226, 118, 0.8, '#3a4a63');
  if (v === 0) bird(c, 420, 150, 0.9, '#3a4a63');           // DIFF: third bird
  // distant headland + lighthouse
  poly(c, [[0, 330], [0, 268], [120, 244], [210, 286], [240, 330]], '#5d7a8c');
  poly(c, [[404, 330], [470, 282], [604, 262], [604, 330]], '#54707f');
  const lh = (x, y) => {
    poly(c, [[x - 17, y], [x + 17, y], [x + 12, y - 86], [x - 12, y - 86]], '#f2ede2');
    poly(c, [[x - 15, y - 26], [x + 15, y - 26], [x + 13.5, y - 48], [x - 13.5, y - 48]], '#c0392b');
    poly(c, [[x - 13, y - 62], [x + 13, y - 62], [x + 12, y - 80], [x - 12, y - 80]], '#c0392b');
    rr(c, x - 13, y - 104, 26, 20, 3); c.fillStyle = '#ffd98a'; c.fill();
    poly(c, [[x - 17, y - 104], [x + 17, y - 104], [x, y - 126]], '#3a4a63');
    glow(c, x, y - 94, 42, 'rgba(255,220,140,0.5)');
  };
  lh(96, 272);
  // sea
  grad(c, 0, 330, PANEL_W, 210, [[0, '#e8906b'], [0.25, '#7d9db8'], [1, '#3f6d96']]);
  // sun glitter path
  for (let i = 0; i < 26; i++) {
    const gy = 342 + i * 7.4, gw = 16 + (i % 5) * 9, gx = 302 + Math.sin(i * 2.7) * 26;
    line(c, gx - gw / 2, gy, gx + gw / 2, gy, 'rgba(255,220,150,0.75)', 3.4);
  }
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3; c.lineCap = 'round';
  for (const [wx, wy, wl] of [[60, 380, 44], [150, 430, 56], [470, 400, 50], [520, 460, 62], [96, 486, 58], [420, 500, 46]]) {
    c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + wl / 2, wy - 7, wx + wl, wy); c.stroke();
  }
  // fishing boat (sail stripe changes, flag missing in twin)
  const boat = (bx, by, s, sailCol, flag) => {
    poly(c, [[bx - 62 * s, by], [bx + 62 * s, by], [bx + 44 * s, by + 30 * s], [bx - 44 * s, by + 30 * s]], '#7a4a21');
    rr(c, bx - 62 * s, by - 8 * s, 124 * s, 10 * s, 3); c.fillStyle = '#8a5a2b'; c.fill();
    line(c, bx, by - 6 * s, bx, by - 118 * s, '#5d3a1c', 6 * s);
    poly(c, [[bx + 6 * s, by - 112 * s], [bx + 6 * s, by - 14 * s], [bx + 56 * s, by - 14 * s]], sailCol);
    poly(c, [[bx - 6 * s, by - 104 * s], [bx - 6 * s, by - 14 * s], [bx - 46 * s, by - 14 * s]], '#f6e3c1');
    if (flag) poly(c, [[bx, by - 118 * s], [bx + 30 * s, by - 110 * s], [bx, by - 101 * s]], '#c0392b');
    circ(c, bx - 30 * s, by + 14 * s, 6 * s, '#ffd98a'); circ(c, bx + 2 * s, by + 14 * s, 6 * s, '#ffd98a');
  };
  boat(168, 420, 1, v === 0 ? '#f6e3c1' : '#f2b8c6', v === 0); // DIFF: sail colour + flag (two spots)
  boat(486, 452, 0.72, '#dcebf5', true);
  // buoys
  const buoy = (bx, by, col) => {
    poly(c, [[bx - 13, by], [bx + 13, by], [bx + 7, by - 26], [bx - 7, by - 26]], col);
    rr(c, bx - 10, by - 18, 20, 7, 2); c.fillStyle = '#f2ede2'; c.fill();
    circ(c, bx, by - 32, 5, '#ffd98a');
  };
  buoy(330, 478, '#c0392b');
  if (v === 0) buoy(84, 508, '#2e6da4');                    // DIFF: blue buoy
  // wooden pier in the foreground
  poly(c, [[0, 540], [0, 492], [250, 470], [250, 540]], '#6d4420');
  for (let i = 0; i < 6; i++) line(c, 6 + i * 42, 490 - i * 3.4, 6 + i * 42, 540, 'rgba(40,24,10,0.5)', 4);
  line(c, 0, 494, 250, 472, '#8a5a2b', 7);
  // crates, barrel and coiled rope on the pier
  rr(c, 34, 438, 46, 42, 4); c.fillStyle = '#a06a35'; c.fill();
  line(c, 34, 438, 80, 480, '#7a4a21', 4); line(c, 80, 438, 34, 480, '#7a4a21', 4);
  ell(c, 122, 446, 22, 7, '#8a5a2b'); rr(c, 100, 446, 44, 38, 6); c.fillStyle = '#7a4a21'; c.fill();
  line(c, 100, 458, 144, 458, '#5d3a1c', 4);
  c.beginPath(); c.arc(196, 472, 17, 0, Math.PI * 2); c.strokeStyle = '#c9a15e'; c.lineWidth = 6; c.stroke();
  c.beginPath(); c.arc(196, 472, 8, 0, Math.PI * 2); c.stroke();
  // gull on a post (head turned in the twin)
  rr(c, 540, 452, 12, 62, 3); c.fillStyle = '#5d3a1c'; c.fill();
  ell(c, 546, 438, 24, 14, '#f2ede2');
  const hx = v === 0 ? 566 : 528;                           // DIFF: gull head side
  circ(c, hx, 424, 11, '#f2ede2');
  poly(c, v === 0 ? [[574, 422], [590, 427], [574, 431]] : [[520, 422], [504, 427], [520, 431]], '#e8a13c');
  circ(c, hx + (v === 0 ? 3 : -3), 421, 2.4, '#241a12');
  ell(c, 542, 436, 15, 8, '#c7d2e8');
  // lantern on the pier post
  line(c, 262, 470, 262, 420, '#4a2f1d', 6);
  lantern(c, 262, 402, 0.85, '#f2b138', true);
}

export const SCENES = [
  {
    id: 'workshop', name: 'The Lantern Workshop', paint: workshop,
    blurb: 'A cosy workshop the night before the festival.',
    diffs: [
      { x: 498, y: 128, r: 30, label: 'a star in the round window' },
      { x: 254, y: 168, r: 30, label: 'the colour of a book on the shelf' },
      { x: 196, y: 128, r: 38, label: 'a hanging lantern gone dark' },
      { x: 126, y: 352, r: 30, label: 'a red dot on the big lantern' },
      { x: 368, y: 376, r: 32, label: 'the yellow paint pot' },
      { x: 444, y: 330, r: 34, label: 'a third brush in the cup' },
      { x: 528, y: 434, r: 42, label: 'the workshop cat’s colour' },
      { x: 211, y: 484, r: 32, label: 'a scrap of paper on the floor' },
      { x: 70, y: 84, r: 40, label: 'the hour on the wall clock' },
    ],
  },
  {
    id: 'market', name: 'Night Market Lane', paint: market,
    blurb: 'Steam, string lights and stalls after dark.',
    diffs: [
      { x: 263, y: 242, r: 30, label: 'a lit window gone dark' },
      { x: 156, y: 138, r: 36, label: 'a missing bunting flag' },
      { x: 500, y: 336, r: 40, label: 'the colour of a lantern for sale' },
      { x: 322, y: 296, r: 36, label: 'a curl of steam' },
      { x: 224, y: 386, r: 36, label: 'the stacked crate' },
      { x: 302, y: 148, r: 36, label: 'the symbol on the hanging sign' },
    ],
  },
  {
    id: 'observatory', name: 'The Observatory Garden', paint: observatory,
    blurb: 'Star charts, fireflies and a patient owl.',
    diffs: [
      { x: 420, y: 40, r: 30, label: 'a missing star' },
      { x: 462, y: 90, r: 44, label: 'the shooting star' },
      { x: 500, y: 196, r: 46, label: 'the telescope’s angle' },
      { x: 427, y: 341, r: 36, label: 'the tower window’s light' },
      { x: 238, y: 448, r: 44, label: 'a young pine tree' },
      { x: 398, y: 448, r: 36, label: 'a path lantern gone dark' },
      { x: 134, y: 445, r: 30, label: 'a dot on the star chart' },
      { x: 104, y: 276, r: 34, label: 'the owl’s pale belly' },
    ],
  },
  {
    id: 'harbour', name: 'Harbour at Dawn', paint: harbour,
    blurb: 'First light, fishing boats and one proud gull.',
    diffs: [
      { x: 316, y: 118, r: 52, label: 'the middle cloud' },
      { x: 420, y: 150, r: 34, label: 'a third bird' },
      { x: 196, y: 366, r: 48, label: 'the big sail’s colour' },
      { x: 180, y: 308, r: 36, label: 'the red flag on the mast' },
      { x: 84, y: 490, r: 38, label: 'the blue buoy' },
      { x: 546, y: 428, r: 44, label: 'which way the gull looks' },
    ],
  },
];
