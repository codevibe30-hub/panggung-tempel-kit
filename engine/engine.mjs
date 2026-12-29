// Panggung Tempel — engine animasi puppet cut-out 2D di atas plate latar pseudo-3D.
// Semua aset digambar prosedural (vektor) oleh engine ini; tidak ada aset gambar eksternal.
// Canvas 1080x1920 @30fps. Renderer: @napi-rs/canvas (Node), frame dipipe ke ffmpeg.
export const W = 1080, H = 1920, FPS = 30;
const OUT = '#16130f'; // warna outline
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutBack = t => { const c = 1.70158; t = clamp(t, 0, 1); return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
// rng deterministik per seed supaya tekstur stabil antar-frame
function rng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function poly(c, pts, fill, stroke, lw = 6) {
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
function ell(c, x, y, rx, ry, fill, stroke, lw = 7) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function line(c, x1, y1, x2, y2, col, lw, cap = 'round') {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = cap; c.stroke();
}
function txt(c, s, x, y, size, fill, strokeW = 0, align = 'center', weight = 800) {
  c.font = `${weight} ${size}px "DejaVu Sans", sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle';
  if (strokeW) { c.strokeStyle = OUT; c.lineWidth = strokeW; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = fill; c.fillText(s, x, y);
}

/* ================= BACKGROUND PLATES (pseudo-3D berlapis) =================
   L0 langit/jauh (blur kesan), L1 bangunan perspektif, L2 furnitur/kendaraan,
   horizon 38-45%, tekstur bata/kayu/ubin, vignette ringan. */
function sky(c, top, bot) { const g = c.createLinearGradient(0, 0, 0, H * .55); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function sunClouds(c, t, night) {
  if (night) { const r = rng(7); c.fillStyle = '#fff8d6'; for (let i = 0; i < 70; i++) { c.globalAlpha = .35 + r() * .6; c.beginPath(); c.arc(r() * W, r() * 620, 1.6 + r() * 2.4, 0, 7); c.fill(); } c.globalAlpha = 1; ell(c, 880, 190, 62, 62, '#f7ecc8', null); ell(c, 852, 172, 54, 54, '#1d2a52', null); return; }
  ell(c, 905, 185, 74, 74, '#ffd94d', null); ell(c, 905, 185, 96, 96, 'rgba(255,217,77,.25)', null);
  c.fillStyle = 'rgba(255,255,255,.92)';
  for (const [x, y, s] of [[180, 210, 1], [560, 140, .7], [760, 320, .55]]) {
    const dx = Math.sin(t * .12 + x) * 14;
    for (const [ox, oy, r] of [[0, 0, 52], [58, 8, 40], [-58, 10, 38], [8, -26, 42]]) { c.beginPath(); c.ellipse(x + dx + ox * s, y + oy * s, r * s, r * .62 * s, 0, 0, 7); c.fill(); }
  }
}
function ground(c, horizon, colA, colB, tile) {
  const g = c.createLinearGradient(0, horizon, 0, H); g.addColorStop(0, colA); g.addColorStop(1, colB);
  c.fillStyle = g; c.fillRect(0, horizon, W, H - horizon);
  // garis perspektif menuju titik hilang
  c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 4;
  for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(W / 2 + i * 46, horizon); c.lineTo(W / 2 + i * 300, H); c.stroke(); }
  for (let i = 0; i < 7; i++) { const y = horizon + Math.pow(i / 7, 1.7) * (H - horizon); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  if (tile) { const r = rng(31); c.fillStyle = 'rgba(255,255,255,.10)'; for (let i = 0; i < 130; i++) c.fillRect(r() * W, horizon + r() * (H - horizon), 26 + r() * 60, 5); }
}
function bricks(c, x, y, w, h, base) {
  c.fillStyle = base; c.fillRect(x, y, w, h);
  c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 3;
  const bh = 34, bw = 92;
  for (let row = 0, yy = y; yy < y + h; row++, yy += bh) {
    c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke();
    for (let xx = x + (row % 2 ? bw / 2 : 0); xx < x + w; xx += bw) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, Math.min(yy + bh, y + h)); c.stroke(); }
  }
}
function house(c, x, y, w, h, wall, roof, label) {
  // dinding depan + sisi kanan perspektif
  poly(c, [[x + w, y + 60], [x + w + 90, y + 10], [x + w + 90, y + h - 40], [x + w, y + h]], shade(wall, -28), OUT, 6);
  bricks(c, x, y + 60, w, h - 60, wall);
  c.strokeStyle = OUT; c.lineWidth = 6; c.strokeRect(x, y + 60, w, h - 60);
  poly(c, [[x - 36, y + 74], [x + w / 2, y - 96], [x + w + 126, y + 26], [x + w + 40, y + 74]], roof, OUT, 7);
  // jendela kaca refleksi
  for (const wx of [x + 44, x + w - 150]) {
    rr(c, wx, y + 150, 106, 150, 10); c.fillStyle = '#bfe6f2'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke();
    poly(c, [[wx + 14, y + 292], [wx + 62, y + 158], [wx + 92, y + 158], [wx + 44, y + 292]], 'rgba(255,255,255,.55)');
    line(c, wx + 53, y + 150, wx + 53, y + 300, OUT, 5);
  }
  rr(c, x + w / 2 - 58, y + h - 250, 116, 250, 12); c.fillStyle = '#7a4a26'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke();
  ell(c, x + w / 2 + 36, y + h - 125, 9, 9, '#ffd94d', OUT, 4);
  if (label) { rr(c, x + 30, y + 84, w - 60, 56, 10); c.fillStyle = '#fff7e0'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 5; c.stroke(); txt(c, label, x + w / 2, y + 113, 34, '#8a3b12'); }
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => clamp(v + amt, 0, 255);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function tree(c, x, y, s, dark) {
  poly(c, [[x - 16 * s, y], [x - 7 * s, y - 190 * s], [x + 9 * s, y - 190 * s], [x + 18 * s, y]], '#6b4423', OUT, 5);
  const cols = dark ? ['#1e5c38', '#27754a', '#2f8a57'] : ['#2e8b57', '#3aa655', '#57b96a'];
  const r = rng(x | 0);
  for (let i = 0; i < 9; i++) ell(c, x + (r() - .5) * 210 * s, y - 250 * s + (r() - .5) * 130 * s, (62 + r() * 46) * s, (52 + r() * 36) * s, cols[i % 3], 'rgba(0,0,0,.25)', 4);
}
function flags(c, t, y = 300) {
  // bendera segitiga warna-warni melengkung (lomba kampung)
  const cols = ['#e63946', '#ffd94d', '#2a9d8f', '#4361ee', '#ff8fab', '#fb8500'];
  for (let row = 0; row < 2; row++) {
    const yy = y + row * 120;
    c.beginPath(); c.moveTo(-20, yy);
    c.quadraticCurveTo(W / 2, yy + 130, W + 20, yy - 10);
    c.strokeStyle = 'rgba(20,16,10,.65)'; c.lineWidth = 4; c.stroke();
    for (let i = 0; i < 13; i++) {
      const u = i / 12, x = lerp(-20, W + 20, u);
      const by = (1 - u) * (1 - u) * yy + 2 * (1 - u) * u * (yy + 130) + u * u * (yy - 10);
      const sway = Math.sin(t * 3 + i * 1.3 + row) * 7;
      poly(c, [[x - 26, by], [x + 26, by + 4], [x + sway, by + 74]], cols[(i + row * 3) % 6], 'rgba(0,0,0,.35)', 3);
    }
  }
}
function warung(c, x, y, w, h, label) {
  poly(c, [[x + w, y + 90], [x + w + 110, y + 30], [x + w + 110, y + h - 30], [x + w, y + h]], '#a9743f', OUT, 6);
  c.fillStyle = '#c98d54'; c.fillRect(x, y + 90, w, h - 90);
  c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 4;
  for (let yy = y + 140; yy < y + h; yy += 52) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke(); }
  c.strokeStyle = OUT; c.lineWidth = 6; c.strokeRect(x, y + 90, w, h - 90);
  // atap seng miring
  poly(c, [[x - 50, y + 110], [x + 30, y - 30], [x + w + 150, y - 30], [x + w + 70, y + 110]], '#8d99ae', OUT, 7);
  c.strokeStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 9; i++) line(c, x + i * (w / 8), y + 104, x + 70 + i * (w / 8), y - 24, 'rgba(0,0,0,.2)', 4);
  // etalase kaca + rak barang warna-warni
  rr(c, x + 36, y + 230, w - 260, 300, 12); c.fillStyle = 'rgba(190,230,242,.85)'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke();
  const r = rng(99); const cols = ['#e63946', '#ffd94d', '#2a9d8f', '#ff8fab', '#fb8500', '#90e0a8'];
  for (let s = 0; s < 3; s++) { const sy = y + 300 + s * 92; line(c, x + 44, sy + 44, x + w - 232, sy + 44, '#7a4a26', 8);
    for (let i = 0; i < 7; i++) { rr(c, x + 58 + i * ((w - 320) / 7), sy - 6 - r() * 14, 44, 52 + r() * 12, 6); c.fillStyle = cols[(i + s * 2) % 6]; c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; c.stroke(); } }
  poly(c, [[x + 70, y + 520], [x + 210, y + 240], [x + 280, y + 240], [x + 140, y + 520]], 'rgba(255,255,255,.35)');
  // pintu + papan nama
  rr(c, x + w - 196, y + 250, 150, h - 250, 10); c.fillStyle = '#5d3a1a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke();
  rr(c, x + 24, y + 128, w - 48, 78, 12); c.fillStyle = '#d90429'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke();
  txt(c, label, x + w / 2, y + 168, 46, '#ffffff');
}
function fence(c, y, col = '#8a5a33') {
  for (let x = -10; x < W + 60; x += 86) { rr(c, x, y, 58, 300, 8); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 4; c.stroke(); poly(c, [[x, y + 4], [x + 29, y - 34], [x + 58, y + 4]], col, 'rgba(0,0,0,.45)', 4); }
  line(c, 0, y + 90, W, y + 90, 'rgba(0,0,0,.35)', 10); line(c, 0, y + 220, W, y + 220, 'rgba(0,0,0,.35)', 10);
}
function lampPost(c, x, y, t, night) {
  line(c, x, y, x, y - 430, '#333', 14); line(c, x, y - 430, x + 90, y - 430, '#333', 12);
  if (night) { const g = c.createRadialGradient(x + 105, y - 405, 8, x + 105, y - 405, 260); g.addColorStop(0, 'rgba(255,214,120,.75)'); g.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(x + 105, y - 405, 260, 0, 7); c.fill(); }
  ell(c, x + 105, y - 405, 30, 36, night ? '#ffe29a' : '#e8e8e8', OUT, 6);
}
export const BACKGROUNDS = ['lapangan', 'warung', 'kandang', 'panggung', 'posronda', 'pasar', 'sekolah', 'dapur', 'jalan'];
function drawBG(c, kind, t) {
  const horizon = H * 0.42;
  if (kind === 'lapangan') {
    sky(c, '#7ec8f7', '#dff4ff'); sunClouds(c, t); tree(c, 90, horizon + 30, 1.15); tree(c, 990, horizon + 10, .95);
    house(c, 300, horizon - 430, 430, 440, '#f2d8a7', '#b5442c', 'BALAI WARGA');
    ground(c, horizon, '#7fbf5a', '#4e8f3a', true); flags(c, t, 250);
  } else if (kind === 'warung') {
    sky(c, '#8fd3f4', '#e8f7ff'); sunClouds(c, t); tree(c, 1005, horizon + 20, 1);
    warung(c, 60, horizon - 560, 800, 590, 'WARUNG MAK ENOK');
    ground(c, horizon, '#cbb59a', '#a98f68', true);
  } else if (kind === 'kandang') {
    sky(c, '#a5ddf5', '#eafaf1'); sunClouds(c, t); tree(c, 120, horizon + 40, 1.25); tree(c, 960, horizon + 30, 1.05);
    house(c, 620, horizon - 380, 360, 390, '#e8c39a', '#8a5a33');
    ground(c, horizon, '#93c46a', '#5d9440', true); fence(c, horizon + 60);
    // tumpukan jerami
    ell(c, 190, horizon + 330, 150, 78, '#e9c46a', OUT, 6); ell(c, 190, horizon + 300, 105, 60, '#f4d58a', 'rgba(0,0,0,.3)', 4);
  } else if (kind === 'panggung') {
    sky(c, '#6fb7ef', '#d8f0ff'); sunClouds(c, t);
    house(c, 40, horizon - 400, 340, 410, '#f6e3ba', '#c1443c'); house(c, 700, horizon - 400, 340, 410, '#d9ecf7', '#4361ee');
    ground(c, horizon, '#86c15e', '#528c3c', true); flags(c, t, 210);
    // panggung kayu + backdrop
    rr(c, 190, horizon - 330, 700, 330, 14); c.fillStyle = '#fdf6e3'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke();
    txt(c, 'LOMBA 17-AN', 540, horizon - 255, 64, '#d90429');
    txt(c, 'KAMPUNG SUKAMAJU', 540, horizon - 180, 40, '#4361ee');
    poly(c, [[150, horizon + 190], [930, horizon + 190], [1010, horizon + 330], [70, horizon + 330]], '#a9743f', OUT, 7);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 4;
    for (let i = 0; i < 8; i++) line(c, 190 + i * 100, horizon + 196, 150 + i * 112, horizon + 324, 'rgba(0,0,0,.25)', 4);
  } else if (kind === 'posronda') {
    sky(c, '#16224d', '#31457e'); sunClouds(c, t, true);
    house(c, 640, horizon - 390, 360, 400, '#cbb59a', '#5d3a1a');
    ground(c, horizon, '#3d5a45', '#24382c', true); lampPost(c, 130, horizon + 260, t, true);
    // pos ronda
    for (const px of [300, 700]) line(c, px, horizon + 300, px, horizon - 190, '#7a4a26', 22);
    poly(c, [[230, horizon - 180], [500, horizon - 330], [790, horizon - 180], [700, horizon - 130], [320, horizon - 130]], '#b5442c', OUT, 7);
    rr(c, 300, horizon + 60, 420, 46, 10); c.fillStyle = '#a9743f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke();
    rr(c, 380, horizon - 120, 260, 90, 10); c.fillStyle = '#fff7e0'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 5; c.stroke();
    txt(c, 'POS RONDA', 510, horizon - 75, 42, '#8a3b12');
  } else if (kind === 'pasar') {
    sky(c, '#8fd3f4', '#fff3d6'); sunClouds(c, t);
    warung(c, -160, horizon - 520, 640, 550, 'TOKO BERKAH'); warung(c, 600, horizon - 520, 640, 550, 'SAYUR SEGAR');
    ground(c, horizon, '#d8c49a', '#b39b6d', true); flags(c, t, 300);
  } else if (kind === 'sekolah') {
    sky(c, '#7ec8f7', '#dff4ff'); sunClouds(c, t); tree(c, 95, horizon + 30, 1.1);
    house(c, 230, horizon - 480, 620, 490, '#fdf0d5', '#c1443c', 'SEKOLAH DASAR');
    ground(c, horizon, '#b9b3a4', '#8f887a', true);
    line(c, 540, horizon + 330, 540, horizon - 260, '#555', 10);
    poly(c, [[540, horizon - 260], [660, horizon - 232 + Math.sin(t * 4) * 6], [540, horizon - 196]], '#e63946', OUT, 5);
    poly(c, [[540, horizon - 196], [660, horizon - 168 + Math.sin(t * 4 + 1) * 6], [540, horizon - 132]], '#ffffff', OUT, 5);
  } else if (kind === 'dapur') {
    c.fillStyle = '#f3e2c7'; c.fillRect(0, 0, W, H);
    bricks(c, 0, 0, W, 760, '#e8d3ae');
    rr(c, 90, 180, 330, 360, 14); c.fillStyle = '#bfe6f2'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke();
    line(c, 255, 180, 255, 540, OUT, 6); line(c, 90, 360, 420, 360, OUT, 6);
    ell(c, 170, 270, 44, 44, '#ffd94d', null); tree(c, 340, 545, .55);
    ground(c, 1180, '#c98d54', '#96683a', true);
    rr(c, 560, 700, 460, 480, 16); c.fillStyle = '#7fb3c8'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke();
    for (const [px, py] of [[650, 790], [800, 770], [930, 800]]) { ell(c, px, py, 52, 52, '#dfe7ea', OUT, 6); ell(c, px, py, 30, 30, '#aebfc6', null); }
  } else { // jalan kampung
    sky(c, '#8fd3f4', '#e8f7ff'); sunClouds(c, t); tree(c, 80, horizon + 60, 1.2); tree(c, 1000, horizon + 40, 1.1);
    house(c, 90, horizon - 410, 360, 420, '#f2d8a7', '#b5442c'); house(c, 640, horizon - 410, 360, 420, '#d9ecf7', '#2a9d8f');
    ground(c, horizon, '#9a958c', '#6f6a62', true);
    c.strokeStyle = '#fff3b0'; c.lineWidth = 16; c.setLineDash([70, 60]);
    c.beginPath(); c.moveTo(540, horizon + 10); c.lineTo(540, H); c.stroke(); c.setLineDash([]);
    lampPost(c, 180, horizon + 300, t, false);
  }
  // vignette ringan
  const v = c.createRadialGradient(W / 2, H / 2, H * .32, W / 2, H / 2, H * .72);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.20)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

/* ================= TOKOH CUT-OUT =================
   Kepala 38-48% tinggi tokoh, outline 7-10px, rambut glossy highlight putih.
   Dua rig: 'stik' (lengan/kaki stik, tangan bulat) & 'berisi' (lengan tebal,
   celana bidang, sepatu oval, bayangan elips kontak lantai). Jangan dicampur. */
export const EXPRESSIONS = ['netral', 'senyum', 'gigi', 'kaget', 'marah', 'sedih', 'curiga', 'malu', 'lelah', 'tertawa', 'sakit', 'bangga'];
export const POSES = ['pasif', 'pinggang', 'menunjuk', 'kaget', 'pegang2', 'miringkan', 'angkat', 'kertas', 'menulis', 'tendang', 'duduk', 'belakang', 'bahu', 'jalan', 'lari', 'jatuh', 'tepuk', 'garuk', 'peluk'];
// sudut lengan [kiri bahu, kiri siku, kanan bahu, kanan siku] derajat; 0 = ke bawah, + = keluar/atas
const POSE_ARM = {
  pasif: [14, 8, 14, 8], pinggang: [58, 96, 58, 96], menunjuk: [14, 8, 96, 4],
  kaget: [138, 10, 138, 10], pegang2: [52, 38, 52, 38], miringkan: [30, 20, 84, 46],
  angkat: [150, 6, 150, 6], kertas: [48, 52, 48, 52], menulis: [20, 30, 44, 74],
  tendang: [70, 20, 40, 30], duduk: [26, 40, 26, 40], belakang: [14, 8, 14, 8],
  bahu: [14, 8, 14, 8], jalan: [26, 14, 26, 14], lari: [64, 80, 64, 80],
  jatuh: [120, 30, 30, 60], tepuk: [72, 58, 72, 58], garuk: [14, 8, 168, 118], peluk: [66, 88, 66, 88],
};
function arm(c, sx, sy, len, angDeg, elbowDeg, side, thick, sleeve, skin, hand) {
  const a = (angDeg * Math.PI) / 180;
  const ex = sx + Math.sin(a) * side * len * .55, ey = sy + Math.cos(a) * len * .55;
  const a2 = ((angDeg - elbowDeg) * Math.PI) / 180;
  const hx = ex + Math.sin(a2) * side * len * .5, hy = ey + Math.cos(a2) * len * .5;
  line(c, sx, sy, ex, ey, OUT, thick + 9); line(c, sx, sy, ex, ey, sleeve, thick);
  line(c, ex, ey, hx, hy, OUT, thick * .82 + 9); line(c, ex, ey, hx, hy, skin, thick * .82);
  // tangan sprite
  if (hand === 'tunjuk') { ell(c, hx, hy, thick * .62, thick * .62, skin, OUT, 6); line(c, hx, hy, hx + side * thick * 1.5, hy - thick * .5, OUT, thick * .5); line(c, hx, hy, hx + side * thick * 1.5, hy - thick * .5, skin, thick * .34); }
  else if (hand === 'telapak') { ell(c, hx, hy, thick * .78, thick * .92, skin, OUT, 6); for (let i = -1; i <= 1; i++) line(c, hx + i * thick * .34, hy - thick * .7, hx + i * thick * .44, hy - thick * 1.35, skin, thick * .3); }
  else ell(c, hx, hy, thick * .66, thick * .66, skin, OUT, 6);
  return [hx, hy];
}
function face(c, x, y, r, expr, mouthPhase, skin) {
  const ey = y - r * .08, ex = r * .36;
  const brow = (side, kind) => {
    c.strokeStyle = OUT; c.lineWidth = r * .085; c.lineCap = 'round'; c.beginPath();
    const bx = x + side * ex, by = ey - r * .34;
    if (kind === 'V') { c.moveTo(bx - side * r * .24, by - r * .13); c.lineTo(bx + side * r * .22, by + r * .1); }
    else if (kind === 'naik') { c.moveTo(bx - r * .22, by + r * .05); c.quadraticCurveTo(bx, by - r * .2, bx + r * .22, by + r * .05); }
    else if (kind === 'miring') { c.moveTo(bx - side * r * .22, by + r * .1); c.lineTo(bx + side * r * .22, by - r * .12); }
    else { c.moveTo(bx - r * .22, by); c.lineTo(bx + r * .22, by); }
    c.stroke();
  };
  const eye = (side, kind) => {
    const px = x + side * ex;
    if (kind === 'lengkung') { c.strokeStyle = OUT; c.lineWidth = r * .08; c.lineCap = 'round'; c.beginPath(); c.arc(px, ey + r * .04, r * .17, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    else if (kind === 'setengah') { ell(c, px, ey, r * .15, r * .16, '#fff', OUT, 5); ell(c, px, ey + r * .04, r * .07, r * .08, OUT, null); line(c, px - r * .17, ey - r * .1, px + r * .17, ey - r * .1, OUT, r * .09); }
    else if (kind === 'besar') { ell(c, px, ey, r * .19, r * .24, '#fff', OUT, 5); ell(c, px, ey + r * .03, r * .075, r * .1, OUT, null); ell(c, px + r * .03, ey - r * .04, r * .028, r * .028, '#fff', null); }
    else if (kind === 'sipit') line(c, px - r * .16, ey, px + r * .16, ey - r * .05, OUT, r * .08);
    else if (kind === 'x') { line(c, px - r * .13, ey - r * .13, px + r * .13, ey + r * .13, OUT, r * .08); line(c, px + r * .13, ey - r * .13, px - r * .13, ey + r * .13, OUT, r * .08); }
    else ell(c, px, ey, r * .085, r * .13, OUT, null);
  };
  const mouth = kind => {
    const my = y + r * .42;
    c.strokeStyle = OUT; c.fillStyle = '#7c2d12'; c.lineWidth = r * .07; c.lineCap = 'round';
    if (kind === 'garis') line(c, x - r * .2, my, x + r * .2, my, OUT, r * .07);
    else if (kind === 'senyum') { c.beginPath(); c.arc(x, my - r * .12, r * .3, Math.PI * .18, Math.PI * .82); c.stroke(); }
    else if (kind === 'gigi') { rr(c, x - r * .34, my - r * .14, r * .68, r * .34, r * .12); c.fillStyle = '#fff'; c.fill(); c.stroke(); line(c, x - r * .34, my + r * .03, x + r * .34, my + r * .03, OUT, r * .045); for (const dx of [-.17, 0, .17]) line(c, x + dx * r, my - r * .14, x + dx * r, my + r * .2, OUT, r * .04); }
    else if (kind === 'O') ell(c, x, my, r * .16, r * .21, '#7c2d12', OUT, 5);
    else if (kind === 'Obesar') { ell(c, x, my + r * .04, r * .3, r * .36, '#7c2d12', OUT, 6); ell(c, x, my + r * .22, r * .17, r * .12, '#e56b6f', null); }
    else if (kind === 'lidah') { c.beginPath(); c.arc(x, my - r * .1, r * .28, Math.PI * .15, Math.PI * .85); c.stroke(); ell(c, x + r * .08, my + r * .2, r * .14, r * .18, '#e56b6f', OUT, 5); }
    else if (kind === 'cemberut') { c.beginPath(); c.arc(x, my + r * .24, r * .26, Math.PI * 1.18, Math.PI * 1.82); c.stroke(); }
    else if (kind === 'miring') line(c, x - r * .22, my + r * .06, x + r * .24, my - r * .1, OUT, r * .07);
    else if (kind === 'teriak') { rr(c, x - r * .3, my - r * .16, r * .6, r * .42, r * .14); c.fill(); c.stroke(); rr(c, x - r * .3, my - r * .16, r * .6, r * .16, r * .08); c.fillStyle = '#fff'; c.fill(); }
  };
  const talkMouths = ['O', 'senyum', 'garis', 'Obesar'];
  const M = {
    netral: ['titik', 'datar', 'garis'], senyum: ['lengkung', 'naik', 'senyum'],
    gigi: ['lengkung', 'naik', 'gigi'], kaget: ['besar', 'naik', 'O'],
    marah: ['sipit', 'V', 'teriak'], sedih: ['setengah', 'miring', 'cemberut'],
    curiga: ['sipit', 'miring', 'miring'], malu: ['setengah', 'naik', 'senyum'],
    lelah: ['setengah', 'datar', 'garis'], tertawa: ['lengkung', 'naik', 'Obesar'],
    sakit: ['x', 'miring', 'lidah'], bangga: ['setengah', 'naik', 'gigi'],
  }[expr] || ['titik', 'datar', 'garis'];
  eye(-1, M[0]); eye(1, M[0]); brow(-1, M[1]); brow(1, M[1]);
  mouth(mouthPhase >= 0 ? talkMouths[mouthPhase % 4] : M[2]);
  if (expr === 'malu') { ell(c, x - r * .58, y + r * .3, r * .2, r * .12, 'rgba(255,120,150,.55)', null); ell(c, x + r * .58, y + r * .3, r * .2, r * .12, 'rgba(255,120,150,.55)', null); }
  // hidung titik kecil
  ell(c, x, y + r * .16, r * .045, r * .045, 'rgba(0,0,0,.35)', null);
}
function hair(c, x, y, r, style, col = '#1c1712') {
  c.fillStyle = col; c.strokeStyle = OUT; c.lineWidth = 7; c.lineJoin = 'round';
  const gloss = (pts, w = 13) => { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.quadraticCurveTo(p[0], p[1], p[2], p[3]) : c.moveTo(p[0], p[1])); c.stroke(); c.strokeStyle = OUT; };
  if (style === 'hijab') {
    c.beginPath(); c.ellipse(x, y + r * .12, r * 1.12, r * 1.28, 0, 0, 7); c.fill(); c.stroke();
    ell(c, x, y, r * .86, r * .94, null, OUT, 6);
    gloss([[x - r * .8, y - r * .55, x - r * .3, y - r * 1.05]], 15);
    return;
  }
  if (style === 'peci') {
    poly(c, [[x - r * .82, y - r * .52], [x - r * .7, y - r * 1.12], [x + r * .7, y - r * 1.12], [x + r * .82, y - r * .52]], '#22252d', OUT, 7);
    gloss([[x - r * .5, y - r * .98, x + r * .1, y - r * 1.04]], 11);
    return;
  }
  if (style === 'botak') { gloss([[x - r * .55, y - r * .72, x - r * .05, y - r * .95]], 12); return; }
  c.beginPath();
  if (style === 'spiky') {
    const pts = [[-0.95, -0.25], [-0.85, -0.85], [-0.5, -0.6], [-0.38, -1.18], [-0.05, -0.78], [0.22, -1.22], [0.42, -0.72], [0.78, -1.0], [0.82, -0.45], [0.97, -0.3], [0.9, 0.12], [0.55, -0.28], [0.1, -0.42], [-0.4, -0.3], [-0.82, 0.05]];
    pts.forEach((p, i) => i ? c.lineTo(x + p[0] * r, y + p[1] * r) : c.moveTo(x + p[0] * r, y + p[1] * r));
  } else if (style === 'bun') {
    c.ellipse(x, y - r * .42, r * 1.02, r * .72, 0, Math.PI, 0);
    c.quadraticCurveTo(x + r * .6, y - r * .18, x, y - r * .3);
    c.quadraticCurveTo(x - r * .6, y - r * .18, x - r * 1.02, y - r * .42);
    c.closePath(); c.fill(); c.stroke();
    ell(c, x, y - r * 1.18, r * .42, r * .4, col, OUT, 7);
    gloss([[x - r * .62, y - r * .78, x - r * .1, y - r * 1.0]], 13);
    return;
  } else if (style === 'keriting') {
    for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; ell(c, x + Math.cos(a) * r * .82, y - r * .34 + Math.sin(a) * r * .62, r * .34, r * .32, col, OUT, 5); }
    gloss([[x - r * .6, y - r * .92, x - r * .15, y - r * 1.08]], 11);
    return;
  } else { // belah / poni bidang besar
    c.ellipse(x, y - r * .4, r * 1.03, r * .74, 0, Math.PI, 0);
    c.quadraticCurveTo(x + r * .55, y - r * .1, x + r * .12, y - r * .34);
    c.quadraticCurveTo(x - r * .35, y - r * .52, x - r * 1.03, y - r * .4);
    c.closePath();
  }
  c.fill(); c.stroke();
  gloss([[x - r * .66, y - r * .8, x - r * .12, y - r * 1.02], [x + r * .18, y - r * .94, x + r * .55, y - r * .78]], 13);
}
// ch: {x,y (kaki), s skala tinggi tokoh px, rig, skin, hair, hairCol, shirt, accent, pants, expr, pose, flip, talk, sweat, tilt}
function drawChar(c, ch, t, sceneT) {
  const s = ch.s || 620, x = ch.x, y = ch.y;
  const bob = Math.sin(t * 2.6 + x * .01) * 5;
  const enter = easeOutBack(clamp(sceneT / .45, 0, 1));
  const headR = s * .215; // diameter kepala ~43% tinggi
  const hipY = y - s * .34 + bob, shoulderY = y - s * .62 + bob, headY = shoulderY - headR * .92;
  const flip = ch.flip ? -1 : 1;
  c.save();
  c.translate(x, y); c.scale(flip * (0.92 + 0.08 * enter), enter); c.translate(-x, -y);
  if (ch.tilt) { c.translate(x, hipY); c.rotate(ch.tilt); c.translate(-x, -hipY); }
  // bayangan kontak
  ell(c, x, y + 12, s * .3, s * .045, 'rgba(0,0,0,.28)', null);
  const pose = ch.pose || 'pasif';
  const armSpec = POSE_ARM[pose] || POSE_ARM.pasif;
  const swing = pose === 'jalan' || pose === 'lari' ? Math.sin(t * (pose === 'lari' ? 11 : 7) + x) * (pose === 'lari' ? 38 : 22) : 0;
  const armIn = easeOutBack(clamp((sceneT - .08) / .5, 0, 1));
  const thick = ch.rig === 'berisi' ? s * .052 : s * .021;
  const handKind = pose === 'menunjuk' ? 'tunjuk' : (pose === 'kaget' || pose === 'angkat' ? 'telapak' : 'bulat');
  // kaki
  const legSwing = pose === 'jalan' || pose === 'lari' ? Math.sin(t * (pose === 'lari' ? 11 : 7) + x) * s * .11 : 0;
  if (pose !== 'duduk' && pose !== 'belakang') {
    if (ch.rig === 'berisi') {
      for (const side of [-1, 1]) {
        const fx = x + side * s * .11 + (side < 0 ? legSwing : -legSwing);
        const kick = pose === 'tendang' && side > 0;
        poly(c, [[x + side * s * .045, hipY], [x + side * s * .16, hipY], [kick ? x + s * .42 : fx + s * .055, kick ? hipY - s * .2 : y - s * .045], [kick ? x + s * .34 : fx - s * .055, kick ? hipY - s * .1 : y - s * .045]], ch.pants || '#3b4a6b', OUT, 7);
        ell(c, kick ? x + s * .46 : fx + s * .02, kick ? hipY - s * .22 : y - s * .02, s * .085, s * .038, ch.shoe || '#e63946', OUT, 6);
      }
    } else {
      for (const side of [-1, 1]) {
        const fx = x + side * s * .12 + (side < 0 ? legSwing : -legSwing);
        const kick = pose === 'tendang' && side > 0;
        line(c, x + side * s * .05, hipY, kick ? x + s * .4 : fx, kick ? hipY - s * .18 : y - s * .03, OUT, thick + 8);
        line(c, x + side * s * .05, hipY, kick ? x + s * .4 : fx, kick ? hipY - s * .18 : y - s * .03, ch.pants || '#3b4a6b', thick);
        ell(c, kick ? x + s * .44 : fx + s * .025, kick ? hipY - s * .2 : y - s * .018, s * .07, s * .032, ch.shoe || '#222', OUT, 5);
      }
    }
  }
  // torso oval
  const torsoW = ch.rig === 'berisi' ? s * .34 : s * .27;
  c.beginPath(); c.ellipse(x, (shoulderY + hipY) / 2 + s * .02, torsoW / 2, (hipY - shoulderY) / 2 + s * .05, 0, 0, 7);
  c.fillStyle = ch.shirt || '#2a9d8f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke();
  if (ch.accent) { c.save(); c.clip(); c.fillStyle = ch.accent; c.fillRect(x - torsoW / 2, shoulderY + s * .1, torsoW, s * .07); c.restore(); }
  if (ch.sarung) { poly(c, [[x - torsoW * .52, hipY - s * .06], [x + torsoW * .52, hipY - s * .06], [x + torsoW * .44, y - s * .02], [x - torsoW * .44, y - s * .02]], ch.sarung, OUT, 7);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; for (let i = -2; i <= 2; i++) line(c, x + i * torsoW * .18, hipY - s * .05, x + i * torsoW * .16, y - s * .03, 'rgba(255,255,255,.35)', 5); }
  // lengan (di belakang kepala, di depan torso untuk pose pegang)
  const shL = [x - torsoW * .46, shoulderY + s * .05], shR = [x + torsoW * .46, shoulderY + s * .05];
  const aL = armSpec[0] * armIn + swing, aR = armSpec[2] * armIn - swing;
  const handL = arm(c, shL[0], shL[1], s * .34, aL, armSpec[1], -1, thick, ch.shirt || '#2a9d8f', ch.skin || '#f2c79b', 'bulat');
  const handR = arm(c, shR[0], shR[1], s * .34, aR, armSpec[3], 1, thick, ch.shirt || '#2a9d8f', ch.skin || '#f2c79b', handKind);
  // kepala
  ell(c, x - headR * .98, headY + headR * .1, headR * .2, headR * .26, ch.skin || '#f2c79b', OUT, 6);
  ell(c, x + headR * .98, headY + headR * .1, headR * .2, headR * .26, ch.skin || '#f2c79b', OUT, 6);
  ell(c, x, headY, headR, headR * 1.04, ch.skin || '#f2c79b', OUT, 8);
  if (ch.hair === 'hijab') { hair(c, x, headY, headR, 'hijab', ch.hairCol || '#ff8fab'); ell(c, x, headY, headR*.86, headR*.94, ch.skin || '#f2c79b', OUT, 6); face(c, x, headY, headR * .88, ch.expr || 'netral', ch.talk ? Math.floor(t * 9) % 4 : -1); }
  else {
    hair(c, x, headY, headR, ch.hair || 'belah', ch.hairCol || '#1c1712');
    if (pose !== 'belakang') face(c, x, headY, headR, ch.expr || 'netral', ch.talk ? Math.floor(t * 9) % 4 : -1);
    if (ch.kumis) { c.strokeStyle = OUT; c.lineWidth = headR * .11; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - headR * .34, headY + headR * .34); c.quadraticCurveTo(x, headY + headR * .46, x + headR * .34, headY + headR * .34); c.stroke(); }
    if (ch.kacamata) { ell(c, x - headR * .36, headY - headR * .08, headR * .27, headR * .27, 'rgba(255,255,255,.18)', OUT, 6); ell(c, x + headR * .36, headY - headR * .08, headR * .27, headR * .27, 'rgba(255,255,255,.18)', OUT, 6); line(c, x - headR * .09, headY - headR * .1, x + headR * .09, headY - headR * .1, OUT, 6); }
  }
  if (ch.sweat) for (const [dx, dy, ph] of [[-1.15, -.5, 0], [1.18, -.2, 1.4]]) {
    const yy = headY + headR * dy + ((t * 60 + ph * 40) % 46);
    poly(c, [[x + dx * headR, yy - 26], [x + dx * headR - 15, yy + 8], [x + dx * headR + 15, yy + 8]], '#57b6e8', OUT, 4);
    ell(c, x + dx * headR, yy + 10, 15, 13, '#57b6e8', OUT, 4);
  }
  c.restore();
  return { handL, handR, head: [x, headY], headR };
}

/* ================= PROPERTI ORISINAL ================= */
export const PROPS = ['meja', 'kursi', 'papan', 'wadah', 'kertas', 'amplop', 'bola', 'kerupuk', 'kambing', 'ayam', 'kucing', 'motor', 'piala', 'payung', 'sapu', 'ember', 'karung', 'bendera', 'mic', 'gerobak'];
function drawProp(c, p, t) {
  const { x, y, s = 1 } = p;
  c.save(); c.translate(x, y); c.scale((p.flip ? -1 : 1) * s, s); if (p.rot) c.rotate(p.rot);
  const bob = Math.sin(t * 3 + x) * 4;
  switch (p.kind) {
    case 'meja': {
      poly(c, [[-330, -150], [330, -150], [410, 40], [-410, 40]], '#b57e46', OUT, 8);
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 5;
      for (let i = -3; i <= 3; i++) line(c, i * 95, -146, i * 118, 34, 'rgba(0,0,0,.28)', 5);
      poly(c, [[-410, 40], [410, 40], [410, 130], [-410, 130]], '#8a5a33', OUT, 8);
      for (const lx of [-350, 350]) { rr(c, lx - 26, 130, 52, 190, 8); c.fillStyle = '#6f4525'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); }
      break; }
    case 'kursi': {
      rr(c, -95, -300, 190, 210, 18); c.fillStyle = p.col || '#2a9d8f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke();
      rr(c, -115, -95, 230, 46, 14); c.fillStyle = shade(p.col || '#2a9d8f', -30); c.fill(); c.stroke();
      for (const lx of [-88, 88]) line(c, lx, -50, lx, 130, OUT, 16);
      break; }
    case 'papan': {
      for (const lx of [-170, 170]) line(c, lx, 0, lx, -330, '#7a4a26', 20);
      rr(c, -250, -560, 500, 300, 16); c.fillStyle = '#fff7e0'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 9; c.stroke();
      txt(c, p.label || 'PENGUMUMAN', 0, -492, 46, '#d90429');
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 7; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-200, -420 + i * 62); c.lineTo(200 - i * 55, -420 + i * 62); c.stroke(); }
      break; }
    case 'wadah': { // toples/wadah bertutup generik
      rr(c, -105, -230, 210, 230, 30); c.fillStyle = 'rgba(200,235,245,.8)'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke();
      ell(c, 0, -70, 78, 52, p.col || '#f4a261', 'rgba(0,0,0,.35)', 5);
      rr(c, -118, -292, 236, 66, 20); c.fillStyle = '#d90429'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke();
      rr(c, -72, -168, 144, 62, 10); c.fillStyle = '#fff7e0'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 5; c.stroke();
      txt(c, p.label || 'ISI', 0, -136, 34, '#8a3b12');
      poly(c, [[-80, -20], [-30, -220], [6, -220], [-44, -20]], 'rgba(255,255,255,.5)');
      break; }
    case 'kertas': {
      c.rotate(Math.sin(t * 2 + x) * .05);
      rr(c, -95, -130, 190, 260, 8); c.fillStyle = '#fffdf4'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke();
      txt(c, p.label || 'SURAT', 0, -82, 36, '#d90429');
      c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 6; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-68, -30 + i * 42); c.lineTo(68 - i * 18, -30 + i * 42); c.stroke(); }
      break; }
    case 'amplop': {
      rr(c, -150, -95, 300, 190, 12); c.fillStyle = '#ffd94d'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke();
      poly(c, [[-150, -95], [0, 25], [150, -95]], '#f4b942', OUT, 7);
      txt(c, p.label || 'HADIAH', 0, 58, 38, '#8a3b12');
      break; }
    case 'bola': {
      const by = -Math.abs(Math.sin(t * 4.2 + x)) * 90;
      ell(c, 0, 8, 86, 18, 'rgba(0,0,0,.25)', null);
      ell(c, 0, by - 80, 82, 82, '#ffffff', OUT, 8);
      poly(c, [[-28, by - 108], [28, by - 108], [44, by - 62], [0, by - 34], [-44, by - 62]], '#22252d', OUT, 5);
      break; }
    case 'kerupuk': { // kerupuk gantung lomba
      line(c, 0, -560, 0, -190 + bob, OUT, 6);
      c.save(); c.translate(0, -120 + bob); c.rotate(Math.sin(t * 2.4 + x) * .14);
      ell(c, 0, 0, 96, 86, '#fdf3d8', OUT, 8);
      const r = rng(5); c.fillStyle = 'rgba(217,164,65,.5)';
      for (let i = 0; i < 16; i++) { c.beginPath(); c.arc((r() - .5) * 140, (r() - .5) * 120, 7 + r() * 12, 0, 7); c.fill(); }
      c.restore(); break; }
    case 'kambing': {
      const chew = Math.sin(t * 9) * 6, headDip = p.makan ? Math.sin(t * 2.2) * .3 + .35 : Math.sin(t * 1.6) * .07;
      ell(c, 0, 6, 190, 26, 'rgba(0,0,0,.28)', null);
      for (const lx of [-118, -70, 86, 132]) { line(c, lx, -120, lx, -8, OUT, 30); line(c, lx, -120, lx, -8, '#e8e2d4', 20); ell(c, lx + 6, -6, 24, 13, '#4a3b2c', OUT, 5); }
      ell(c, 0, -185, 205, 118, '#f4efe2', OUT, 9);
      ell(c, -60, -215, 72, 52, '#d9cdb2', 'rgba(0,0,0,.3)', 5); ell(c, 84, -150, 56, 42, '#d9cdb2', 'rgba(0,0,0,.3)', 5);
      line(c, -205, -230, -258, -168 + Math.sin(t * 6) * 16, OUT, 26); line(c, -205, -230, -258, -168 + Math.sin(t * 6) * 16, '#e8e2d4', 17);
      c.save(); c.translate(185, -262); c.rotate(headDip);
      ell(c, 42, 26, 92, 66, '#f4efe2', OUT, 8);
      poly(c, [[-6, -22], [-58, -96], [-6, -104], [26, -36]], '#cbb59a', OUT, 6);
      poly(c, [[52, -30], [66, -118], [104, -96], [84, -26]], '#cbb59a', OUT, 6);
      ell(c, -28, 6, 44, 20, '#e5d9c2', OUT, 6); ell(c, 96, 2, 40, 18, '#e5d9c2', OUT, 6);
      ell(c, 118, 48 + chew * .4, 40, 30, '#e9dfca', OUT, 6);
      ell(c, 52, 6, 13, 17, OUT, null); ell(c, 56, 0, 4.5, 4.5, '#fff', null);
      ell(c, 132, 40, 8, 6, '#8a6d4f', null);
      poly(c, [[86, 74], [112, 74], [99, 128 + chew]], '#d9cdb2', OUT, 5);
      c.restore();
      if (p.kalung) { c.strokeStyle = '#d90429'; c.lineWidth = 17; c.beginPath(); c.arc(168, -238, 58, .4, 2.4); c.stroke(); ell(c, 196, -178, 19, 19, '#ffd94d', OUT, 5); }
      break; }
    case 'ayam': {
      const peck = Math.max(0, Math.sin(t * 5 + x)) * .5;
      ell(c, 0, 4, 86, 15, 'rgba(0,0,0,.25)', null);
      for (const lx of [-26, 26]) line(c, lx, -52, lx, -4, '#fb8500', 9);
      ell(c, 0, -96, 92, 66, '#ffffff', OUT, 8);
      poly(c, [[-78, -128], [-150, -196], [-128, -104], [-168, -140], [-96, -76]], '#e63946', OUT, 6);
      c.save(); c.translate(72, -148); c.rotate(peck);
      ell(c, 22, -16, 40, 38, '#fff', OUT, 7);
      poly(c, [[56, -22], [96, -8], [56, 6]], '#fb8500', OUT, 5);
      ell(c, 12, -52, 17, 22, '#e63946', OUT, 5); ell(c, 36, -56, 15, 20, '#e63946', OUT, 5);
      ell(c, 30, -22, 7, 9, OUT, null);
      c.restore(); break; }
    case 'kucing': {
      ell(c, 0, 4, 110, 17, 'rgba(0,0,0,.25)', null);
      ell(c, 0, -72, 112, 62, p.col || '#f4a261', OUT, 8);
      c.beginPath(); c.moveTo(-104, -96); c.quadraticCurveTo(-190, -170 + Math.sin(t * 3.4) * 22, -150, -238);
      c.strokeStyle = OUT; c.lineWidth = 34; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = p.col || '#f4a261'; c.lineWidth = 24; c.stroke();
      ell(c, 104, -128, 62, 56, p.col || '#f4a261', OUT, 8);
      poly(c, [[62, -168], [70, -226], [104, -182]], p.col || '#f4a261', OUT, 6);
      poly(c, [[116, -182], [148, -226], [152, -162]], p.col || '#f4a261', OUT, 6);
      ell(c, 86, -132, 8, 12, OUT, null); ell(c, 126, -132, 8, 12, OUT, null);
      poly(c, [[100, -112], [114, -112], [107, -100]], '#e56b6f', OUT, 4);
      break; }
    case 'motor': {
      ell(c, 0, 6, 300, 30, 'rgba(0,0,0,.3)', null);
      for (const wx of [-205, 215]) { ell(c, wx, -86, 86, 86, '#22252d', OUT, 8); ell(c, wx, -86, 42, 42, '#cfd8dc', OUT, 6); }
      poly(c, [[-215, -96], [-90, -238], [90, -238], [205, -110], [120, -84], [-60, -120]], p.col || '#d90429', OUT, 9);
      rr(c, -190, -292, 250, 52, 24); c.fillStyle = '#22252d'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke();
      line(c, 150, -230, 216, -360, OUT, 20); line(c, 216, -360, 150, -382, OUT, 17);
      ell(c, 196, -268, 34, 30, '#ffe29a', OUT, 7);
      break; }
    case 'piala': {
      poly(c, [[-86, -300], [86, -300], [64, -140], [-64, -140]], '#ffd94d', OUT, 8);
      c.strokeStyle = '#e0a800'; c.lineWidth = 26;
      c.beginPath(); c.arc(-104, -238, 46, Math.PI * .5, Math.PI * 1.55); c.stroke();
      c.beginPath(); c.arc(104, -238, 46, -Math.PI * .55, Math.PI * .5); c.stroke();
      rr(c, -26, -140, 52, 74, 8); c.fillStyle = '#e0a800'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke();
      rr(c, -96, -66, 192, 66, 10); c.fillStyle = '#7a4a26'; c.fill(); c.stroke();
      txt(c, '1', 0, -222, 84, '#b57e00');
      break; }
    case 'payung': {
      c.beginPath(); c.arc(0, -330, 270, Math.PI, 0); c.closePath();
      c.fillStyle = p.col || '#e63946'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 9; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 8;
      for (const a of [-.66, -.33, 0, .33, .66]) { c.beginPath(); c.moveTo(0, -600); c.quadraticCurveTo(Math.sin(a * 1.5) * 200, -470, Math.sin(a * 1.57) * 268, -330); c.stroke(); }
      line(c, 0, -600, 0, -40, OUT, 13);
      c.beginPath(); c.arc(34, -40, 34, Math.PI, 0, true); c.strokeStyle = OUT; c.lineWidth = 13; c.stroke();
      break; }
    case 'sapu': {
      line(c, 60, -520, -30, -120, '#a9743f', 20);
      poly(c, [[-96, -150], [36, -150], [78, 0], [-138, 0]], '#e9c46a', OUT, 8);
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 5;
      for (let i = 0; i < 7; i++) line(c, -80 + i * 18, -140, -116 + i * 32, -6, 'rgba(0,0,0,.3)', 5);
      break; }
    case 'ember': {
      poly(c, [[-110, -220], [110, -220], [86, 0], [-86, 0]], p.col || '#4361ee', OUT, 8);
      ell(c, 0, -220, 110, 26, shade(p.col || '#4361ee', 36), OUT, 7);
      c.beginPath(); c.arc(0, -224, 104, Math.PI, 0); c.strokeStyle = OUT; c.lineWidth = 10; c.stroke();
      break; }
    case 'karung': {
      ell(c, 0, -130, 150, 142, '#d9c39a', OUT, 9);
      poly(c, [[-56, -252], [56, -252], [30, -316], [-30, -316]], '#c9ae7e', OUT, 7);
      line(c, -58, -246, 58, -246, '#8a3b12', 13);
      txt(c, p.label || 'BERAS', 0, -130, 44, '#8a3b12');
      break; }
    case 'bendera': {
      line(c, 0, 0, 0, -560, '#8a5a33', 16);
      const wv = Math.sin(t * 5 + x) * 12;
      poly(c, [[0, -560], [230, -522 + wv], [0, -448]], '#e63946', OUT, 6);
      poly(c, [[0, -448], [230, -410 + wv], [0, -336]], '#ffffff', OUT, 6);
      break; }
    case 'mic': {
      line(c, -30, 40, 44, -190, '#22252d', 34);
      ell(c, 62, -248, 66, 78, '#3a3f4a', OUT, 8);
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 5;
      for (let i = -2; i <= 2; i++) line(c, 62 + i * 24, -316, 62 + i * 24, -182, 'rgba(255,255,255,.4)', 5);
      break; }
    case 'gerobak': {
      ell(c, 0, 6, 320, 28, 'rgba(0,0,0,.28)', null);
      rr(c, -310, -380, 620, 300, 18); c.fillStyle = '#a9743f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 9; c.stroke();
      rr(c, -310, -520, 620, 150, 18); c.fillStyle = 'rgba(190,230,242,.75)'; c.fill(); c.stroke();
      const r = rng(3); const cols = ['#e63946', '#ffd94d', '#2a9d8f', '#ff8fab'];
      for (let i = 0; i < 8; i++) { rr(c, -280 + i * 72, -452 - r() * 30, 56, 66, 8); c.fillStyle = cols[i % 4]; c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 4; c.stroke(); }
      poly(c, [[-350, -540], [0, -680], [350, -540]], '#d90429', OUT, 8);
      for (const wx of [-210, 210]) { ell(c, wx, -62, 62, 62, '#22252d', OUT, 8); ell(c, wx, -62, 28, 28, '#cfd8dc', OUT, 5); }
      txt(c, p.label || 'JAJANAN', 0, -240, 52, '#fff7e0');
      break; }
  }
  c.restore();
}

/* ================= SUBTITLE KARAOKE =================
   Sans extra-bold, stroke hitam, kata aktif kuning, maks 3 kata, pop scale.
   Zona aman y 62-72%, hindari kanan 18% & bawah 22%. */
function drawSubtitle(c, words, sceneT, dur) {
  if (!words || !words.length) return;
  const per = dur / words.length;
  const idx = clamp(Math.floor(sceneT / per), 0, words.length - 1);
  const groupStart = Math.floor(idx / 3) * 3;
  const group = words.slice(groupStart, groupStart + 3);
  const active = idx - groupStart;
  const pop = 1 + Math.max(0, .16 - (sceneT - idx * per) * 1.4);
  c.save(); c.translate(W * .46, H * .675); c.scale(pop, pop);
  let fs = 66; c.font = `800 ${fs}px "DejaVu Sans", sans-serif`; c.textBaseline = 'middle';
  let widths = group.map(w => c.measureText(w.toUpperCase()).width);
  const rawTotal = widths.reduce((a,b)=>a+b,0) + (group.length-1)*26;
  if (rawTotal > 840) { fs = Math.floor(66*840/rawTotal); c.font = `800 ${fs}px "DejaVu Sans", sans-serif`; widths = group.map(w => c.measureText(w.toUpperCase()).width); }
  const total = widths.reduce((a, b) => a + b, 0) + (group.length - 1) * 26;
  let x = -total / 2;
  group.forEach((w, i) => {
    c.textAlign = 'left'; c.strokeStyle = OUT; c.lineWidth = 15; c.lineJoin = 'round';
    c.strokeText(w.toUpperCase(), x, 0);
    c.fillStyle = i === active ? '#ffd94d' : '#ffffff';
    c.fillText(w.toUpperCase(), x, 0);
    x += widths[i] + 26;
  });
  c.restore();
}

/* ================= SCENE RENDERER =================
   scene: {bg, dur, cam:'wide|medium|close|insert', focus:[x,y], chars:[], propsBack:[], props:[], words:[]}
   Kamera: hard cut antar-scene, push-in 100→112%, punch-in reaksi di scene close. */
export function drawScene(c, scene, tGlobal, sceneT) {
  c.save();
  const cam = scene.cam || 'wide';
  let zoom = 1 + .12 * easeOut(sceneT / Math.max(scene.dur, .1));
  if (cam === 'medium') zoom *= 1.28;
  if (cam === 'close') zoom *= 1.85 * (1 + .1 * easeOutBack(clamp(sceneT / .3, 0, 1)));
  if (cam === 'insert') zoom *= 1.45;
  const [fx, fy] = scene.focus || [W / 2, H * .52];
  c.translate(W / 2, H * .52); c.scale(zoom, zoom); c.translate(-fx, -fy);
  drawBG(c, scene.bg || 'lapangan', tGlobal);
  for (const p of scene.propsBack || []) drawProp(c, p, tGlobal);
  const sorted = [...(scene.chars || [])].sort((a, b) => a.y - b.y);
  for (const ch of sorted) drawChar(c, ch, tGlobal, sceneT);
  for (const p of scene.props || []) drawProp(c, p, tGlobal);
  c.restore();
  drawSubtitle(c, scene.words, sceneT, scene.dur);
}
export function totalDuration(scenes) { return scenes.reduce((a, s) => a + s.dur, 0); }
export function sceneAt(scenes, t) {
  let acc = 0;
  for (const s of scenes) { if (t < acc + s.dur) return [s, t - acc]; acc += s.dur; }
  const last = scenes[scenes.length - 1]; return [last, last.dur - .001];
}
