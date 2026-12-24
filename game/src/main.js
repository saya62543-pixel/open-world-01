// Emberfall Vale — Lantern Courier: game state, input, quests, vehicles and the main loop.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, QUESTS, NPC_DEFS, VEHICLE_DEFS } from './config.js';
import { buildTrees, buildHouses, buildPickups, buildBees, landmark, dist, isBlocked, speedFactor, isWater } from './world.js';
import { drawGame, drawTitle, drawEnd, drawPause } from './render.js';
import { ensureAudio, sfx, toggleMusic, updateMusic } from './audio.js';
import { applyShotPose } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SAVE_KEY = 'emberfall-vale-save-v1';

function freshState() {
  const s = {
    mode: 'title', t: 0, dayTime: 0.34, raining: false, weatherAt: 45000,
    player: { x: 850, y: 1360, angle: -1.9, health: 100, stamina: 100, coins: 0, apples: 1, walkPhase: 0 },
    camera: { x: 0, y: 0 }, keys: new Set(), moveTarget: null, mounted: null,
    vehicles: VEHICLE_DEFS.map((v) => ({ ...v })),
    npcs: NPC_DEFS.map((n) => ({ ...n, angle: 1.2, lineIndex: 0 })),
    trees: buildTrees(), houses: buildHouses(), pickups: buildPickups(), bees: buildBees(),
    questIndex: 0, delivered: 0, lit: new Set(['village']), quest: null, questTargetId: 'windmill',
    dialog: null, banner: '', bannerUntil: 0, toast: '', toastUntil: 0, nearLandmark: '',
  };
  s.refreshQuest = () => {
    const q = QUESTS[s.questIndex] || null;
    s.quest = q ? { ...q, fromName: landmark(q.from).name } : null;
    s.questTargetId = q ? q.to : 'village';
  };
  s.snapCamera = () => {
    s.camera.x = Math.max(0, Math.min(WORLD_W - VIEW_W, s.player.x - VIEW_W / 2));
    s.camera.y = Math.max(0, Math.min(WORLD_H - VIEW_H, s.player.y - VIEW_H / 2));
  };
  s.refreshQuest(); s.snapCamera();
  return s;
}
let state = freshState();

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      questIndex: state.questIndex, delivered: state.delivered, lit: [...state.lit],
      coins: state.player.coins, apples: state.player.apples,
    }));
  } catch { /* private mode: play without saving */ }
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (Number.isInteger(d.questIndex) && d.questIndex > 0 && d.questIndex < QUESTS.length) {
      state.questIndex = d.questIndex; state.delivered = d.delivered || 0;
      state.lit = new Set(d.lit || ['village']);
      state.player.coins = d.coins || 0; state.player.apples = d.apples ?? 1;
      const from = landmark(QUESTS[state.questIndex].from);
      state.player.x = from.x + 40; state.player.y = from.y + 60;
      state.refreshQuest(); state.snapCamera();
    }
  } catch { /* ignore a broken save */ }
}
function toast(msg) { state.toast = msg; state.toastUntil = state.t + 3400; }
function banner(msg) { state.banner = msg; state.bannerUntil = state.t + 4200; }

function deliverQuest() {
  const q = state.quest;
  if (!q) return;
  state.lit.add(q.to); state.delivered++;
  banner(`🏮 Delivered! ${q.done}`);
  sfx(state.questIndex === QUESTS.length - 1 ? 'win' : 'deliver');
  state.player.coins += 8;
  state.questIndex++;
  state.refreshQuest(); save();
  if (state.questIndex >= QUESTS.length) state.mode = 'won';
  else toast(`New quest: ${state.quest.title} — follow the dashed route`);
}

