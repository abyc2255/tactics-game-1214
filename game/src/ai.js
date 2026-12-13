// Enemy phase: each foe picks the reachable tile and target that hurts most.
import { COLS, ROWS } from './data.js';
import { attack, forecast, moveTiles, targetsInRange } from './rules.js';
import { alive, checkEnd, dist, log } from './state.js';

function bellTile(g) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
    if (g.map[y][x] === 'B') return { x, y };
  return null;
}

export function planEnemy(g, foe) {
  const bell = bellTile(g);
  let best = null;
  const tiles = [...moveTiles(g, foe).keys()].map(k => k.split(',').map(Number));
  tiles.push([foe.x, foe.y]);
  for (const [x, y] of tiles) {
    const ghost = { ...foe, x, y };
    for (const target of targetsInRange(g, ghost).foes) {
      const f = forecast(g, ghost, target);
      const score = f.dmg * 2 + (f.dmg >= target.hp ? 30 : 0) - f.counter + (target.cls === 'cleric' ? 4 : 0);
      if (!best || score > best.score) best = { x, y, target, score };
    }
    if (bell && dist(ghost, bell) === 1) {
      const score = 10 + (g.turn > 4 ? 8 : 0);
      if (!best || score > best.score) best = { x, y, bell: true, score };
    }
  }
  if (best) return best;
  // No shot: advance toward the nearest warden (or the bell late on).
  const wardens = alive(g, 'player');
  const goal = g.turn > 6 && bell ? bell
    : wardens.sort((a, b) => dist(foe, a) - dist(foe, b))[0];
  let dest = [foe.x, foe.y], bestD = 1e9;
  for (const [x, y] of tiles) {
    const d = goal ? Math.abs(x - goal.x) + Math.abs(y - goal.y) : 0;
    if (d < bestD) { bestD = d; dest = [x, y]; }
  }
  return { x: dest[0], y: dest[1], target: null };
}

export function actEnemy(g, foe) {
  if (foe.hp <= 0 || g.over) return;
  const plan = planEnemy(g, foe);
  foe.x = plan.x; foe.y = plan.y; foe.moved = true;
  if (plan.bell) {
    g.bellHp = Math.max(0, g.bellHp - 6);
    log(g, `${foe.name} cracks the Sunken Bell (${g.bellHp}/${g.bellMax}).`);
    checkEnd(g);
  } else if (plan.target && plan.target.hp > 0) {
    attack(g, foe, plan.target);
  } else {
    log(g, `${foe.name} advances through the flood.`);
  }
  foe.acted = true;
}
