// Stone physics: pebbled-ice friction, handle curl that grows as the stone slows, sweeping
// that holds the line and carries the weight, carved-river steering, and equal-mass collisions
// so takeouts, raises, freezes and runbacks all fall out of one honest step.
import { SHEET, STONE_R } from './config.js';
import { riverForceAt } from './channels.js';

export const ICE_FRICTION = 96;      // px/s^2 on fresh pebble: draw weight rests on the button
export const SWEPT_FRICTION = 60;    // polished by the brush: the stone carries metres further
export const CURL_ACCEL = 27;       // sideways bite at full handle: ~50px of curl on a draw
export const REST_SPEED = 3.2;

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, touched: false, id: Math.random() };
}

export function launchStone(stone, angle, speed, spin) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.moving = true;
  stone.touched = false;
}

// One fixed step. `sweep` is -1..1 brush lean for the thrown stone (0 = no sweeping);
// events collects clacks so audio and particles can answer the physics, not a script.
export function stepStones(stones, rivers, thrown, sweep, dt, events) {
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed < REST_SPEED) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    const ux = s.vx / speed, uy = s.vy / speed;
    const sweeping = s === thrown && sweep !== 0;
    const river = riverForceAt(rivers, s.x, s.y, s.vx, s.vy, s.team);
    s.riding = river.riding;
    let friction = ICE_FRICTION - river.polish * 10; // polished river bed carries the stone
    if (sweeping) friction = Math.min(friction, SWEPT_FRICTION);
    // Curl: the handle bites harder as the stone slows; sweeping straightens the line,
    // and leaning the brush (A/D) bends it the way you lean.
    const lateBite = Math.max(0.25, 1.25 - speed / 420);
    let curl = s.spin * CURL_ACCEL * lateBite * (sweeping ? 0.35 : 1);
    if (sweeping) curl += Math.sign(sweep) * 5.2 * Math.abs(sweep);
    const ax = -ux * friction + (-uy) * curl + river.ax;
    const ay = -uy * friction + (ux) * curl + river.ay;
    s.vx += ax * dt; s.vy += ay * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.spin *= Math.pow(0.86, dt); // handle bleeds off slowly
    if (s.y < SHEET.top + STONE_R || s.y > SHEET.bottom - STONE_R || s.x > SHEET.backX + 46) {
      if (events && !s.out) events.push({ type: 'out', stone: s });
      s.out = true; s.moving = false;
    }
  }
  collideStones(stones, events);
}

export function collideStones(stones, events) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (dist === 0 || dist >= min) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (min - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const restitution = 0.94;
      const impulse = rel * (1 + restitution) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // A glancing hit hands some handle across: the struck stone curls away, the shooter rolls.
      b.spin += a.spin * 0.35; a.spin *= 0.55;
      a.moving = b.moving = true;
      a.touched = b.touched = true;
      if (events) events.push({ type: 'clack', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, power: Math.min(1, rel / 300) });
    }
  }
}

export const anyMoving = (stones) => stones.some((s) => s.moving && !s.out);
export const distToButton = (s) => Math.hypot(s.x - SHEET.house.x, s.y - SHEET.house.y);
export const inHouse = (s) => !s.out && distToButton(s) <= SHEET.rings[0] + STONE_R;
export const isGuard = (s) => !s.out && s.x > SHEET.hogX && s.x < SHEET.house.x - SHEET.rings[0] - 6
  && Math.abs(s.y - SHEET.house.y) < 150;

// Who is counting, and how many: closest stone's team scores every stone nearer than the
// opponent's best. Returns the counting stones so the scoreboard can light them up.
export function scoreEnd(stones) {
  const live = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const team = live[0].team;
  const counting = [];
  for (const s of live) {
    if (s.team !== team) break;
    counting.push(s);
  }
  return { team, points: counting.length, counting };
}

// Ghost of the shot being aimed: the same physics, run ahead on a clone, so the dotted line
// the player reads is the line the stone will actually take — curl, rivers and all.
export function predictPath(stones, rivers, angle, speed, spin) {
  const ghost = makeStone(0, SHEET.hack.x, SHEET.hack.y);
  launchStone(ghost, angle, speed, spin);
  const clones = stones.filter((s) => !s.out).map((s) => ({ ...s, vx: 0, vy: 0, moving: false }));
  const all = [...clones, ghost];
  const points = [];
  for (let step = 0; step < 30 * 9; step++) {
    stepStones(all, rivers, ghost, 0, 1 / 30, null);
    if (step % 4 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (!anyMoving(all) || ghost.out) break;
  }
  return { points, rest: { x: ghost.x, y: ghost.y, out: ghost.out } };
}
