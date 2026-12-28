// The rival skip thinks like a skip: name the call (draw, guard, freeze, takeout), lay a fan of
// candidate lines and weights over it, play every one out on a cloned sheet with the real
// physics — rivers included — and throw the one whose resting house it likes best.
import { SHEET, weightToSpeed } from './config.js';
import { makeStone, launchStone, stepStones, anyMoving, scoreEnd, distToButton, inHouse, isGuard } from './physics.js';

export function chooseAiCall(stones, thrownCount, hammerTeam) {
  const result = scoreEnd(stones);
  const mine = stones.filter((s) => s.team === 1 && !s.out);
  const theirs = stones.filter((s) => s.team === 0 && !s.out);
  const lastStone = thrownCount >= 14;
  if (result.team === 0 && result.points >= 1) {
    if (theirs.some(inHouse) && thrownCount >= 4) return lastStone ? 'TAKEOUT' : 'FREEZE';
  }
  if (result.team === 1 && result.points >= 1 && thrownCount < 12) return 'GUARD';
  if (!mine.some(inHouse)) return 'DRAW';
  if (hammerTeam === 1 && lastStone) return 'DRAW';
  return thrownCount % 3 === 2 ? 'GUARD' : 'DRAW';
}

function houseValue(stones, call) {
  const result = scoreEnd(stones);
  let value = 0;
  if (result.team === 1) value += 3 + result.points * 2.2;
  if (result.team === 0) value -= 3 + result.points * 2.2;
  for (const s of stones) {
    if (s.out) continue;
    const d = distToButton(s);
    if (s.team === 1) {
      value += Math.max(0, 1.6 - d / 130);                    // near the button is good
      if (isGuard(s)) value += call === 'GUARD' ? 1.5 : 0.55; // a shield up front
    } else {
      value -= Math.max(0, 1.6 - d / 130);
      if (isGuard(s)) value -= 0.4;
    }
  }
  return value;
}

function simulateCandidate(stones, rivers, angle, speed, spin, sweepPlan) {
  const clones = stones.filter((s) => !s.out).map((s) => ({ ...s, vx: 0, vy: 0, moving: false }));
  const thrown = makeStone(1, SHEET.hack.x, SHEET.hack.y);
  launchStone(thrown, angle, speed, spin);
  const all = [...clones, thrown];
  for (let step = 0; step < 30 * 10; step++) {
    const sweeping = sweepPlan && thrown.x > SHEET.hogX - 260 && Math.hypot(thrown.vx, thrown.vy) > 60;
    stepStones(all, rivers, thrown, sweeping ? 0.001 : 0, 1 / 30, null);
    if (!anyMoving(all)) break;
  }
  return all;
}

// Fan of lines around the call's target; the skip's error is added after choosing, so a
// champion and a rookie read the same sheet and differ only in their hands.
export function planAiShot(stones, rivers, call, skip, rng) {
  const house = SHEET.house;
  const theirShot = stones.filter((s) => s.team === 0 && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const myShot = stones.filter((s) => s.team === 1 && inHouse(s))
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  let target = { x: house.x - 8, y: house.y };
  let baseWeight = 0.52;
  if (call === 'GUARD') { target = myShot ? { x: myShot.x - 190, y: myShot.y } : { x: house.x - 215, y: house.y }; baseWeight = 0.40; }
  if (call === 'FREEZE' && theirShot) { target = { x: theirShot.x - 30, y: theirShot.y }; baseWeight = 0.55; }
  if (call === 'TAKEOUT' && theirShot) { target = { x: theirShot.x, y: theirShot.y }; baseWeight = 0.86; }
  let best = null;
  for (const spin of [-0.85, 0.85]) {
    for (let a = -5; a <= 5; a++) {
      for (let w = -3; w <= 3; w++) {
        const aimY = target.y + a * 13 - spin * 34; // allow for the curl
        const angle = Math.atan2(aimY - SHEET.hack.y, target.x - SHEET.hack.x);
        const weight = baseWeight + w * 0.022;
        const end = simulateCandidate(stones, rivers, angle, weightToSpeed(weight), spin, skip.sweep > 0.5);
        const value = houseValue(end, call) - Math.abs(w) * 0.01;
        if (!best || value > best.value) best = { value, angle, weight, spin };
      }
    }
  }
  const gauss = () => (rng() + rng() + rng() - 1.5) / 1.5;
  return {
    call,
    angle: best.angle + gauss() * skip.aimError,
    weight: Math.max(0.15, Math.min(1, best.weight + gauss() * skip.weightError)),
    spin: best.spin,
    sweep: skip.sweep,
  };
}