function interact() {
  ensureAudio();
  if (state.dialog) {
    const d = state.dialog;
    d.index++;
    if (d.index >= d.npc.lines.length) state.dialog = null;
    else d.line = d.npc.lines[d.index];
    sfx('talk'); return;
  }
  const p = state.player;
  if (state.mounted) {
    const v = state.mounted;
    // Step off beside the vehicle (ashore for the boat).
    for (const [dx, dy] of [[0, 56], [56, 0], [0, -56], [-56, 0], [44, 44], [-44, 44]]) {
      if (!isBlocked(v.x + dx, v.y + dy, null) && !isWater(v.x + dx, v.y + dy)) { p.x = v.x + dx; p.y = v.y + dy; break; }
    }
    state.mounted = null; toast(`Stepped off the ${v.name}`); sfx('mount'); return;
  }
  const target = state.quest ? landmark(state.quest.to) : null;
  if (target && dist(p.x, p.y, target.x, target.y) < 150) { deliverQuest(); return; }
  const npc = state.npcs.find((n) => dist(p.x, p.y, n.x, n.y) < 130);
  if (npc) {
    npc.angle = Math.atan2(p.y - npc.y, p.x - npc.x);
    state.dialog = { name: npc.name, line: npc.lines[0], npc, index: 0 };
    sfx('talk'); return;
  }
  const vehicle = state.vehicles.find((v) => dist(p.x, p.y, v.x, v.y) < 120);
  if (vehicle) {
    state.mounted = vehicle; p.x = vehicle.x; p.y = vehicle.y; p.angle = vehicle.angle;
    toast(`Riding the ${vehicle.name} — E to step off`); sfx('mount'); return;
  }
  toast(target ? `Follow the dashed route to ${target.name}` : 'Explore the vale!');
}

function restart() {
  const mode = 'play';
  state = freshState(); state.mode = mode;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  banner('🏮 A new morning in Emberfall Vale');
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  ensureAudio();
  if (state.mode === 'title' && (k === 'enter' || k === ' ')) { state.mode = 'play'; banner('🏮 Emberfall Village — follow the dashed route'); return; }
  if ((state.mode === 'won' || state.mode === 'lost') && k === 'r') { restart(); return; }
  if (k === 'p' || k === 'escape') {
    if (state.mode === 'play') state.mode = 'pause';
    else if (state.mode === 'pause') state.mode = 'play';
    return;
  }
  if (k === 'm') { toast(toggleMusic() ? '♪ Music on' : '♪ Music off'); return; }
  if (k === 'r' && state.mode === 'pause') { restart(); return; }
  if (k === 'e' && state.mode === 'play') { interact(); return; }
  if (k === 'q' && state.mode === 'play' && state.player.apples > 0 && state.player.health < 100) {
    state.player.apples--; state.player.health = Math.min(100, state.player.health + 26);
    toast('🍎 Ate an apple (+26 health)'); sfx('apple'); return;
  }
  state.keys.add(k);
});
addEventListener('keyup', (e) => state.keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * VIEW_W;
  const y = (e.clientY - rect.top) / rect.height * VIEW_H;
  if (state.mode === 'title') { state.mode = 'play'; banner('🏮 Emberfall Village — follow the dashed route'); return; }
  if (state.mode === 'won' || state.mode === 'lost') { restart(); return; }
  if (state.mode !== 'play') return;
  if (state.dialog) { interact(); return; }
  state.moveTarget = { x: x + state.camera.x, y: y + state.camera.y };
});

