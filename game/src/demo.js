// Deterministic showcase states (?shot=cover|aim|takeout|score) so screenshots are real renders
// of the game's own code at its densest moments. Normal play never touches these.
import { SHEET } from './config.js';
import { makeStone, scoreEnd } from './physics.js';
import { carveRiver } from './channels.js';

function stoneAt(state, team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y);
  s.angle = angle; s.spinVis = angle;
  state.stones.push(s);
  return s;
}

// Carve a whole river along a sweeping curve, as a dozen brush-strokes would have.
function carveCurve(state, team, bend, lift = 0) {
  let px = SHEET.hack.x + 60, py = SHEET.hack.y + lift;
  for (let i = 1; i <= 90; i++) {
    const t = i / 90;
    const x = SHEET.hack.x + 60 + t * (SHEET.house.x - SHEET.hack.x - 40);
    const y = SHEET.hack.y + lift + Math.sin(t * Math.PI) * bend + (t * t) * -lift * 0.6
      + Math.sin(t * 26 + bend) * 3.5; // brush wag, as a real sweep leaves it
    carveRiver(state.rivers, px, py, x, y, team);
    px = x; py = y;
  }
}

function crowdedHouse(state) {
  stoneAt(state, 0, 1006, 352, 0.3);   // shot stone, kissing the button
  stoneAt(state, 1, 1038, 382, 2.1);
  stoneAt(state, 0, 972, 398, 1.2);
  stoneAt(state, 1, 1066, 322, 0.8);
  stoneAt(state, 0, 1044, 292, 2.8);
  stoneAt(state, 1, 946, 330, 1.7);
  stoneAt(state, 0, 1096, 392, 0.1);
  stoneAt(state, 1, 986, 268, 2.4);
  stoneAt(state, 0, 800, 330, 0.9);    // guard
  stoneAt(state, 1, 838, 408, 1.9);    // guard
  stoneAt(state, 0, 884, 296, 2.2);    // guard
}

export function applyShot(state, shot) {
  state.phase = 'slide';
  state.end = 3;
  state.score = [4, 3];
  state.endScores = [[2, 0], [0, 2], [2, 1]];
  state.hammer = 0;
  state.rivalName = 'MARA';
  if (shot === 'cover') {
    crowdedHouse(state);
    carveCurve(state, 0, -94);
    carveCurve(state, 0, 76, 26);
    carveCurve(state, 1, -38, -40);
    const thrown = stoneAt(state, 0, 852, 262, 0.2);
    thrown.moving = true; thrown.vx = 210; thrown.vy = 26; thrown.riding = 0.9;
    state.thrown = thrown;
    state.brush = { x: 892, y: 268, angle: 0.12, team: 0, sweeping: true };
    state.stonesLeft = [1, 2];
    state.prompt = 'HOLD SPACE — SWEEP! Your brush carves the river this stone rides.';
    state.banner = { text: 'END 3 · YOUR HAMMER · SWEEP THE RIVER HOME', until: Infinity };
    for (let i = 0; i < 46; i++) {
      state.particles.push({ x: 860 + Math.random() * 90, y: 232 + Math.random() * 70,
        vx: 0, vy: 0, life: 0.5 + Math.random() * 0.5, size: 1.6 + Math.random() * 2.4, colour: '#bff3ff' });
    }
  } else if (shot === 'aim') {
    stoneAt(state, 1, 1018, 366, 1.1);
    stoneAt(state, 0, 982, 330, 0.4);
    stoneAt(state, 1, 1052, 318, 2.6);
    stoneAt(state, 0, 812, 344, 0.8);
    stoneAt(state, 1, 856, 420, 1.8);
    carveCurve(state, 0, -104);
    carveCurve(state, 1, 70, 34);
    state.phase = 'aim';
    state.turn = 0;
    state.callIndex = 0;
    state.weight = 0.52;
    state.spin = 0.85;
    // Aim wide of the house; the out-turn handle curls the dotted line back onto the button.
    state.aimAngle = Math.atan2(302 - SHEET.hack.y, SHEET.house.x - SHEET.hack.x);
    state.stonesLeft = [5, 5];
    state.prompt = 'Mouse aims · wheel weight · click releases. Dots = true curl + river line.';
  } else if (shot === 'takeout') {
    crowdedHouse(state);
    carveCurve(state, 0, -88);
    carveCurve(state, 1, 58, 30);
    const thrown = stoneAt(state, 0, 962, 344, 0.1);
    thrown.moving = true; thrown.vx = 300; thrown.vy = 8;
    state.thrown = thrown;
    state.brush = { x: 918, y: 330, angle: 0.05, team: 0, sweeping: true };
    state.stonesLeft = [0, 1];
    state.prompt = 'TAKEOUT WEIGHT — granite on granite, their shot stone is leaving.';
    state.banner = { text: '💥 TAKEOUT! THE RIVER HELD THE LINE', until: Infinity };
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 66;
      state.particles.push({ x: 990 + Math.cos(a) * r, y: 350 + Math.sin(a) * r * 0.7,
        vx: 0, vy: 0, life: 0.45 + Math.random() * 0.55, size: 1.5 + Math.random() * 3, colour: i % 3 ? '#ffffff' : '#ffd94d' });
    }
  } else if (shot === 'score') {
    crowdedHouse(state);
    carveCurve(state, 0, -112);
    carveCurve(state, 1, 82, 28);
    state.phase = 'endScore';
    state.lastEnd = scoreEnd(state.stones);
    state.counting = state.lastEnd.counting;
    state.nextHammer = 1;
    state.stonesLeft = [0, 0];
    state.prompt = 'Counting stones lit gold. Closest stone scores the end.';
  }
  return state;
}
