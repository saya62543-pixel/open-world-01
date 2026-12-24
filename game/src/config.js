// Emberfall Vale — Lantern Courier: world constants, landmarks and the quest chain.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3400;
export const WORLD_H = 2500;
export const TILE = 64;

export const LANDMARKS = [
  { id: 'village', name: 'Emberfall Village', x: 820, y: 1320, icon: '⌂', color: '#ffd98a' },
  { id: 'windmill', name: 'Old Windmill', x: 520, y: 760, icon: '✦', color: '#ffe9b8' },
  { id: 'pinewood', name: 'Pinewood Camp', x: 1180, y: 520, icon: '♣', color: '#9fe8a8' },
  { id: 'dock', name: 'Riverbend Dock', x: 1760, y: 1240, icon: '⚓', color: '#9fd8ff' },
  { id: 'lake', name: 'Mist Lake Shrine', x: 2380, y: 1560, icon: '☾', color: '#c9b8ff' },
  { id: 'beach', name: 'Coral Beach', x: 2500, y: 2160, icon: '☀', color: '#ffd2a1' },
  { id: 'peak', name: 'Sunspire Peak', x: 2860, y: 480, icon: '▲', color: '#ffffff' },
  { id: 'arch', name: 'Stone Arch', x: 1420, y: 1780, icon: '∩', color: '#e8dcc0' },
];

export const QUESTS = [
  { from: 'village', to: 'windmill', giver: 'Mara the Baker', title: 'A Lantern for the Miller',
    text: 'Carry the ember lantern to the Old Windmill before the flour carts roll.',
    done: 'The miller hangs your lantern above the great sails.' },
  { from: 'windmill', to: 'pinewood', giver: 'Tomas the Miller', title: 'Light for the Pinewood',
    text: 'Take the pine-resin lantern north to the woodcutters at Pinewood Camp.',
    done: 'Pinewood Camp glows warm between the dark trunks.' },
  { from: 'pinewood', to: 'dock', giver: 'Wren of Pinewood', title: 'Down to the River',
    text: 'Deliver the river lantern to Riverbend Dock. A boat waits there.',
    done: 'The dockmaster raises your lantern over the water.' },
  { from: 'dock', to: 'lake', giver: 'Dockmaster Ivo', title: 'Across the Mist',
    text: 'Sail or walk the shore road to the Mist Lake Shrine with the moon lantern.',
    done: 'Mist curls around a newly lit shrine lantern.' },
  { from: 'lake', to: 'peak', giver: 'Shrine Keeper Sella', title: 'The Sunspire Flame',
    text: 'Climb to Sunspire Peak and light the summit beacon for the whole vale.',
    done: 'The Sunspire beacon flares — every road in the vale can see it!' },
  { from: 'peak', to: 'village', giver: 'The Summit Beacon', title: 'Home by Lanternlight',
    text: 'Return to Emberfall Village and bring the dawn lantern home.',
    done: 'Emberfall Village celebrates: the Lantern Courier has lit the vale!' },
];

// Road waypoints the dashed route follows between landmarks (also drawn as dirt roads).
export const ROADS = [
  [[820,1320],[700,1080],[600,900],[520,760]],
  [[520,760],[760,640],[980,560],[1180,520]],
  [[1180,520],[1400,760],[1580,1020],[1760,1240]],
  [[1760,1240],[1980,1400],[2200,1500],[2380,1560]],
  [[2380,1560],[2560,1200],[2720,820],[2860,480]],
  [[2860,480],[2400,700],[1900,900],[1420,1120],[820,1320]],
  [[820,1320],[1120,1560],[1420,1780],[1900,1980],[2500,2160]],
  [[1760,1240],[1900,1700],[2200,1980],[2500,2160]],
];

export const NPC_DEFS = [
  { name: 'Mara the Baker', x: 760, y: 1260, color: '#e86a92', hat: '#fff3d6',
    lines: ['Fresh ember rolls, courier! The windmill road is safe at dawn.',
            'Follow the dashed route on your map — it never lies.'] },
  { name: 'Tomas the Miller', x: 580, y: 820, color: '#7a9e43', hat: '#d9b36c',
    lines: ['Mind the bees near the pinewood, and eat an apple if they sting.',
            'A cart is faster than boots on the north road.'] },
  { name: 'Wren of Pinewood', x: 1230, y: 580, color: '#3f7f5f', hat: '#2e5d46',
    lines: ['The river bends east of here. The dock boat crosses any water.',
            'Coins glint along the old roads — couriers keep what they find.'] },
  { name: 'Dockmaster Ivo', x: 1700, y: 1180, color: '#3a6ea5', hat: '#20344d',
    lines: ['Press E by my boat and she is yours. E again to step ashore.',
            'Mist Lake is calmest when the lanterns are lit.'] },
  { name: 'Shrine Keeper Sella', x: 2320, y: 1500, color: '#8a6fc9', hat: '#e6dcff',
    lines: ['The Sunspire path is steep, but the view pays every step.',
            'Rest by a lantern and your strength returns.'] },
  { name: 'Pip the Fisher', x: 2440, y: 2100, color: '#d98a3d', hat: '#f2d492',
    lines: ['Coral Beach shells sell well in the village, courier.',
            'Swimming is slow. Boats were invented for a reason.'] },
];

export const VEHICLE_DEFS = [
  { id: 'cart', kind: 'cart', name: 'Horse Cart', x: 940, y: 1400, angle: -0.4, speed: 330 },
  { id: 'bike', kind: 'bike', name: 'Brass Bicycle', x: 700, y: 1420, angle: 0.3, speed: 300 },
  { id: 'boat', kind: 'boat', name: 'River Sailboat', x: 1840, y: 1320, angle: 0.9, speed: 350 },
];

export const CONTROLS_HINT = 'WASD / Arrows / Click — move   Shift — sprint   E — talk · ride · deliver   P — pause   M — music';
