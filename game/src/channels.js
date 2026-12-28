// The twist, mechanically: sweeping carves a glowing river into the ice. A river is a chain of
// short segments; any later stone crossing one is steered along it and runs faster on the
// polished bed, so a line you swept in stone two is still working for you in stone sixteen.
export const MAX_RIVER_SEGMENTS = 1400;

export function makeRivers() { return []; }

// Lay one carved segment under the brush. Segments fade a little each end, never mid-end.
export function carveRiver(rivers, x1, y1, x2, y2, team) {
  if (Math.hypot(x2 - x1, y2 - y1) < 3) return;
  rivers.push({ x1, y1, x2, y2, team, depth: 1 });
  if (rivers.length > MAX_RIVER_SEGMENTS) rivers.splice(0, rivers.length - MAX_RIVER_SEGMENTS);
}

// Between ends the sheet is re-pebbled: rivers shallow out, the deepest lines survive.
export function shallowRivers(rivers) {
  for (const seg of rivers) seg.depth *= 0.45;
  return rivers.filter((seg) => seg.depth > 0.16);
}

function segmentPull(seg, x, y) {
  const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - seg.x1) * dx + (y - seg.y1) * dy) / len2));
  const px = seg.x1 + dx * t, py = seg.y1 + dy * t;
  const dist = Math.hypot(x - px, y - py);
  if (dist > 30) return null;
  const len = Math.sqrt(len2);
  return { dist, ux: dx / len, uy: dy / len, px, py, depth: seg.depth, team: seg.team };
}

// Steering + speed a stone feels from every river under it. Riding your own river is strong;
// riding the rival's still works — the ice does not care who carved it, which cuts both ways.
export function riverForceAt(rivers, x, y, vx, vy, team) {
  const speed = Math.hypot(vx, vy);
  if (speed < 4) return { ax: 0, ay: 0, polish: 0, riding: 0 };
  // Only the strongest segment under the stone steers it, so overlapping brush-strokes
  // deepen one river instead of stacking into a catapult.
  let best = null;
  for (const seg of rivers) {
    if (Math.abs(seg.x1 - x) > 70 || Math.abs(seg.y1 - y) > 70) continue; // quick reject
    const pull = segmentPull(seg, x, y);
    if (!pull) continue;
    const own = pull.team === team ? 1 : 0.72;
    const strength = (1 - pull.dist / 30) * pull.depth * own;
    if (!best || strength > best.strength) best = { ...pull, strength };
  }
  if (!best) return { ax: 0, ay: 0, polish: 0, riding: 0 };
  // Run faster along the polished bed, and get drawn toward the channel's heart-line.
  return {
    ax: best.ux * 6 * best.strength + (best.px - x) * 0.4 * best.strength,
    ay: best.uy * 6 * best.strength + (best.py - y) * 0.4 * best.strength,
    polish: best.strength,
    riding: best.strength,
  };
}

export function riverDepthNear(rivers, x, y) {
  let best = 0;
  for (const seg of rivers) {
    const pull = segmentPull(seg, x, y);
    if (pull) best = Math.max(best, (1 - pull.dist / 30) * pull.depth);
  }
  return best;
}
