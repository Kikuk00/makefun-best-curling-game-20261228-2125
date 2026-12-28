// Drawing the rink: pebbled ice, painted house, carved glowing rivers, granite stones with
// coloured handles, the brush and its trail, and a scoreboard that always shows the end,
// the hammer and the score — the three things a curling crowd reads at a glance.
import { VIEW, SHEET, STONE_R, TEAMS, SHOT_CALLS, ENDS_IN_MATCH, STONES_PER_TEAM } from './config.js';

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
function seeded(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

export function drawGame(ctx, state, now) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawArena(ctx);
  drawSheet(ctx, state);
  drawRivers(ctx, state.rivers, now);
  if (state.phase === 'aim' && state.prediction) drawPrediction(ctx, state);
  drawStones(ctx, state, now);
  if (state.brush) drawBrush(ctx, state.brush, now);
  drawParticles(ctx, state.particles);
  drawScoreboard(ctx, state);
  drawControlDeck(ctx, state);
  if (state.banner && now < state.banner.until) drawBanner(ctx, state.banner.text);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'endScore') drawEndScore(ctx, state);
  if (state.phase === 'matchEnd') drawMatchEnd(ctx, state);
}

function drawArena(ctx) {
  const g = ctx.createRadialGradient(640, 340, 120, 640, 360, 900);
  g.addColorStop(0, '#17334a'); g.addColorStop(0.6, '#0b1e30'); g.addColorStop(1, '#050d16');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Crowd sparkle in the dark stands.
  for (let i = 0; i < 260; i++) {
    const x = seeded(i) * VIEW.w, y = seeded(i + 900) * VIEW.h;
    if (x > SHEET.left - 26 && x < SHEET.right + 26 && y > SHEET.top - 26 && y < SHEET.bottom + 26) continue;
    ctx.fillStyle = `rgba(${170 + seeded(i + 5) * 70},${190 + seeded(i + 6) * 50},255,${0.10 + seeded(i + 7) * 0.22})`;
    ctx.fillRect(x, y, 2.4, 2.4);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSheet(ctx, state) {
  // Boards, then ice.
  ctx.fillStyle = '#5a3d22';
  roundRect(ctx, SHEET.left - 16, SHEET.top - 16, SHEET.right - SHEET.left + 32, SHEET.bottom - SHEET.top + 32, 22); ctx.fill();
  ctx.fillStyle = '#7a552f';
  roundRect(ctx, SHEET.left - 10, SHEET.top - 10, SHEET.right - SHEET.left + 20, SHEET.bottom - SHEET.top + 20, 18); ctx.fill();
  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#dceef7'); ice.addColorStop(0.5, '#c3dfef'); ice.addColorStop(1, '#e8f4fa');
  ctx.fillStyle = ice;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 12); ctx.fill();
  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 12); ctx.clip();
  // Pebble: thousands of frozen droplets catching the light.
  for (let i = 0; i < 1500; i++) {
    const x = SHEET.left + seeded(i + 40) * (SHEET.right - SHEET.left);
    const y = SHEET.top + seeded(i + 4000) * (SHEET.bottom - SHEET.top);
    ctx.fillStyle = seeded(i + 9) > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(120,165,195,0.35)';
    ctx.beginPath(); ctx.arc(x, y, 1.15, 0, 7); ctx.fill();
  }
  // Skate-polished sheen bands.
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(SHEET.left, SHEET.top + 30 + i * 62, SHEET.right - SHEET.left, 17);
  }
  // Painted lines: centre, hog, tee, back.
  ctx.strokeStyle = 'rgba(38,84,140,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([10, 9]);
  line(ctx, SHEET.left + 8, SHEET.house.y, SHEET.right - 8, SHEET.house.y);
  ctx.setLineDash([]);
  ctx.strokeStyle = '#c22f42'; ctx.lineWidth = 7;
  line(ctx, SHEET.hogX, SHEET.top + 6, SHEET.hogX, SHEET.bottom - 6);
  ctx.strokeStyle = 'rgba(38,84,140,0.8)'; ctx.lineWidth = 3;
  line(ctx, SHEET.teeX, SHEET.top + 6, SHEET.teeX, SHEET.bottom - 6);
  line(ctx, SHEET.backX, SHEET.top + 6, SHEET.backX, SHEET.bottom - 6);
  drawHouse(ctx);
  drawHack(ctx);
  ctx.restore();
  ctx.fillStyle = 'rgba(23,58,92,0.75)';
  ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.hogX, SHEET.top + 24);
  ctx.fillText('BACK LINE', SHEET.backX, SHEET.bottom - 12);
}

