// Deterministic open-world geography: biomes, river, lake, trees, houses, pickups.
import { WORLD_W, WORLD_H, LANDMARKS, ROADS } from './config.js';

export function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
export function riverCenterX(y) { return 1850 + Math.sin(y / 420) * 170; }
export function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
export function landmark(id) { return LANDMARKS.find((l) => l.id === id); }

export function biomeAt(x, y) {
  if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) return 'edge';
  const lakeD = dist(x, y, 2480, 1660);
  if (lakeD < 330) return 'lake';
  if (Math.abs(x - riverCenterX(y)) < 95 && y < 2250) return 'river';
  if (y > 2240) return 'beach';
  const peakD = dist(x, y, 2920, 420);
  if (peakD < 430) return peakD < 210 ? 'peak' : 'mountain';
  if (dist(x, y, 820, 1320) < 330) return 'village';
  if (x < 1500 && y < 950) return 'forest';
  if (x > 2050 && y < 1050) return 'hills';
  if (hash2(Math.floor(x / 220), Math.floor(y / 220)) > 0.78) return 'meadow';
  return 'grass';
}
export function isWater(x, y) { const b = biomeAt(x, y); return b === 'river' || b === 'lake'; }
export function isBlocked(x, y, vehicleKind) {
  if (x < 50 || y < 50 || x > WORLD_W - 50 || y > WORLD_H - 50) return true;
  const b = biomeAt(x, y);
  if (vehicleKind === 'boat') return !(b === 'river' || b === 'lake' || b === 'beach');
  if (b === 'river' || b === 'lake') return vehicleKind !== null; // on foot: swim slowly
  return false;
}
export function speedFactor(x, y, vehicleKind) {
  const b = biomeAt(x, y);
  if (!vehicleKind && (b === 'river' || b === 'lake')) return 0.42;
  if (b === 'mountain') return 0.72;
  if (b === 'peak') return 0.6;
  if (b === 'forest') return 0.88;
  if (b === 'beach') return 0.85;
  return 1;
}

function nearRoad(x, y, r) {
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
    if (dist(x, y, ax + t * (bx - ax), ay + t * (by - ay)) < r) return true;
  }
  return false;
}
function clearOfLandmarks(x, y, r) { return LANDMARKS.every((l) => dist(x, y, l.x, l.y) > r); }

export function buildTrees() {
  const trees = [];
  for (let i = 0; i < 900; i++) {
    const x = 70 + hash2(i, 11) * (WORLD_W - 140);
    const y = 70 + hash2(i, 23) * (WORLD_H - 140);
    const b = biomeAt(x, y);
    const density = b === 'forest' ? 0.95 : b === 'grass' || b === 'meadow' ? 0.4 : b === 'hills' ? 0.3 : 0.08;
    if (hash2(i, 37) > density) continue;
    if (nearRoad(x, y, 62) || !clearOfLandmarks(x, y, 120)) continue;
    trees.push({ x, y, s: 0.8 + hash2(i, 41) * 0.7, pine: b === 'forest' || b === 'mountain' || hash2(i, 43) > 0.6, tone: hash2(i, 47) });
  }
  return trees;
}

export function buildHouses() {
  const spots = [
    [700, 1180, '#b5533c'], [900, 1160, '#3c6eb5'], [660, 1400, '#c98a2d'], [980, 1460, '#5d8a4a'],
    [790, 1520, '#8a4a7a'], [1020, 1260, '#b5533c'], [560, 700, '#c98a2d'], [1240, 460, '#5d8a4a'],
    [1660, 1120, '#3c6eb5'], [2280, 1440, '#8a4a7a'], [2560, 2080, '#c98a2d'],
  ];
  return spots.map(([x, y, roof], i) => ({ x, y, roof, w: 92 + (i % 3) * 14, h: 70 + (i % 2) * 12 }));
}

export function buildPickups() {
  const pickups = [];
  for (const road of ROADS) for (let i = 0; i < road.length - 1; i++) {
    const [ax, ay] = road[i], [bx, by] = road[i + 1];
    for (let t = 0.18; t < 0.95; t += 0.19) {
      const x = ax + (bx - ax) * t + (hash2(ax + t * 99, ay) - 0.5) * 90;
      const y = ay + (by - ay) * t + (hash2(ay, bx + t * 77) - 0.5) * 90;
      if (!isWater(x, y)) pickups.push({ kind: hash2(x, y) > 0.45 ? 'coin' : 'apple', x, y, taken: false, bob: hash2(y, x) * 6.28 });
    }
  }
  for (let i = 0; i < 60; i++) {
    const x = 120 + hash2(i, 61) * (WORLD_W - 240), y = 120 + hash2(i, 67) * (WORLD_H - 240);
    if (!isWater(x, y) && clearOfLandmarks(x, y, 60)) pickups.push({ kind: i % 3 ? 'coin' : 'apple', x, y, taken: false, bob: i });
  }
  return pickups;
}

export function buildBees() {
  return [[980, 700], [1500, 900], [2100, 1100], [1300, 1650], [2650, 900]].map(([x, y], i) => ({
    x, y, homeX: x, homeY: y, phase: i * 1.7, stingAt: 0,
  }));
}

// Route polyline from the player to a landmark, following the nearest road chain simply:
// player -> road waypoint nearest the target's road -> ... -> target. Kept readable, not perfect.
export function routeTo(px, py, target) {
  let best = null;
  for (const road of ROADS) {
    const ends = [road[0], road[road.length - 1]];
    for (let e = 0; e < 2; e++) {
      if (dist(ends[e][0], ends[e][1], target.x, target.y) < 60) {
        const pts = e === 1 ? road : [...road].reverse();
        const cost = dist(px, py, pts[0][0], pts[0][1]);
        if (!best || cost < best.cost) best = { pts, cost };
      }
    }
  }
  if (!best) return [[px, py], [target.x, target.y]];
  return [[px, py], ...best.pts, [target.x, target.y]];
}
