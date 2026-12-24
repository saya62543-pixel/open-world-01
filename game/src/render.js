// All canvas drawing: terrain, landmarks, characters, vehicles, HUD, minimap and screens.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, TILE, LANDMARKS, ROADS, CONTROLS_HINT } from './config.js';
import { biomeAt, hash2, riverCenterX, routeTo, landmark, dist } from './world.js';

const BIOME_COLORS = {
  grass: ['#7cb45e', '#74ab57'], meadow: ['#93c46a', '#88b961'], forest: ['#5d9450', '#548a48'],
  village: ['#a8bf6d', '#9db464'], hills: ['#8fae62', '#84a259'], mountain: ['#9a958c', '#8f8a81'],
  peak: ['#c9cdd4', '#bcc1ca'], beach: ['#ecd9a0', '#e4cf92'], river: ['#4f9fd8', '#4795cf'],
  lake: ['#57a8d9', '#4e9ed2'], edge: ['#4a7a44', '#426e3d'],
};
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function panel(c, x, y, w, h, fill = 'rgba(24,32,28,0.82)') {
  rr(c, x, y, w, h, 12); c.fillStyle = fill; c.fill();
  c.strokeStyle = 'rgba(255,217,138,0.75)'; c.lineWidth = 2; c.stroke();
}
function text(c, s, x, y, size = 16, color = '#fff8e7', align = 'left', bold = false) {
  c.font = `${bold ? 'bold ' : ''}${size}px Georgia, serif`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillText(s, x + 1, y + 2);
  c.fillStyle = color; c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size, color, lh = size + 5) {
  c.font = `${size}px Georgia, serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + w).width > maxW && line) { text(c, line.trim(), x, yy, size, color); yy += lh; line = ''; }
    line += w + ' ';
  }
  if (line.trim()) text(c, line.trim(), x, yy, size, color);
  return yy + lh;
}

function drawTerrain(c, cam, t) {
  const x0 = Math.max(0, Math.floor(cam.x / TILE) * TILE), y0 = Math.max(0, Math.floor(cam.y / TILE) * TILE);
  for (let y = y0; y < cam.y + VIEW_H + TILE; y += TILE) for (let x = x0; x < cam.x + VIEW_W + TILE; x += TILE) {
    const b = biomeAt(x + TILE / 2, y + TILE / 2);
    const cols = BIOME_COLORS[b] || BIOME_COLORS.grass;
    c.fillStyle = cols[(Math.floor(x / TILE) + Math.floor(y / TILE)) % 2];
    c.fillRect(x - cam.x, y - cam.y, TILE + 1, TILE + 1);
    const h = hash2(x / TILE, y / TILE);
    if (b === 'river' || b === 'lake') {
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.beginPath();
      const wy = y - cam.y + 16 + h * 30 + Math.sin(t / 700 + x / 90) * 3;
      c.moveTo(x - cam.x + 8, wy); c.quadraticCurveTo(x - cam.x + 32, wy - 6, x - cam.x + 56, wy); c.stroke();
    } else if (h > 0.72 && b !== 'mountain' && b !== 'peak') {
      c.fillStyle = h > 0.9 ? '#ffd7e8' : '#fff3a6';
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x - cam.x + 10 + hash2(x + i, y) * 44, y - cam.y + 10 + hash2(x, y + i) * 44, 2.6, 0, 7); c.fill(); }
    } else if (h < 0.2 && (b === 'grass' || b === 'meadow' || b === 'forest')) {
      c.strokeStyle = 'rgba(46,94,40,0.55)'; c.lineWidth = 2;
      for (let i = 0; i < 5; i++) { const gx = x - cam.x + 8 + hash2(x + i * 3, y) * 48, gy = y - cam.y + 44; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + 3, gy - 11); c.stroke(); }
    }
  }
  // Dirt roads
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const road of ROADS) {
    for (const [w, col] of [[34, 'rgba(196,164,110,0.85)'], [24, 'rgba(219,189,132,0.9)']]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      road.forEach(([x, y], i) => i ? c.lineTo(x - cam.x, y - cam.y) : c.moveTo(x - cam.x, y - cam.y));
      c.stroke();
    }
  }
  // Bridge over the river on the village road
  const bx = riverCenterX(1120), by = 1120;
  c.fillStyle = '#8a6238'; c.fillRect(bx - 130 - cam.x, by - 26 - cam.y, 260, 52);
  c.fillStyle = '#a67c48';
  for (let i = 0; i < 10; i++) c.fillRect(bx - 124 + i * 26 - cam.x, by - 22 - cam.y, 18, 44);
  c.fillStyle = '#6e4c28'; c.fillRect(bx - 130 - cam.x, by - 32 - cam.y, 260, 8); c.fillRect(bx - 130 - cam.x, by + 24 - cam.y, 260, 8);
  // Crop fields near the village
  for (const [fx, fy] of [[430, 1450], [1080, 1620], [350, 1080]]) {
    c.fillStyle = '#c9a94e'; c.fillRect(fx - cam.x, fy - cam.y, 230, 130);
    c.strokeStyle = 'rgba(140,105,40,0.7)'; c.lineWidth = 3;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(fx - cam.x, fy + i * 22 - cam.y); c.lineTo(fx + 230 - cam.x, fy + i * 22 - cam.y); c.stroke(); }
  }
}

function drawTree(c, x, y, s, pine, tone) {
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(x + 8 * s, y + 6 * s, 26 * s, 9 * s, 0, 0, 7); c.fill();
  c.fillStyle = '#6e4c28'; c.fillRect(x - 4 * s, y - 16 * s, 8 * s, 20 * s);
  if (pine) {
    const greens = ['#2e6b3e', '#35794a', '#2a5f38'];
    for (let i = 0; i < 3; i++) {
      c.fillStyle = greens[(i + Math.floor(tone * 3)) % 3]; c.beginPath();
      const w = (34 - i * 8) * s, top = y - (78 - i * 22) * s, bot = y - (18 + i * 18) * s;
      c.moveTo(x - w, bot); c.lineTo(x, top); c.lineTo(x + w, bot); c.closePath(); c.fill();
    }
  } else {
    const cols = tone > 0.75 ? ['#d98a3d', '#e8a34e', '#c97a2e'] : ['#4c8a3f', '#5da34c', '#3f7a35'];
    for (const [dx, dy, r, col] of [[-18, -34, 24, cols[2]], [18, -36, 25, cols[0]], [0, -54, 30, cols[1]], [-6, -40, 22, cols[0]]]) {
      c.fillStyle = col; c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill();
    }
    if (tone > 0.55) { c.fillStyle = '#e84a4a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + (hash2(x, i) - 0.5) * 52 * s, y - (30 + hash2(y, i) * 34) * s, 3.4 * s, 0, 7); c.fill(); } }
  }
}
function drawHouse(c, h, cam, t) {
  const x = h.x - cam.x, y = h.y - cam.y;
  c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(x + 6, y + h.h / 2 + 8, h.w / 2 + 8, 12, 0, 0, 7); c.fill();
  c.fillStyle = '#f2e3c2'; c.fillRect(x - h.w / 2, y - h.h / 2, h.w, h.h);
  c.fillStyle = '#e2cf9f'; c.fillRect(x - h.w / 2, y + h.h / 2 - 10, h.w, 10);
  c.fillStyle = h.roof; c.beginPath();
  c.moveTo(x - h.w / 2 - 12, y - h.h / 2 + 4); c.lineTo(x, y - h.h / 2 - 42); c.lineTo(x + h.w / 2 + 12, y - h.h / 2 + 4); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.moveTo(x, y - h.h / 2 - 42); c.lineTo(x + h.w / 2 + 12, y - h.h / 2 + 4); c.lineTo(x, y - h.h / 2 + 4); c.closePath(); c.fill();
  c.fillStyle = '#6e4c28'; c.fillRect(x - 11, y + 2, 22, h.h / 2 - 2);
  const glow = 0.75 + Math.sin(t / 300 + h.x) * 0.2;
  c.fillStyle = `rgba(255,205,110,${glow})`;
  c.fillRect(x - h.w / 2 + 12, y - 12, 17, 17); c.fillRect(x + h.w / 2 - 29, y - 12, 17, 17);
  c.strokeStyle = '#6e4c28'; c.lineWidth = 2; c.strokeRect(x - h.w / 2 + 12, y - 12, 17, 17); c.strokeRect(x + h.w / 2 - 29, y - 12, 17, 17);
  c.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + h.w / 4 + Math.sin(t / 900 + i) * 5, y - h.h / 2 - 48 - i * 13 - (t / 60 + i * 7) % 10, 6 + i * 2.5, 0, 7); c.fill(); }
}
function drawLandmarkArt(c, l, cam, t, lit) {
  const x = l.x - cam.x, y = l.y - cam.y;
  if (x < -260 || y < -300 || x > VIEW_W + 260 || y > VIEW_H + 260) return;
  if (l.id === 'windmill') {
    c.fillStyle = '#e8dcc0'; c.beginPath(); c.moveTo(x - 34, y + 60); c.lineTo(x - 20, y - 70); c.lineTo(x + 20, y - 70); c.lineTo(x + 34, y + 60); c.closePath(); c.fill();
    c.fillStyle = '#b5533c'; c.beginPath(); c.moveTo(x - 28, y - 68); c.lineTo(x, y - 104); c.lineTo(x + 28, y - 68); c.closePath(); c.fill();
    c.save(); c.translate(x, y - 62); c.rotate(t / 2600);
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillStyle = '#f7ecd2'; c.fillRect(4, -9, 86, 18); c.strokeStyle = '#8a6238'; c.strokeRect(4, -9, 86, 18); }
    c.restore();
    c.fillStyle = '#6e4c28'; c.fillRect(x - 12, y + 18, 24, 42);
  } else if (l.id === 'peak') {
    for (const [dx, s, col] of [[-150, 1.1, '#8f8a81'], [140, 0.95, '#98938a'], [0, 1.45, '#a39d94']]) {
      c.fillStyle = col; c.beginPath(); c.moveTo(x + dx - 150 * s, y + 130 * s); c.lineTo(x + dx, y - 170 * s); c.lineTo(x + dx + 150 * s, y + 130 * s); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x + dx - 52 * s, y - 66 * s); c.lineTo(x + dx, y - 170 * s); c.lineTo(x + dx + 52 * s, y - 66 * s);
      c.lineTo(x + dx + 20 * s, y - 84 * s); c.lineTo(x + dx, y - 62 * s); c.lineTo(x + dx - 22 * s, y - 86 * s); c.closePath(); c.fill();
    }
    // Summit beacon
    c.fillStyle = '#5a4632'; c.fillRect(x - 5, y - 268, 10, 44);
    const g = c.createRadialGradient(x, y - 282, 2, x, y - 282, lit ? 90 : 34);
    g.addColorStop(0, lit ? 'rgba(255,190,80,0.95)' : 'rgba(255,220,150,0.7)'); g.addColorStop(1, 'rgba(255,170,60,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y - 282, lit ? 90 : 34, 0, 7); c.fill();
    c.fillStyle = '#ffb84d'; c.beginPath(); c.arc(x, y - 282, lit ? 15 : 9, 0, 7); c.fill();
  } else if (l.id === 'lake') {
    c.fillStyle = '#cfc4ae'; c.fillRect(x - 44, y - 6, 88, 14);
    for (const dx of [-34, 34]) { c.fillStyle = '#b8ab90'; c.fillRect(x + dx - 7, y - 74, 14, 72); }
    c.fillStyle = '#8a6fc9'; c.beginPath(); c.moveTo(x - 56, y - 72); c.lineTo(x, y - 112); c.lineTo(x + 56, y - 72); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.28)';
    for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x - 120 + i * 80 + Math.sin(t / 1400 + i) * 16, y + 70 + i * 22, 74, 13, 0, 0, 7); c.fill(); }
  } else if (l.id === 'dock') {
    c.fillStyle = '#8a6238'; c.fillRect(x - 30, y - 20, 190, 44);
    c.fillStyle = '#a67c48'; for (let i = 0; i < 7; i++) c.fillRect(x - 24 + i * 27, y - 16, 19, 36);
    for (const dx of [0, 70, 145]) { c.fillStyle = '#6e4c28'; c.fillRect(x + dx, y + 20, 10, 34); }
    c.strokeStyle = '#5a4632'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 60, y - 90); c.lineTo(x - 60, y + 30); c.stroke();
    c.fillStyle = '#3a6ea5'; c.beginPath(); c.moveTo(x - 60, y - 90); c.lineTo(x - 6, y - 72); c.lineTo(x - 60, y - 54); c.closePath(); c.fill();
  } else if (l.id === 'arch') {
    c.fillStyle = '#a89c84';
    c.fillRect(x - 86, y - 90, 34, 130); c.fillRect(x + 52, y - 90, 34, 130);
    c.beginPath(); c.arc(x, y - 88, 86, Math.PI, 0); c.lineTo(x + 52, y - 88); c.arc(x, y - 88, 52, 0, Math.PI, true); c.closePath(); c.fill();
    c.fillStyle = '#5da34c'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(x - 70 + i * 23, y - 150 - Math.sin(i) * 14, 13, 0, 7); c.fill(); }
  } else if (l.id === 'beach') {
    for (const dx of [-90, 60, 150]) {
      c.strokeStyle = '#8a6238'; c.lineWidth = 8; c.beginPath(); c.moveTo(x + dx, y + 40); c.quadraticCurveTo(x + dx + 14, y - 40, x + dx + 34, y - 86); c.stroke();
      c.strokeStyle = '#3f9e57'; c.lineWidth = 6;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; c.beginPath(); c.moveTo(x + dx + 34, y - 86); c.quadraticCurveTo(x + dx + 34 + Math.cos(a) * 42, y - 86 + Math.sin(a) * 26 - 12, x + dx + 34 + Math.cos(a) * 66, y - 86 + Math.sin(a) * 40 + 16); c.stroke(); }
    }
    c.fillStyle = '#e86a92'; c.beginPath(); c.moveTo(x - 10, y + 66); c.lineTo(x + 42, y + 6); c.lineTo(x + 94, y + 66); c.closePath(); c.fill();
    c.fillStyle = '#fff3d6'; c.beginPath(); c.moveTo(x + 42, y + 6); c.lineTo(x + 68, y + 66); c.lineTo(x + 16, y + 66); c.closePath(); c.fill();
  } else if (l.id === 'pinewood') {
    for (const dx of [-70, 46]) {
      c.fillStyle = '#c97a2e'; c.beginPath(); c.moveTo(x + dx - 46, y + 42); c.lineTo(x + dx, y - 52); c.lineTo(x + dx + 46, y + 42); c.closePath(); c.fill();
      c.fillStyle = '#5a3418'; c.beginPath(); c.moveTo(x + dx - 15, y + 42); c.lineTo(x + dx, y - 8); c.lineTo(x + dx + 15, y + 42); c.closePath(); c.fill();
    }
    c.fillStyle = '#8a6238'; for (let i = 0; i < 4; i++) c.fillRect(x - 24 + (i % 2) * 8, y + 34 + Math.floor(i / 2) * 12, 52, 10);
    const g = c.createRadialGradient(x, y + 26, 2, x, y + 26, 58);
    g.addColorStop(0, 'rgba(255,170,70,0.9)'); g.addColorStop(1, 'rgba(255,140,50,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y + 26, 58, 0, 7); c.fill();
    c.fillStyle = '#ff9a3d'; c.beginPath(); c.moveTo(x - 11, y + 38); c.quadraticCurveTo(x, y - 2 - Math.sin(t / 160) * 5, x + 11, y + 38); c.closePath(); c.fill();
  }
  // Lantern post + name sign at every landmark
  const sx = x + 66, sy = y + 56;
  c.fillStyle = '#5a4632'; c.fillRect(sx - 3, sy - 58, 6, 62);
  const lg = c.createRadialGradient(sx, sy - 68, 2, sx, sy - 68, lit ? 52 : 30);
  lg.addColorStop(0, lit ? 'rgba(255,200,100,0.95)' : 'rgba(255,220,150,0.65)'); lg.addColorStop(1, 'rgba(255,180,80,0)');
  c.fillStyle = lg; c.beginPath(); c.arc(sx, sy - 68, lit ? 52 : 30, 0, 7); c.fill();
  c.fillStyle = '#ffcf7a'; rr(c, sx - 9, sy - 80, 18, 24, 5); c.fill(); c.strokeStyle = '#5a4632'; c.lineWidth = 2; c.stroke();
  c.font = 'bold 17px Georgia, serif';
  const w = c.measureText(l.name).width + 26;
  panel(c, x - w / 2, y - 168, w, 32, 'rgba(24,32,28,0.72)');
  text(c, `${l.icon} ${l.name}`, x, y - 151, 17, l.color, 'center', true);
}

export function drawPerson(c, x, y, color, hat, angle, walkPhase, isPlayer, t) {
  c.save(); c.translate(x, y); c.scale(1.35, 1.35); c.translate(-x, -y);
  const bob = Math.abs(Math.sin(walkPhase)) * 3;
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, y + 20, 17, 6, 0, 0, 7); c.fill();
  const fx = Math.cos(angle), fy = Math.sin(angle);
  c.strokeStyle = '#3a3a4a'; c.lineWidth = 6; c.lineCap = 'round';
  const swing = Math.sin(walkPhase) * 8;
  c.beginPath(); c.moveTo(x, y + 6 - bob); c.lineTo(x - fx * 4 + swing * 0.5, y + 20); c.stroke();
  c.beginPath(); c.moveTo(x, y + 6 - bob); c.lineTo(x - fx * 4 - swing * 0.5, y + 20); c.stroke();
  c.fillStyle = color; c.beginPath();
  c.moveTo(x - 13, y + 12 - bob); c.quadraticCurveTo(x - 15, y - 16 - bob, x, y - 20 - bob);
  c.quadraticCurveTo(x + 15, y - 16 - bob, x + 13, y + 12 - bob); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x - 13, y - 2 - bob, 26, 5);
  c.fillStyle = '#f2c79b'; c.beginPath(); c.arc(x + fx * 2, y - 28 - bob, 10.5, 0, 7); c.fill();
  c.fillStyle = hat; c.beginPath(); c.ellipse(x + fx * 2, y - 34 - bob, 15, 5.5, 0, 0, 7); c.fill();
  c.fillRect(x + fx * 2 - 8, y - 45 - bob, 16, 12);
  if (isPlayer) {
    const lx = x + fx * 20 + 6, ly = y - 4 - bob + Math.sin(t / 240) * 2;
    const g = c.createRadialGradient(lx, ly, 2, lx, ly, 46);
    g.addColorStop(0, 'rgba(255,205,110,0.9)'); g.addColorStop(1, 'rgba(255,180,80,0)');
    c.fillStyle = g; c.beginPath(); c.arc(lx, ly, 46, 0, 7); c.fill();
    c.fillStyle = '#ffcf7a'; rr(c, lx - 7, ly - 9, 14, 18, 4); c.fill(); c.strokeStyle = '#5a4632'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#ffd98a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 12, 24 + Math.sin(t / 400) * 2, 0, 7); c.stroke();
  }
  c.restore();
}

function drawVehicle(c, v, cam, t, mounted) {
  const x = v.x - cam.x, y = v.y - cam.y;
  c.save(); c.translate(x, y); c.rotate(v.angle);
  c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(0, 14, 52, 13, 0, 0, 7); c.fill();
  if (v.kind === 'cart') {
    c.fillStyle = '#8a6238'; rr(c, -58, -24, 62, 48, 7); c.fill();
    c.fillStyle = '#a67c48'; for (let i = 0; i < 4; i++) c.fillRect(-54, -20 + i * 12, 54, 7);
    c.fillStyle = '#e8b64c'; c.beginPath(); c.ellipse(-28, -6, 24, 15, 0, 0, 7); c.fill();
    c.fillStyle = '#ffcf7a'; rr(c, -44, -34, 15, 19, 4); c.fill(); c.strokeStyle = '#5a4632'; c.strokeRect(-44, -34, 15, 19);
    for (const wy of [-30, 30]) {
      c.fillStyle = '#5a4632'; c.beginPath(); c.arc(-30, wy, 16, 0, 7); c.fill();
      c.strokeStyle = '#d9b36c'; c.lineWidth = 3;
      for (let i = 0; i < 4; i++) { const a = t / 300 + i * Math.PI / 2; c.beginPath(); c.moveTo(-30, wy); c.lineTo(-30 + Math.cos(a) * 14, wy + Math.sin(a) * 14); c.stroke(); }
    }
    // Horse
    c.fillStyle = '#7a4a2a'; c.beginPath(); c.ellipse(34, 0, 34, 16, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(66, -8, 17, 10, -0.5, 0, 7); c.fill();
    c.fillStyle = '#4a2c16'; c.beginPath(); c.ellipse(52, -14, 16, 7, -0.6, 0, 7); c.fill();
    c.strokeStyle = '#5a3418'; c.lineWidth = 6; c.lineCap = 'round';
    const gallop = mounted ? Math.sin(t / 110) * 10 : 0;
    for (const [lx, ph] of [[16, 0], [24, 3], [46, 3], [54, 0]]) { c.beginPath(); c.moveTo(lx, 10); c.lineTo(lx + gallop * Math.cos(ph), 30); c.stroke(); }
    c.strokeStyle = '#3a2410'; c.lineWidth = 5; c.beginPath(); c.moveTo(2, -4); c.quadraticCurveTo(-12, 8, -8, 24); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(70, -12, 3, 0, 7); c.fill();
  } else if (v.kind === 'boat') {
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-52, 0); c.quadraticCurveTo(-96, -16, -128, -6); c.stroke();
    c.beginPath(); c.moveTo(-52, 0); c.quadraticCurveTo(-96, 16, -128, 6); c.stroke();
    c.fillStyle = '#7a4a2a'; c.beginPath();
    c.moveTo(-56, -20); c.lineTo(38, -20); c.quadraticCurveTo(72, 0, 38, 20); c.lineTo(-56, 20); c.quadraticCurveTo(-68, 0, -56, -20); c.closePath(); c.fill();
    c.fillStyle = '#a67c48'; c.beginPath(); c.moveTo(-48, -13); c.lineTo(34, -13); c.quadraticCurveTo(56, 0, 34, 13); c.lineTo(-48, 13); c.closePath(); c.fill();
    c.strokeStyle = '#5a4632'; c.lineWidth = 5; c.beginPath(); c.moveTo(2, 0); c.lineTo(2, -4); c.stroke();
    c.fillStyle = '#f7ecd2'; c.beginPath(); c.moveTo(6, -4); c.lineTo(6, -72); c.quadraticCurveTo(44, -38, 6, -4); c.closePath(); c.fill();
    c.fillStyle = '#e86a92'; c.beginPath(); c.moveTo(-2, -4); c.lineTo(-2, -58); c.quadraticCurveTo(-34, -32, -2, -4); c.closePath(); c.fill();
    c.fillStyle = '#ffcf7a'; rr(c, 40, -9, 14, 18, 4); c.fill(); c.strokeStyle = '#5a4632'; c.lineWidth = 2; c.stroke();
  } else {
    c.strokeStyle = '#20344d'; c.lineWidth = 4;
    for (const wx of [-30, 30]) { c.beginPath(); c.arc(wx, 12, 17, 0, 7); c.stroke(); }
    c.strokeStyle = '#c9a227'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-30, 12); c.lineTo(-4, -14); c.lineTo(26, -12); c.lineTo(30, 12); c.moveTo(-4, -14); c.lineTo(2, 12); c.lineTo(-30, 12); c.stroke();
    c.strokeStyle = '#20344d'; c.lineWidth = 4; c.beginPath(); c.moveTo(26, -12); c.lineTo(34, -24); c.moveTo(24, -24); c.lineTo(42, -24); c.stroke();
    c.fillStyle = '#6e4c28'; c.fillRect(-14, -20, 18, 6);
    c.fillStyle = '#b5533c'; rr(c, -44, -26, 20, 16, 3); c.fill();
  }
  c.restore();
  if (!mounted) text(c, v.name, x, y - 58, 14, '#ffe9b8', 'center', true);
}

function drawRoute(c, state, cam) {
  const target = landmark(state.questTargetId);
  if (!target) return;
  const pts = routeTo(state.player.x, state.player.y, target);
  c.save(); c.setLineDash([14, 12]); c.lineDashOffset = -state.t / 40;
  c.strokeStyle = 'rgba(90,52,24,0.85)'; c.lineWidth = 9; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x - cam.x, y - cam.y) : c.moveTo(x - cam.x, y - cam.y)); c.stroke();
  c.strokeStyle = 'rgba(255,240,190,0.98)'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x - cam.x, y - cam.y) : c.moveTo(x - cam.x, y - cam.y)); c.stroke();
  c.strokeStyle = 'rgba(217,119,43,0.9)'; c.lineWidth = 2.5; c.stroke(); c.restore();
  const tx = target.x - cam.x, ty = target.y - cam.y;
  const pulse = 26 + Math.sin(state.t / 260) * 6;
  c.strokeStyle = '#ffd98a'; c.lineWidth = 4; c.beginPath(); c.arc(tx, ty - 30, pulse, 0, 7); c.stroke();
  c.fillStyle = '#d9772b'; c.beginPath();
  c.moveTo(tx, ty - 96 - Math.abs(Math.sin(state.t / 300)) * 10); c.lineTo(tx - 14, ty - 122 - Math.abs(Math.sin(state.t / 300)) * 10);
  c.lineTo(tx + 14, ty - 122 - Math.abs(Math.sin(state.t / 300)) * 10); c.closePath(); c.fill();
}

function drawMinimap(c, state) {
  const mx = VIEW_W - 348, my = 18, mw = 330, mh = 242;
  panel(c, mx - 6, my - 6, mw + 12, mh + 40);
  text(c, '🗺  EMBERFALL VALE MAP', mx + mw / 2, my + 13, 16, '#ffd98a', 'center', true);
  const sx = (x) => mx + x / WORLD_W * mw, sy = (y) => my + 26 + y / WORLD_H * (mh - 26);
  c.save(); rr(c, mx, my + 26, mw, mh - 26, 8); c.clip();
  c.fillStyle = '#6fa856'; c.fillRect(mx, my + 26, mw, mh - 26);
  c.fillStyle = '#4c8a3f'; c.fillRect(mx, my + 26, mw * 0.44, mh * 0.4);
  c.fillStyle = '#ecd9a0'; c.fillRect(mx, sy(2240), mw, mh);
  c.fillStyle = '#9a958c'; c.beginPath(); c.arc(sx(2920), sy(420), 42, 0, 7); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(sx(2920), sy(420), 18, 0, 7); c.fill();
  c.strokeStyle = '#4f9fd8'; c.lineWidth = 13; c.beginPath();
  for (let y = 0; y <= 2250; y += 120) { const px = sx(riverCenterX(y)), py = sy(y); y ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.stroke();
  c.fillStyle = '#57a8d9'; c.beginPath(); c.arc(sx(2480), sy(1660), 32, 0, 7); c.fill();
  c.strokeStyle = 'rgba(219,189,132,0.9)'; c.lineWidth = 3;
  for (const road of ROADS) { c.beginPath(); road.forEach(([x, y], i) => i ? c.lineTo(sx(x), sy(y)) : c.moveTo(sx(x), sy(y))); c.stroke(); }
  // Dashed quest route on the map
  const target = landmark(state.questTargetId);
  if (target) {
    const pts = routeTo(state.player.x, state.player.y, target);
    c.save(); c.setLineDash([7, 6]); c.lineDashOffset = -state.t / 50;
    c.strokeStyle = '#fff3c4'; c.lineWidth = 4; c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(sx(x), sy(y)) : c.moveTo(sx(x), sy(y))); c.stroke();
    c.strokeStyle = '#d9772b'; c.lineWidth = 2; c.stroke(); c.restore();
  }
  for (const l of LANDMARKS) {
    c.fillStyle = state.lit.has(l.id) ? '#ffd98a' : '#fff8e7';
    c.beginPath(); c.arc(sx(l.x), sy(l.y), target && l.id === target.id ? 7 : 4.5, 0, 7); c.fill();
    c.strokeStyle = '#5a4632'; c.lineWidth = 1.5; c.stroke();
  }
  for (const v of state.vehicles) { c.fillStyle = '#20344d'; c.fillRect(sx(v.x) - 3, sy(v.y) - 3, 6, 6); }
  // Player arrow
  const px = sx(state.player.x), py = sy(state.player.y);
  c.save(); c.translate(px, py); c.rotate(state.player.angle);
  c.fillStyle = '#e84a4a'; c.beginPath(); c.moveTo(11, 0); c.lineTo(-8, -7); c.lineTo(-4, 0); c.lineTo(-8, 7); c.closePath(); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); c.restore();
  c.restore();
  // Landmark labels (short, readable)
  const short = { village: 'Village', windmill: 'Windmill', pinewood: 'Pinewood', dock: 'Dock', lake: 'Mist Lake', beach: 'Beach', peak: 'Sunspire', arch: 'Arch' };
  for (const l of LANDMARKS) text(c, short[l.id], sx(l.x) + (l.id === 'peak' ? -22 : l.id === 'windmill' ? 14 : 0), sy(l.y) - 11, 11.5, '#ffffff', 'center', true);
  if (target) text(c, `Route → ${target.name}`, mx + mw / 2, my + mh + 18, 14, '#ffe9b8', 'center', true);
}

function drawQuestPanel(c, state) {
  const q = state.quest;
  panel(c, 18, 18, 372, q ? 148 : 92);
  text(c, '✦ LANTERN COURIER — QUEST', 36, 40, 16, '#ffd98a', 'left', true);
  if (!q) { text(c, 'Every lantern in the vale is lit!', 36, 74, 17, '#fff8e7', 'left', true); return; }
  text(c, `${state.questIndex + 1}/6 · ${q.title}`, 36, 66, 19, '#ffffff', 'left', true);
  wrap(c, q.text, 36, 92, 338, 15, '#f2e8d0', 20);
  const target = landmark(q.to);
  const d = Math.round(dist(state.player.x, state.player.y, target.x, target.y) / 10);
  text(c, `➤ ${target.name} · ${d} m away`, 36, 148, 15, '#9fe8a8', 'left', true);
}

function drawStatusBar(c, state) {
  panel(c, 18, VIEW_H - 96, 372, 78);
  const p = state.player;
  text(c, '❤', 38, VIEW_H - 72, 17, '#ff8a8a', 'center', true);
  rr(c, 56, VIEW_H - 82, 150, 17, 8); c.fillStyle = 'rgba(255,255,255,0.2)'; c.fill();
  rr(c, 56, VIEW_H - 82, 150 * Math.max(0, p.health) / 100, 17, 8); c.fillStyle = '#e84a4a'; c.fill();
  text(c, `${Math.ceil(p.health)}`, 216, VIEW_H - 72, 15, '#ffffff', 'left', true);
  text(c, '⚡', 38, VIEW_H - 42, 16, '#ffe9b8', 'center', true);
  rr(c, 56, VIEW_H - 52, 150, 15, 8); c.fillStyle = 'rgba(255,255,255,0.2)'; c.fill();
  rr(c, 56, VIEW_H - 52, 150 * p.stamina / 100, 15, 8); c.fillStyle = '#e8b64c'; c.fill();
  text(c, `🪙 ${p.coins}   🍎 ${p.apples}   🏮 ${state.lit.size}/8`, 238, VIEW_H - 57, 16, '#fff8e7', 'left', true);
  text(c, state.mounted ? `Riding: ${state.mounted.name} (E to step off)` : 'On foot — find a cart, bicycle or boat', 238, VIEW_H - 34, 13.5, '#cfe8c0');
}

function drawCompass(c, state) {
  const cx = VIEW_W / 2, cy = 34;
  panel(c, cx - 150, 14, 300, 42, 'rgba(24,32,28,0.72)');
  const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  const idx = ((Math.round(state.player.angle / (Math.PI / 4)) % 8) + 8) % 8;
  text(c, `◈  ${dirs[(idx + 6) % 8]}   ·   ${dirs[idx]}   ·   ${dirs[(idx + 2) % 8]}  ◈`, cx, cy, 17, '#ffe9b8', 'center', true);
  const hours = Math.floor(state.dayTime * 24), mins = Math.floor((state.dayTime * 24 % 1) * 60);
  text(c, `${state.dayTime > 0.28 && state.dayTime < 0.78 ? '☀' : '☾'} ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}${state.raining ? '  🌧 rain' : ''}`, cx, cy + 34, 14, '#cfe8ff', 'center', true);
}

export function drawGame(c, state) {
  const cam = state.camera;
  drawTerrain(c, cam, state.t);
  drawRoute(c, state, cam);
  for (const h of state.houses) if (Math.abs(h.x - state.player.x) < 900 && Math.abs(h.y - state.player.y) < 700) drawHouse(c, h, cam, state.t);
  for (const l of LANDMARKS) drawLandmarkArt(c, l, cam, state.t, state.lit.has(l.id));
  // Pickups
  for (const pk of state.pickups) {
    if (pk.taken || Math.abs(pk.x - state.player.x) > 820 || Math.abs(pk.y - state.player.y) > 620) continue;
    const x = pk.x - cam.x, y = pk.y - cam.y + Math.sin(state.t / 380 + pk.bob) * 3;
    if (pk.kind === 'coin') {
      c.fillStyle = '#ffd23d'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill();
      c.strokeStyle = '#c99612'; c.lineWidth = 2.5; c.stroke();
      text(c, '¢', x, y + 1, 12, '#8a6408', 'center', true);
    } else {
      c.fillStyle = '#e84a4a'; c.beginPath(); c.arc(x - 4, y + 2, 8, 0, 7); c.arc(x + 4, y + 2, 8, 0, 7); c.fill();
      c.strokeStyle = '#5a3418'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + 3, y - 12); c.stroke();
      c.fillStyle = '#4c8a3f'; c.beginPath(); c.ellipse(x + 8, y - 10, 6, 3.4, -0.6, 0, 7); c.fill();
    }
  }
  const sortedTrees = state.trees.filter((tr) => Math.abs(tr.x - state.player.x) < 860 && Math.abs(tr.y - state.player.y) < 660)
    .sort((a, b) => a.y - b.y);
  for (const tr of sortedTrees) if (tr.y < state.player.y + 30) drawTree(c, tr.x - cam.x, tr.y - cam.y, tr.s, tr.pine, tr.tone);
  for (const v of state.vehicles) drawVehicle(c, v, cam, state.t, state.mounted === v);
  for (const n of state.npcs) {
    drawPerson(c, n.x - cam.x, n.y - cam.y, n.color, n.hat, n.angle, 0, false, state.t);
    text(c, n.name, n.x - cam.x, n.y - cam.y - 62, 13.5, '#fff8e7', 'center', true);
    if (dist(n.x, n.y, state.player.x, state.player.y) < 130) text(c, '💬 E', n.x - cam.x + 30, n.y - cam.y - 40, 15, '#ffe9b8', 'center', true);
  }
  // Bees
  for (const b of state.bees) {
    const x = b.x - cam.x, y = b.y - cam.y + Math.sin(state.t / 90 + b.phase) * 4;
    c.fillStyle = '#ffd23d'; c.beginPath(); c.ellipse(x, y, 9, 7, 0, 0, 7); c.fill();
    c.fillStyle = '#20344d'; c.fillRect(x - 3, y - 7, 4, 14); c.fillRect(x + 3, y - 6, 3, 12);
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(x - 2, y - 10, 8, 4, -0.5, 0, 7); c.fill();
  }
  const p = state.player;
  if (state.mounted) drawPerson(c, p.x - cam.x, p.y - cam.y - 16, '#d9772b', '#5a3418', p.angle, 0, true, state.t);
  else drawPerson(c, p.x - cam.x, p.y - cam.y, '#d9772b', '#5a3418', p.angle, p.walkPhase, true, state.t);
  text(c, 'You · Lantern Courier', p.x - cam.x, p.y - cam.y - 78, 14, '#ffe9b8', 'center', true);
  for (const tr of sortedTrees) if (tr.y >= state.player.y + 30) drawTree(c, tr.x - cam.x, tr.y - cam.y, tr.s, tr.pine, tr.tone);
  // Click-to-move marker
  if (state.moveTarget) {
    const x = state.moveTarget.x - cam.x, y = state.moveTarget.y - cam.y;
    c.strokeStyle = '#fff3c4'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 12 + Math.sin(state.t / 200) * 3, 0, 7); c.stroke();
    c.fillStyle = '#d9772b'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill();
  }
  // Day / night tint + vignette
  const night = state.dayTime < 0.3 ? (0.3 - state.dayTime) / 0.3 : state.dayTime > 0.74 ? (state.dayTime - 0.74) / 0.26 : 0;
  if (night > 0) { c.fillStyle = `rgba(18,24,64,${night * 0.42})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
  const dawn = Math.max(0, 1 - Math.abs(state.dayTime - 0.3) / 0.08) + Math.max(0, 1 - Math.abs(state.dayTime - 0.74) / 0.08);
  if (dawn > 0) { c.fillStyle = `rgba(255,150,80,${dawn * 0.13})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (state.raining) {
    c.strokeStyle = 'rgba(190,220,255,0.55)'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (hash2(i, 7) * VIEW_W + state.t * 0.24) % VIEW_W;
      const y = (hash2(i, 13) * VIEW_H + state.t * 0.75) % VIEW_H;
      c.moveTo(x, y); c.lineTo(x - 5, y + 15);
    }
    c.stroke();
  }
  const vg = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.52, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,18,14,0.34)');
  c.fillStyle = vg; c.fillRect(0, 0, VIEW_W, VIEW_H);
  // HUD
  drawQuestPanel(c, state);
  drawMinimap(c, state);
  drawCompass(c, state);
  drawStatusBar(c, state);
  panel(c, VIEW_W / 2 - 238, VIEW_H - 44, 640, 32, 'rgba(24,32,28,0.68)');
  text(c, CONTROLS_HINT, VIEW_W / 2 + 82, VIEW_H - 28, 13.5, '#f2e8d0', 'center');
  if (state.banner && state.t < state.bannerUntil) {
    panel(c, VIEW_W / 2 - 255, 96, 510, 52, 'rgba(90,52,24,0.88)');
    text(c, state.banner, VIEW_W / 2, 122, state.banner.length > 42 ? 16.5 : 20, '#ffe9b8', 'center', true);
  }
  if (state.dialog) {
    panel(c, VIEW_W / 2 - 360, VIEW_H - 196, 720, 104, 'rgba(24,32,28,0.92)');
    text(c, `💬 ${state.dialog.name}`, VIEW_W / 2 - 330, VIEW_H - 168, 18, '#ffd98a', 'left', true);
    wrap(c, state.dialog.line, VIEW_W / 2 - 330, VIEW_H - 136, 660, 17, '#fff8e7', 23);
    text(c, 'E — next', VIEW_W / 2 + 330, VIEW_H - 168, 13, '#9fe8a8', 'right', true);
  }
  if (state.toast && state.t < state.toastUntil) {
    panel(c, VIEW_W / 2 - 270, 176, 540, 42, 'rgba(24,32,28,0.85)');
    text(c, state.toast, VIEW_W / 2, 197, 16.5, '#fff8e7', 'center', true);
  }
}

export function drawTitle(c, state) {
  drawGame(c, state);
  c.fillStyle = 'rgba(14,24,30,0.55)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(c, VIEW_W / 2 - 400, 108, 800, 470, 'rgba(24,32,28,0.9)');
  text(c, '🏮', VIEW_W / 2, 168, 52, '#ffd98a', 'center');
  text(c, 'EMBERFALL VALE', VIEW_W / 2, 228, 58, '#ffe9b8', 'center', true);
  text(c, '— Lantern Courier —', VIEW_W / 2, 274, 28, '#9fe8a8', 'center', true);
  wrap(c, 'An open world of villages, pine forests, a winding river, Mist Lake and the snowy Sunspire. Carry lanterns along the dashed routes, ride the horse cart, bicycle and sailboat, talk to the vale folk, gather coins and apples — and light every landmark.',
    VIEW_W / 2 - 340, 322, 680, 18, '#f2e8d0', 26);
  text(c, 'WASD / Arrows / Click — explore      Shift — sprint      E — talk · ride · deliver', VIEW_W / 2, 452, 17, '#cfe8ff', 'center', true);
  const pulse = 1 + Math.sin(state.t / 320) * 0.04;
  c.save(); c.translate(VIEW_W / 2, 516); c.scale(pulse, pulse);
  rr(c, -170, -30, 340, 60, 16); c.fillStyle = '#d9772b'; c.fill(); c.strokeStyle = '#ffe9b8'; c.lineWidth = 3; c.stroke();
  text(c, '▶  START DELIVERING', 0, 1, 24, '#ffffff', 'center', true);
  c.restore();
}

export function drawEnd(c, state, won) {
  drawGame(c, state);
  c.fillStyle = won ? 'rgba(60,40,10,0.45)' : 'rgba(20,10,18,0.6)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(c, VIEW_W / 2 - 360, 168, 720, 360, 'rgba(24,32,28,0.92)');
  text(c, won ? '🏮✨🏮' : '🌧', VIEW_W / 2, 232, 48, '#ffd98a', 'center');
  text(c, won ? 'THE VALE IS LIT!' : 'THE LANTERN WENT OUT', VIEW_W / 2, 292, 42, won ? '#ffe9b8' : '#ffb8b8', 'center', true);
  wrap(c, won
    ? 'From the Old Windmill to the Sunspire beacon, every road in Emberfall Vale now glows. The village raises its lanterns to its courier.'
    : 'Stings and cold water were too much this time. Rest, eat an apple, and try the roads again.',
    VIEW_W / 2 - 300, 342, 600, 18, '#f2e8d0', 26);
  text(c, `Quests delivered: ${state.delivered}/6    Coins: ${state.player.coins}    Landmarks lit: ${state.lit.size}/8`, VIEW_W / 2, 428, 19, '#9fe8a8', 'center', true);
  rr(c, VIEW_W / 2 - 150, 458, 300, 54, 14); c.fillStyle = '#d9772b'; c.fill(); c.strokeStyle = '#ffe9b8'; c.lineWidth = 3; c.stroke();
  text(c, '↻  PLAY AGAIN (R)', VIEW_W / 2, 486, 22, '#ffffff', 'center', true);
}

export function drawPause(c, state) {
  drawGame(c, state);
  c.fillStyle = 'rgba(14,24,30,0.55)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(c, VIEW_W / 2 - 260, 240, 520, 220, 'rgba(24,32,28,0.92)');
  text(c, '⏸  PAUSED', VIEW_W / 2, 300, 40, '#ffe9b8', 'center', true);
  text(c, 'The vale waits for its courier.', VIEW_W / 2, 352, 18, '#f2e8d0', 'center');
  text(c, 'P / Esc — resume      R — restart', VIEW_W / 2, 402, 17, '#9fe8a8', 'center', true);
}