function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

function drawHouse(ctx) {
  const { x, y } = SHEET.house;
  const colours = ['#2b6cb0', '#f4f9fc', '#d63a4c', '#f4f9fc'];
  SHEET.rings.forEach((r, i) => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = colours[i]; ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,80,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fillStyle = '#173a5c'; ctx.fill();
  // Cross hairs through the button, as painted on a real sheet.
  ctx.strokeStyle = 'rgba(23,58,92,0.5)'; ctx.lineWidth = 2;
  line(ctx, x - 132, y, x + 132, y); line(ctx, x, y - 132, x, y + 132);
}

function drawHack(ctx) {
  const { x, y } = SHEET.hack;
  ctx.fillStyle = '#31465c';
  roundRect(ctx, x - 26, y - 30, 16, 60, 5); ctx.fill();
  ctx.fillStyle = '#e8f2f8';
  roundRect(ctx, x - 23, y - 26, 10, 20, 3); ctx.fill();
  roundRect(ctx, x - 23, y + 6, 10, 20, 3); ctx.fill();
  ctx.fillStyle = 'rgba(23,58,92,0.8)';
  ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('HACK', x - 18, y + 52);
}

// Rivers glow in the carver's colour: cyan for you, amber for the rival. Three passes —
// a wide halo, the polished bed, and a bright heart-line — so the twist reads from the stands.
function drawRivers(ctx, rivers, now) {
  if (!rivers.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  const pulse = 0.85 + Math.sin(now / 420) * 0.15;
  for (const pass of [{ w: 21, a: 0.10 }, { w: 11, a: 0.30 }, { w: 4, a: 0.85 }]) {
    rivers.forEach((seg, i) => {
      // Brush texture: width breathes segment to segment, never a laser beam.
      const grain = 0.78 + seeded(i * 3 + pass.w) * 0.45;
      ctx.strokeStyle = `${TEAMS[seg.team].river}${(pass.a * seg.depth * pulse).toFixed(3)})`;
      ctx.lineWidth = pass.w * (0.55 + seg.depth * 0.45) * grain;
      line(ctx, seg.x1, seg.y1, seg.x2, seg.y2);
    });
  }
  // Frost crystals kicked up along the carved bed.
  rivers.forEach((seg, i) => {
    if (i % 3) return;
    ctx.fillStyle = `rgba(255,255,255,${0.35 * seg.depth})`;
    ctx.beginPath();
    ctx.arc(seg.x1 + (seeded(i + 31) - 0.5) * 16, seg.y1 + (seeded(i + 77) - 0.5) * 16, 1.7, 0, 7);
    ctx.fill();
  });
  ctx.restore();
}

function drawPrediction(ctx, state) {
  const pts = state.prediction.points;
  ctx.save();
  pts.forEach((p, i) => {
    const t = i / Math.max(1, pts.length);
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.6 - t * 2.2, 0, 7);
    ctx.fillStyle = `rgba(18,64,102,${0.85 - t * 0.45})`; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1; ctx.stroke();
  });
  const rest = state.prediction.rest;
  if (!rest.out) {
    ctx.beginPath(); ctx.arc(rest.x, rest.y, STONE_R, 0, 7);
    ctx.strokeStyle = TEAMS[state.turn].stone; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = TEAMS[state.turn].dark;
    ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('RESTS HERE', rest.x, rest.y - STONE_R - 9);
  }
  ctx.restore();
}

function drawStones(ctx, state, now) {
  const counting = new Set(state.counting || []);
  for (const s of state.stones) {
    if (s.out) continue;
    if (counting.has(s)) {
      ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 9 + Math.sin(now / 240) * 2.5, 0, 7);
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4; ctx.stroke();
    }
    if (s.riding > 0.25 && s.moving) {
      ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R + 6, 0, 7);
      ctx.strokeStyle = `${TEAMS[s.team].river}${(s.riding * 0.8).toFixed(2)})`;
      ctx.lineWidth = 3.5; ctx.stroke();
    }
    // Shadow, granite body, running band, handle.
    ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 7, STONE_R, STONE_R * 0.82, 0, 0, 7);
    ctx.fillStyle = 'rgba(20,50,80,0.30)'; ctx.fill();
    const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
    g.addColorStop(0, '#c3d2de'); g.addColorStop(0.55, '#7d93a8'); g.addColorStop(1, '#43586c');
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(10,25,40,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R - 4.5, 0, 7);
    ctx.strokeStyle = 'rgba(230,242,250,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    const handleAngle = (s.angle || 0) + (s.spinVis || 0);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(handleAngle);
    ctx.fillStyle = TEAMS[s.team].stone;
    roundRect(ctx, -11, -4.2, 22, 8.4, 4.2); ctx.fill();
    ctx.fillStyle = TEAMS[s.team].dark;
    ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, 7); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(s.x - 6, s.y - 8, 5.5, 3.2, -0.6, 0, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  }
  // The stone on the hack, waiting for its thrower.
  if (state.phase === 'aim' || state.phase === 'aiAim') {
    drawStonesHack(ctx, state);
  }
}

