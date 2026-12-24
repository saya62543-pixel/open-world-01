// Deterministic screenshot poses (?shot=cover|village|boat|peak): real game state, posed.
import { landmark } from './world.js';

export function applyShotPose(state, shot) {
  const p = state.player;
  state.mode = 'play'; state.raining = false; state.dialog = null;
  if (shot === 'cover') {
    // On the village road beside the horse cart, route dashed to the Old Windmill.
    state.questIndex = 0; state.lit = new Set(['village']);
    p.x = 905; p.y = 1395; p.angle = -2.25; state.nearLandmark = 'village'; p.health = 92; p.stamina = 78; p.coins = 14; p.apples = 3;
    const cart = state.vehicles.find((v) => v.id === 'cart');
    cart.x = 1035; cart.y = 1370; cart.angle = -0.55;
    const bike = state.vehicles.find((v) => v.id === 'bike'); bike.x = 720; bike.y = 1446;
    state.dayTime = 0.36;
    state.banner = '✦ Emberfall Village';
    state.bannerUntil = state.t + 60000;
  } else if (shot === 'village') {
    state.questIndex = 0; state.lit = new Set(['village']);
    p.x = 800; p.y = 1296; p.angle = -2.6; p.health = 100; p.stamina = 90; p.coins = 9; p.apples = 2;
    const mara = state.npcs[0]; mara.x = 748; mara.y = 1252; mara.angle = 0.7;
    state.dialog = { name: mara.name, line: mara.lines[0], npc: mara, index: 0 };
    state.dayTime = 0.42; state.nearLandmark = 'village';
  } else if (shot === 'boat') {
    // Sailing the river toward Mist Lake, dock and shore behind.
    state.questIndex = 3; state.delivered = 3;
    state.lit = new Set(['village', 'windmill', 'pinewood', 'dock']);
    const boat = state.vehicles.find((v) => v.id === 'boat');
    boat.x = 1905; boat.y = 1385; boat.angle = 0.65;
    state.mounted = boat; p.x = boat.x; p.y = boat.y; p.angle = boat.angle;
    p.health = 88; p.stamina = 64; p.coins = 31; p.apples = 4;
    state.dayTime = 0.55; state.nearLandmark = 'dock';
    state.banner = '⛵ Sailing to Mist Lake Shrine';
    state.bannerUntil = state.t + 60000;
  } else if (shot === 'peak') {
    // Summit beacon just lit above the whole vale.
    state.questIndex = 5; state.delivered = 5;
    state.lit = new Set(['village', 'windmill', 'pinewood', 'dock', 'lake', 'peak']);
    const peak = landmark('peak');
    p.x = peak.x - 110; p.y = peak.y + 30; state.nearLandmark = 'peak'; p.angle = -1.2; p.health = 76; p.stamina = 52; p.coins = 47; p.apples = 5;
    state.dayTime = 0.7;
    state.banner = '✨ Sunspire beacon lit!';
    state.bannerUntil = state.t + 60000;
  }
  for (const pk of state.pickups) if (Math.hypot(pk.x - p.x, pk.y - p.y) < 110) pk.taken = true;
  state.toast = ''; state.refreshQuest();
  state.snapCamera();
}
