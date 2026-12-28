// CARVELIGHT match flow: title, aiming with a true-physics prediction line, the slide where
// sweeping carves rivers, the rival skip's turn, end counting with hammer passing, and the
// match result. Keyboard and mouse throughout; F fast-forwards a slide you have read.
import { VIEW, SHEET, TEAMS, SHOT_CALLS, RIVAL_SKIPS, ENDS_IN_MATCH, STONES_PER_TEAM, weightToSpeed } from './config.js';
import { makeStone, launchStone, stepStones, anyMoving, scoreEnd, predictPath, isGuard } from './physics.js';
import { makeRivers, carveRiver, shallowRivers } from './channels.js';
import { chooseAiCall, planAiShot } from './ai.js';
import { drawGame } from './render.js';
import { applyShot } from './demo.js';
import { wakeAudio, stoneRumble, clack, releaseWhoosh, endChime } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = {
  phase: 'title', stones: [], rivers: makeRivers(), particles: [],
  end: 1, score: [0, 0], endScores: [], hammer: 1, nextHammer: 1,
  turn: 0, thrownCount: 0, stonesLeft: [STONES_PER_TEAM, STONES_PER_TEAM],
  callIndex: 0, weight: SHOT_CALLS[0].weight, spin: -0.85,
  aimAngle: -0.045, prediction: null, predictionDirty: true,
  thrown: null, brush: null, banner: null, counting: [], lastEnd: null,
  prompt: 'Click or press Space to play.', rivalIndex: 1, rivalName: 'MARA',
  riversCarved: 0, fast: false, demo: false,
};
let aiPlan = null;
let aiTimer = 0;
let guardSnapshot = [];
let brushTrail = null;
const keys = new Set();
let mouseDown = false;

function banner(text, ms = 2600) { state.banner = { text, until: performance.now() + ms }; }
function say(text) { state.prompt = text; statusEl.textContent = text; }

function startMatch() {
  state.score = [0, 0]; state.endScores = []; state.end = 1;
  state.hammer = 1; state.rivers = makeRivers(); state.riversCarved = 0;
  startEnd();
  banner(`END 1 · ${state.rivalName} HAS THE HAMMER — YOU THROW FIRST`);
}

function startEnd() {
  state.stones = []; state.particles = []; state.counting = [];
  state.thrownCount = 0; state.thrown = null; state.brush = null;
  state.stonesLeft = [STONES_PER_TEAM, STONES_PER_TEAM];
  nextTurn();
}

function nextTurn() {
  if (state.thrownCount >= STONES_PER_TEAM * 2) return finishEnd();
  const first = 1 - state.hammer;
  state.turn = (first + state.thrownCount) % 2;
  state.brush = null; state.thrown = null;
  if (state.turn === 0) {
    state.phase = 'aim';
    state.predictionDirty = true;
    const last = state.thrownCount === STONES_PER_TEAM * 2 - 1;
    say(last ? 'LAST STONE — the hammer. Make it count: aim, weight, click.'
      : 'Mouse aims · wheel weight · A/D handle · click releases. Then hold SPACE to sweep.');
  } else {
    state.phase = 'aiAim';
    aiTimer = 0;
    const call = chooseAiCall(state.stones, state.thrownCount, state.hammer);
    aiPlan = planAiShot(state.stones, state.rivers, call, RIVAL_SKIPS[state.rivalIndex], Math.random);
    state.aimAngle = aiPlan.angle;
    state.weight = aiPlan.weight;
    state.spin = aiPlan.spin;
    say(`${state.rivalName} calls ${call.toLowerCase()}… watch the amber river it carves.`);
  }
}

function releaseStone(team, angle, weight, spin) {
  guardSnapshot = state.stones
    .filter((s) => s.team !== team && isGuard(s))
    .map((s) => ({ stone: s, x: s.x, y: s.y }));
  const stone = makeStone(team, SHEET.hack.x + 26, SHEET.hack.y);
  stone.angle = angle;
  launchStone(stone, angle, weightToSpeed(weight), spin);
  state.stones.push(stone);
  state.thrown = stone;
  state.stonesLeft[team]--;
  state.phase = 'slide';
  brushTrail = null;
  releaseWhoosh();
  if (team === 0) say('HOLD SPACE / MOUSE to sweep — carve your river, bend the line with A/D.');
}