function drawStonesHack(ctx, state) {
  const s = { team: state.turn, x: SHEET.hack.x + 26, y: SHEET.hack.y, angle: state.aimAngle, spinVis: 0 };
  ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 7, STONE_R, STONE_R * 0.82, 0, 0, 7);
  ctx.fillStyle = 'rgba(20,50,80,0.30)'; ctx.fill();
  const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, '#aebfd0'); g.addColorStop(1, '#33465a');
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.fillStyle = TEAMS[s.team].stone; roundRect(ctx, -11, -4.2, 22, 8.4, 4.2); ctx.fill();
  ctx.restore();
}

// The brush: head, bristles fanning with the stroke, and two mittened hands on the shaft.
// Its trail is the river it carves — drawn by drawRivers in the sweeper's colour.
function drawBrush(ctx, brush, now) {
  const { x, y, angle, team, sweeping } = brush;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  const wag = sweeping ? Math.sin(now / 38) * 0.16 : 0;
  ctx.rotate(wag);
  // Shaft trailing back toward the sweepers.
  ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  line(ctx, -8, 0, -86, -26);
  ctx.fillStyle = TEAMS[team].stone;
  ctx.beginPath(); ctx.arc(-52, -15, 8, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(-78, -23, 8, 0, 7); ctx.fill();
  // Brush head across the stone's path.
  ctx.fillStyle = '#20303f';
  roundRect(ctx, -7, -27, 15, 54, 6); ctx.fill();
  ctx.fillStyle = TEAMS[team].glow;
  roundRect(ctx, -7, -27, 15, 9, 4); ctx.fill();
  roundRect(ctx, -7, 18, 15, 9, 4); ctx.fill();
  // Bristles.
  ctx.strokeStyle = sweeping ? '#ffffff' : 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  for (let i = -24; i <= 24; i += 6) line(ctx, 8, i, 19, i + (sweeping ? Math.sin(now / 38 + i) * 3 : 0));
  ctx.restore();
  if (sweeping) {
    ctx.fillStyle = TEAMS[team].dark;
    ctx.font = `900 17px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('SWEEP! CARVING RIVER', x, y - 46);
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function stonePips(ctx, x, y, left, team) {
  for (let i = 0; i < STONES_PER_TEAM; i++) {
    ctx.beginPath(); ctx.arc(x + i * 19, y, 7.5, 0, 7);
    ctx.fillStyle = i < left ? TEAMS[team].stone : 'rgba(255,255,255,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; ctx.stroke();
  }
}

function drawScoreboard(ctx, state) {
  ctx.fillStyle = 'rgba(6,18,30,0.88)';
  roundRect(ctx, 40, 16, 1200, 92, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,240,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7ee7ff';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillText('CARVELIGHT', 62, 58);
  ctx.fillStyle = 'rgba(220,240,252,0.85)';
  ctx.font = `600 14.5px ${FONT}`;
  ctx.fillText('sweep rivers into the ice', 64, 84);
  // End + hammer, big in the middle.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText(`END ${state.end} / ${ENDS_IN_MATCH}`, 500, 56);
  const hammer = TEAMS[state.hammer];
  ctx.fillStyle = hammer.glow;
  ctx.font = `800 17px ${FONT}`;
  ctx.fillText(`🔨 HAMMER: ${hammer.name}${state.hammer === 0 ? ' (last stone is yours)' : ' (rival throws last)'}`, 500, 86);
  // Score, biggest of all.
  ctx.font = `900 44px ${FONT}`;
  ctx.fillStyle = TEAMS[0].stone; ctx.textAlign = 'right';
  ctx.fillText(`YOU ${state.score[0]}`, 838, 68);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
  ctx.fillText('—', 868, 66);
  ctx.fillStyle = TEAMS[1].stone; ctx.textAlign = 'left';
  ctx.fillText(`${state.score[1]} ${state.rivalName}`, 898, 68);
  stonePips(ctx, 660, 92, state.stonesLeft[0], 0);
  stonePips(ctx, 1010, 92, state.stonesLeft[1], 1);
}

function drawControlDeck(ctx, state) {
  ctx.fillStyle = 'rgba(6,18,30,0.88)';
  roundRect(ctx, 40, 604, 1200, 100, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(120,200,240,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  // Shot calls.
  SHOT_CALLS.forEach((call, i) => {
    const x = 58 + i * 138;
    const active = state.callIndex === i;
    ctx.fillStyle = active ? '#14507e' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, 618, 126, 52, 10); ctx.fill();
    if (active) { ctx.strokeStyle = '#37e0ff'; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.fillStyle = active ? '#ffffff' : 'rgba(220,240,252,0.8)';
    ctx.font = `900 18px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(`${call.key} ${call.name}`, x + 63, 642);
    ctx.font = `600 11.5px ${FONT}`;
    ctx.fillStyle = 'rgba(200,230,248,0.75)';
    ctx.fillText(call.blurb, x + 63, 660);
  });
  // Weight meter with the call's band.
  const mx = 640, mw = 300;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, mx, 630, mw, 18, 9); ctx.fill();
  const band = SHOT_CALLS[state.callIndex].weight;
  ctx.fillStyle = 'rgba(55,224,255,0.45)';
  roundRect(ctx, mx + (band - 0.07) * mw, 630, 0.14 * mw, 18, 8); ctx.fill();
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#37e0ff'); grad.addColorStop(0.6, '#ffd94d'); grad.addColorStop(1, '#e63b4e');
  ctx.fillStyle = grad;
  roundRect(ctx, mx, 630, Math.max(14, state.weight * mw), 18, 9); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 14px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(`WEIGHT ${Math.round(state.weight * 100)}  (wheel / ↑↓)`, mx, 622);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = 'rgba(220,240,252,0.85)';
  const spinLabel = state.spin < -0.1 ? '◀ in-turn curl' : state.spin > 0.1 ? 'out-turn curl ▶' : 'no handle';
  ctx.fillText(`HANDLE: ${spinLabel}  (A/D)`, mx, 672);
  // What to do right now.
  ctx.fillStyle = '#ffe9a8';
  ctx.font = `800 16.5px ${FONT}`; ctx.textAlign = 'left';
  wrapText(ctx, state.prompt, 972, 630, 252, 21);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let lineText = '', yy = y;
  for (const word of words) {
    const test = lineText ? `${lineText} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && lineText) {
      ctx.fillText(lineText, x, yy); lineText = word; yy += lineHeight;
    } else lineText = test;
  }
  if (lineText) ctx.fillText(lineText, x, yy);
}

function drawBanner(ctx, text) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,30,0.82)';
  const w = Math.min(980, 60 + text.length * 15);
  roundRect(ctx, 640 - w / 2, 150, w, 52, 14); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff3c4';
  ctx.font = `900 24px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(text, 640, 185);
  ctx.restore();
}