function update(dt) {
  state.t += dt * 1000;
  if (state.mode !== 'play') return;
  state.dayTime = (state.dayTime + dt / 240) % 1; // a full day in four minutes
  if (state.t > state.weatherAt) {
    state.raining = !state.raining && Math.random() < 0.45;
    state.weatherAt = state.t + 40000 + Math.random() * 40000;
    if (state.raining) toast('🌧 Rain sweeps over the vale');
  }
  const p = state.player;
  let dx = 0, dy = 0;
  if (state.keys.has('a') || state.keys.has('arrowleft')) dx -= 1;
  if (state.keys.has('d') || state.keys.has('arrowright')) dx += 1;
  if (state.keys.has('w') || state.keys.has('arrowup')) dy -= 1;
  if (state.keys.has('s') || state.keys.has('arrowdown')) dy += 1;
  if (dx || dy) state.moveTarget = null;
  else if (state.moveTarget) {
    const d = dist(p.x, p.y, state.moveTarget.x, state.moveTarget.y);
    if (d < 14) state.moveTarget = null;
    else { dx = (state.moveTarget.x - p.x) / d; dy = (state.moveTarget.y - p.y) / d; }
  }
  const sprinting = state.keys.has('shift') && p.stamina > 1 && !state.mounted;
  let speed = state.mounted ? state.mounted.speed : sprinting ? 285 : 195;
  speed *= speedFactor(p.x, p.y, state.mounted?.kind || null);
  if (dx || dy) {
    const len = Math.hypot(dx, dy); dx /= len; dy /= len;
    p.angle = Math.atan2(dy, dx);
    const nx = p.x + dx * speed * dt, ny = p.y + dy * speed * dt;
    if (!isBlocked(nx, p.y, state.mounted?.kind || null)) p.x = nx;
    if (!isBlocked(p.x, ny, state.mounted?.kind || null)) p.y = ny;
    p.walkPhase += dt * (sprinting ? 13 : 9);
    if (sprinting) p.stamina = Math.max(0, p.stamina - dt * 26);
    if (state.mounted) { state.mounted.x = p.x; state.mounted.y = p.y; state.mounted.angle = p.angle; }
    state.dialog = null;
  } else {
    p.stamina = Math.min(100, p.stamina + dt * 17);
  }
  if (!state.mounted && isWater(p.x, p.y)) p.health -= dt * 1.6; // cold water
  // Pickups
  for (const pk of state.pickups) {
    if (!pk.taken && dist(p.x, p.y, pk.x, pk.y) < 42) {
      pk.taken = true;
      if (pk.kind === 'coin') { p.coins++; sfx('coin'); toast(`🪙 Coin found (${p.coins})`); }
      else { p.apples++; p.health = Math.min(100, p.health + 8); sfx('apple'); toast(`🍎 Apple picked (${p.apples}) — Q to eat`); }
    }
  }
  // Bees chase couriers who stray close
  for (const b of state.bees) {
    const d = dist(p.x, p.y, b.x, b.y);
    const tx = d < 260 ? p.x : b.homeX + Math.sin(state.t / 900 + b.phase) * 60;
    const ty = d < 260 ? p.y - 20 : b.homeY + Math.cos(state.t / 1100 + b.phase) * 44;
    const bd = dist(b.x, b.y, tx, ty) || 1;
    b.x += (tx - b.x) / bd * 120 * dt; b.y += (ty - b.y) / bd * 120 * dt;
    if (d < 40 && state.t > b.stingAt) {
      b.stingAt = state.t + 1600; p.health -= 7; sfx('sting');
      toast('🐝 Bee sting! (-7 health) — sprint away or eat an apple (Q)');
    }
  }
  // Landmark arrival banner + gentle healing by lit lanterns
  for (const l of [landmark('village'), landmark('windmill'), landmark('pinewood'), landmark('dock'), landmark('lake'), landmark('beach'), landmark('peak'), landmark('arch')]) {
    if (dist(p.x, p.y, l.x, l.y) < 170) {
      if (state.nearLandmark !== l.id) {
        state.nearLandmark = l.id;
        if (state.quest && state.quest.to === l.id) banner(`🏮 ${l.name} — press E to deliver the lantern`);
        else banner(`${l.icon} ${l.name}`);
      }
      if (state.lit.has(l.id)) p.health = Math.min(100, p.health + dt * 2.2);
      break;
    }
  }
  if (p.health <= 0) { p.health = 0; state.mode = 'lost'; sfx('lose'); }
  // Smooth camera
  const tx = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2));
  const ty = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2));
  state.camera.x += (tx - state.camera.x) * Math.min(1, dt * 5);
  state.camera.y += (ty - state.camera.y) * Math.min(1, dt * 5);
  updateMusic(state.t);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt);
  if (state.mode === 'title') drawTitle(ctx, state);
  else if (state.mode === 'pause') drawPause(ctx, state);
  else if (state.mode === 'won') drawEnd(ctx, state, true);
  else if (state.mode === 'lost') drawEnd(ctx, state, false);
  else drawGame(ctx, state);
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
if (shot) applyShotPose(state, shot);
else loadSave();
requestAnimationFrame(frame);