function finishSlide() {
  const thrown = state.thrown;
  stoneRumble(0, false);
  // Hog-line violation: a stone that never crosses and touches nothing comes off.
  if (thrown && !thrown.out && !thrown.touched && thrown.x < SHEET.hogX) {
    thrown.out = true;
    banner('SHORT OF THE HOG LINE — STONE REMOVED');
  }
  // Free guard zone: among the first four stones, an opponent guard cannot be removed.
  if (state.thrownCount < 4) {
    for (const snap of guardSnapshot) {
      if (snap.stone.out) {
        snap.stone.out = false; snap.stone.x = snap.x; snap.stone.y = snap.y;
        snap.stone.vx = snap.stone.vy = 0; snap.stone.moving = false;
        if (thrown) thrown.out = true;
        banner('FREE GUARD ZONE — GUARD RESTORED, SHOOTER REMOVED');
      }
    }
  }
  state.thrownCount++;
  state.brush = null;
  const live = scoreEnd(state.stones);
  state.counting = live.counting;
  if (live.team !== -1 && state.thrownCount >= 4) {
    say(live.team === 0 ? `You are counting ${live.points}. Protect it with a guard.`
      : `${state.rivalName} counts ${live.points}. Freeze it or take it out.`);
  }
  nextTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.lastEnd = result;
  state.counting = result.counting;
  const row = [0, 0];
  if (result.team !== -1) { row[result.team] = result.points; state.score[result.team] += result.points; }
  state.endScores.push(row);
  state.nextHammer = result.team === -1 ? state.hammer : 1 - result.team;
  state.phase = 'endScore';
  endChime(result.points, result.team === 0);
  say(result.team === -1 ? 'Blank end.' : `${TEAMS[result.team].name} score ${result.points}.`);
}

function advanceFromScore() {
  if (state.end >= ENDS_IN_MATCH) {
    if (state.score[0] === state.score[1]) { // tied: one extra end, hammer to the rival
      state.end++; state.hammer = state.nextHammer; state.rivers = shallowRivers(state.rivers);
      banner('TIED — EXTRA END DECIDES IT');
      startEnd();
    } else state.phase = 'matchEnd';
    return;
  }
  state.end++;
  state.hammer = state.nextHammer;
  state.rivers = shallowRivers(state.rivers); // re-pebbled: deep rivers survive, faint ones fade
  startEnd();
  banner(`END ${state.end} · HAMMER: ${TEAMS[state.hammer].name}`);
}

function spawnParticles(x, y, n, colour, spread = 60) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = Math.random() * spread;
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 18,
      life: 0.55 + Math.random() * 0.5, size: 1.4 + Math.random() * 2.6, colour });
  }
}

function updateSlide(dt) {
  const thrown = state.thrown;
  const events = [];
  let sweep = 0;
  const speed = thrown ? Math.hypot(thrown.vx, thrown.vy) : 0;
  if (thrown && thrown.team === 0 && (keys.has(' ') || mouseDown) && speed > 24) {
    const lean = (keys.has('d') ? 0.85 : 0) - (keys.has('a') ? 0.85 : 0);
    sweep = lean !== 0 ? lean : 0.0001;
  }
  if (thrown && thrown.team === 1 && aiPlan && speed > 55
      && thrown.x > 500 && thrown.x < 980 && Math.random() < aiPlan.sweep) {
    sweep = 0.0001;
  }
  const steps = Math.max(1, Math.round(dt / (1 / 120)));
  for (let i = 0; i < steps; i++) stepStones(state.stones, state.rivers, thrown, sweep, dt / steps, events);
  for (const s of state.stones) if (s.moving) s.spinVis = (s.spinVis || 0) + s.spin * dt * 2.4;
  for (const ev of events) {
    if (ev.type === 'clack') { clack(ev.power); spawnParticles(ev.x, ev.y, 8 + ev.power * 22, '#ffffff', 90); }
    if (ev.type === 'out') banner(ev.stone.team === 0 ? 'YOUR STONE IS OUT OF PLAY' : `${state.rivalName}'S STONE IS OUT`, 1600);
  }
  // The brush rides ahead of the stone; while sweeping it lays the river segment by segment.
  if (thrown && !thrown.out && speed > 18) {
    const angle = Math.atan2(thrown.vy, thrown.vx);
    const bx = thrown.x + Math.cos(angle) * 42, by = thrown.y + Math.sin(angle) * 42;
    state.brush = { x: bx, y: by, angle, team: thrown.team, sweeping: sweep !== 0 };
    if (sweep !== 0) {
      if (brushTrail) {
        carveRiver(state.rivers, brushTrail.x, brushTrail.y, bx, by, thrown.team);
        state.riversCarved++;
      }
      brushTrail = { x: bx, y: by };
      spawnParticles(bx, by, 2, thrown.team === 0 ? '#9becff' : '#ffd9a0', 46);
    } else brushTrail = null;
  } else state.brush = null;
  stoneRumble(speed, sweep !== 0);
  if (!anyMoving(state.stones)) finishSlide();
}