function panel(ctx, w, h) {
  ctx.fillStyle = 'rgba(5,15,26,0.86)';
  roundRect(ctx, 640 - w / 2, 360 - h / 2, w, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(55,224,255,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
}

function drawTitle(ctx, state) {
  panel(ctx, 860, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ee7ff'; ctx.font = `900 64px ${FONT}`;
  ctx.fillText('CARVELIGHT', 640, 218);
  ctx.fillStyle = '#ffffff'; ctx.font = `700 22px ${FONT}`;
  ctx.fillText('Sweeping carves glowing rivers into the ice.', 640, 258);
  ctx.fillText('Every later stone rides the rivers you carved.', 640, 290);
  ctx.font = `600 18px ${FONT}`; ctx.fillStyle = 'rgba(220,240,252,0.92)';
  const lines = [
    'Mouse aims · wheel sets weight · click releases the stone',
    'Hold SPACE (or mouse) to sweep: hold the line, carry the weight, carve the river',
    'A / D choose the handle — and lean the brush to bend a sliding stone',
    '1–4 shot calls: draw, guard, freeze, takeout · F fast-forward',
    `${ENDS_IN_MATCH} ends · ${STONES_PER_TEAM * 2} stones an end · hammer throws last`,
  ];
  lines.forEach((l, i) => ctx.fillText(l, 640, 338 + i * 31));
  ctx.fillStyle = '#ffd94d'; ctx.font = `900 21px ${FONT}`;
  ctx.fillText(`Rival skip: ${state.rivalName}   (5 rookie · 6 club · 7 champion)`, 640, 522);
  ctx.fillStyle = '#ffffff'; ctx.font = `900 26px ${FONT}`;
  ctx.fillText('CLICK OR PRESS SPACE TO PLAY', 640, 562);
}

function drawEndScore(ctx, state) {
  panel(ctx, 700, 400);
  ctx.textAlign = 'center';
  const r = state.lastEnd;
  ctx.fillStyle = '#7ee7ff'; ctx.font = `900 40px ${FONT}`;
  ctx.fillText(`END ${state.end} COUNTED`, 640, 238);
  ctx.fillStyle = '#ffffff'; ctx.font = `800 27px ${FONT}`;
  ctx.fillText(r.team === -1 ? 'Blank end — nobody counts, hammer stays'
    : `${TEAMS[r.team].name} score${r.team === 0 ? '' : 's'} ${r.points} — counting stones lit gold`, 640, 286);
  // End-by-end scoreboard in the sport's own spirit.
  ctx.font = `800 19px ${FONT}`;
  const colX = (e) => 545 + e * 62; // one column per end, total clear of the last
  ctx.fillStyle = 'rgba(220,240,252,0.8)';
  for (let e = 1; e <= ENDS_IN_MATCH; e++) ctx.fillText(`${e}`, colX(e - 1), 340);
  ctx.fillText('TOTAL', colX(ENDS_IN_MATCH) + 26, 340);
  [0, 1].forEach((team) => {
    const y = 382 + team * 44;
    ctx.fillStyle = TEAMS[team].stone; ctx.textAlign = 'right';
    ctx.fillText(team === 0 ? 'YOU' : state.rivalName, 500, y);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    for (let e = 0; e < ENDS_IN_MATCH; e++) {
      const s = state.endScores[e];
      ctx.fillText(s ? (s[team] ? `${s[team]}` : '·') : '–', colX(e), y);
    }
    ctx.font = `900 24px ${FONT}`;
    ctx.fillText(`${state.score[team]}`, colX(ENDS_IN_MATCH) + 26, y);
    ctx.font = `800 19px ${FONT}`;
  });
  ctx.fillStyle = '#ffd94d'; ctx.font = `900 22px ${FONT}`;
  ctx.fillText(state.end >= ENDS_IN_MATCH ? 'CLICK FOR THE FINAL RESULT'
    : `🔨 Hammer next end: ${TEAMS[state.nextHammer].name} · CLICK TO PLAY END ${state.end + 1}`, 640, 512);
}

function drawMatchEnd(ctx, state) {
  panel(ctx, 760, 420);
  ctx.textAlign = 'center';
  const won = state.score[0] > state.score[1];
  const tied = state.score[0] === state.score[1];
  ctx.fillStyle = '#ffd94d'; ctx.font = `900 54px ${FONT}`;
  ctx.fillText(tied ? 'DEAD LEVEL' : won ? '🏆 YOU TAKE THE MATCH' : `${state.rivalName} TAKES IT`, 640, 262);
  ctx.fillStyle = '#ffffff'; ctx.font = `900 40px ${FONT}`;
  ctx.fillText(`YOU ${state.score[0]} — ${state.score[1]} ${state.rivalName}`, 640, 330);
  ctx.font = `600 20px ${FONT}`; ctx.fillStyle = 'rgba(220,240,252,0.92)';
  ctx.fillText(`Rivers carved this match: ${state.riversCarved} brush-strokes of light`, 640, 382);
  ctx.fillText(won ? 'Your rivers ran true. The champion skip is waiting (7).'
    : 'Read the rivers earlier next time — the ice remembers every sweep.', 640, 416);
  ctx.fillStyle = '#7ee7ff'; ctx.font = `900 25px ${FONT}`;
  ctx.fillText('CLICK OR PRESS SPACE FOR A REMATCH', 640, 486);
}
