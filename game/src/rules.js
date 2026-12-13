// Movement ranges, attack ranges, combat forecasts and resolving actions.
import { CLASSES, COLS, ROWS } from './data.js';
import { alive, checkEnd, dist, log, terrainAt, unitAt } from './state.js';

export function moveTiles(g, unit) {
  const seen = new Map([[unit.x + ',' + unit.y, 0]]);
  const queue = [[unit.x, unit.y, 0]];
  while (queue.length) {
    const [x, y, spent] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const cost = terrainAt(g, nx, ny).cost;
      if (cost > 9) continue;
      const blocker = unitAt(g, nx, ny);
      if (blocker && blocker.side !== unit.side) continue;
      const total = spent + cost, key = nx + ',' + ny;
      if (total <= unit.move && (seen.get(key) === undefined || total < seen.get(key))) {
        seen.set(key, total); queue.push([nx, ny, total]);
      }
    }
  }
  for (const u of alive(g)) if (u.id !== unit.id) seen.delete(u.x + ',' + u.y);
  return seen;
}

export function rangeOf(g, unit) {
  const [lo, hi] = CLASSES[unit.cls].range;
  return [lo, hi + (terrainAt(g, unit.x, unit.y).rangeBonus && hi > 1 ? 1 : 0)];
}

export function targetsInRange(g, unit) {
  const [lo, hi] = rangeOf(g, unit);
  const foes = alive(g, unit.side === 'player' ? 'enemy' : 'player')
    .filter(u => { const d = dist(unit, u); return d >= lo && d <= hi; });
  const allies = CLASSES[unit.cls].heals
    ? alive(g, unit.side).filter(u => u.id !== unit.id && u.hp < u.maxHp && dist(unit, u) <= 2) : [];
  return { foes, allies };
}

export function forecast(g, attacker, defender, bonus = 0, ignoreDef = false) {
  const cover = terrainAt(g, defender.x, defender.y).def;
  const dmg = Math.max(1, attacker.atk + bonus - (ignoreDef ? 0 : defender.def + cover));
  const hit = Math.max(55, 95 - cover * 8 - (defender.status === 'swift' ? 10 : 0));
  const [lo, hi] = rangeOf(g, defender);
  const d = dist(attacker, defender);
  const counter = defender.hp - dmg > 0 && d >= lo && d <= hi
    ? Math.max(1, defender.atk - attacker.def - terrainAt(g, attacker.x, attacker.y).def) : 0;
  return { dmg, hit, counter, cover };
}

function strike(g, attacker, defender, bonus = 0, ignoreDef = false) {
  const f = forecast(g, attacker, defender, bonus, ignoreDef);
  if (g.rng() * 100 < f.hit) {
    defender.hp = Math.max(0, defender.hp - f.dmg); defender.flash = 8;
    log(g, `${attacker.name} hits ${defender.name} for ${f.dmg}${defender.hp === 0 ? ' — down!' : ''}`);
    if (defender.hp === 0 && attacker.side === 'player') g.kills++;
    return f;
  }
  log(g, `${attacker.name} misses ${defender.name}.`);
  return { ...f, dmg: 0, counter: 0 };
}

export function attack(g, attacker, defender) {
  const f = strike(g, attacker, defender);
  if (f.counter > 0 && defender.hp > 0 && g.rng() * 100 < 85) {
    attacker.hp = Math.max(0, attacker.hp - f.counter); attacker.flash = 8;
    log(g, `${defender.name} counters for ${f.counter}.`);
  }
  attacker.acted = true;
  checkEnd(g);
}

export function heal(g, cleric, ally) {
  const amount = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += amount; ally.flash = 8;
  log(g, `${cleric.name} mends ${ally.name} for ${amount}.`);
  cleric.acted = true;
}

export function useSpecial(g, unit, target) {
  const c = CLASSES[unit.cls];
  unit.cooldown = 3; unit.acted = true;
  if (unit.cls === 'blade') strike(g, unit, target, 5, true);
  else if (unit.cls === 'archer') {
    for (const u of alive(g, 'enemy').filter(u => dist(u, target) <= 1)) {
      u.hp = Math.max(0, u.hp - 6); u.flash = 8;
      if (u.hp === 0) g.kills++;
    }
    log(g, `${unit.name}'s Cross Volley rakes the knot of foes.`);
  } else if (unit.cls === 'mage') {
    for (const u of alive(g, 'enemy').filter(u => Math.abs(u.x - target.x) <= 1 && Math.abs(u.y - target.y) <= 1)) {
      u.hp = Math.max(0, u.hp - 7); u.flash = 8; u.status = 'burning';
      if (u.hp === 0) g.kills++;
    }
    log(g, `${unit.name} blooms an Ember Nova — foes burn.`);
  } else if (unit.cls === 'cleric') {
    for (const u of alive(g, 'player').filter(u => dist(u, unit) <= 1)) {
      u.hp = Math.min(u.maxHp, u.hp + 10); u.flash = 8;
    }
    log(g, `${unit.name} raises a Sanctuary.`);
  }
  log(g, `${c.special} spent; ready again in 3 turns.`);
  checkEnd(g);
}

export function tickStatuses(g, side) {
  for (const u of alive(g, side)) {
    if (u.status === 'burning') {
      u.hp = Math.max(0, u.hp - 3); u.flash = 8;
      log(g, `${u.name} burns for 3.`);
      if (u.hp === 0 && side === 'enemy') g.kills++;
    }
    u.status = null;
    if (u.cooldown > 0) u.cooldown--;
  }
  checkEnd(g);
}