let last = performance.now();
function frame(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.demo) {
    if (state.phase === 'aim' && state.predictionDirty) {
      state.prediction = predictPath(state.stones, state.rivers, state.aimAngle, weightToSpeed(state.weight), state.spin);
      state.predictionDirty = false;
    }
    if (state.phase === 'aiAim') {
      aiTimer += rawDt;
      if (aiTimer > 1.05 && aiPlan) releaseStone(1, aiPlan.angle, aiPlan.weight, aiPlan.spin);
    }
    if (state.phase === 'slide') updateSlide(rawDt * (state.fast ? 2.3 : 1));
    for (const p of state.particles) { p.x += p.vx * rawDt; p.y += p.vy * rawDt; p.life -= rawDt * 0.9; }
    state.particles = state.particles.filter((p) => p.life > 0);
  }
  drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}

function toView(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) / rect.width * VIEW.w, y: (event.clientY - rect.top) / rect.height * VIEW.h };
}

canvas.addEventListener('mousemove', (event) => {
  if (state.phase !== 'aim') return;
  const p = toView(event);
  const angle = Math.atan2(p.y - SHEET.hack.y, Math.max(60, p.x - SHEET.hack.x));
  state.aimAngle = Math.max(-0.34, Math.min(0.34, angle));
  state.predictionDirty = true;
});
canvas.addEventListener('wheel', (event) => {
  if (state.phase !== 'aim') return;
  event.preventDefault();
  state.weight = Math.max(0.12, Math.min(1, state.weight - Math.sign(event.deltaY) * 0.018));
  state.predictionDirty = true;
}, { passive: false });
canvas.addEventListener('mousedown', () => {
  wakeAudio();
  mouseDown = true;
  if (state.phase === 'title' || state.phase === 'matchEnd') startMatch();
  else if (state.phase === 'endScore') advanceFromScore();
  else if (state.phase === 'aim') releaseStone(0, state.aimAngle, state.weight, state.spin);
});
window.addEventListener('mouseup', () => { mouseDown = false; });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown'].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  wakeAudio();
  const call = SHOT_CALLS.findIndex((c) => c.key === key);
  if (call >= 0 && state.phase === 'aim') {
    state.callIndex = call;
    state.weight = SHOT_CALLS[call].weight;
    state.predictionDirty = true;
    say(`${SHOT_CALLS[call].name}: ${SHOT_CALLS[call].blurb}. Weight parked in the band — trim with the wheel.`);
  }
  const rival = RIVAL_SKIPS.findIndex((r) => r.key === key);
  if (rival >= 0 && (state.phase === 'title' || state.phase === 'matchEnd')) {
    state.rivalIndex = rival;
    state.rivalName = RIVAL_SKIPS[rival].name.split(' ').pop();
    say(`Rival skip: ${RIVAL_SKIPS[rival].name}. Click to play.`);
  }
  if (state.phase === 'aim') {
    if (key === 'a') { state.spin = -0.85; state.predictionDirty = true; }
    if (key === 'd') { state.spin = 0.85; state.predictionDirty = true; }
    if (key === 'q') { state.spin = Math.max(-1, state.spin - 0.15); state.predictionDirty = true; }
    if (key === 'e') { state.spin = Math.min(1, state.spin + 0.15); state.predictionDirty = true; }
    if (key === 'arrowup') { state.weight = Math.min(1, state.weight + 0.015); state.predictionDirty = true; }
    if (key === 'arrowdown') { state.weight = Math.max(0.12, state.weight - 0.015); state.predictionDirty = true; }
  }
  if (key === 'f') { state.fast = !state.fast; banner(state.fast ? 'FAST-FORWARD ×2' : 'NORMAL SPEED', 1100); }
  if (key === ' ') {
    if (state.phase === 'title' || state.phase === 'matchEnd') startMatch();
    else if (state.phase === 'endScore') advanceFromScore();
    else if (state.phase === 'aim') releaseStone(0, state.aimAngle, state.weight, state.spin);
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.w * dpr;
  canvas.height = VIEW.h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Letterbox the 16:9 sheet inside any window.
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.style.width = `${VIEW.w * scale}px`;
  canvas.style.height = `${VIEW.h * scale}px`;
  canvas.style.left = `${(window.innerWidth - VIEW.w * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - VIEW.h * scale) / 2}px`;
}
window.addEventListener('resize', resize);
resize();

// Screenshot showcases: ?shot=cover|aim|takeout|score renders that exact moment.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  state.demo = true;
  applyShot(state, shot);
  if (shot === 'aim') {
    state.prediction = predictPath(state.stones, state.rivers, state.aimAngle, weightToSpeed(state.weight), state.spin);
  }
}
requestAnimationFrame(frame);
