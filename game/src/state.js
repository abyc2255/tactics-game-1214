// Battle state construction and small queries shared by rules, AI and render.
import { CLASSES, MISSIONS, TERRAIN, WARDENS } from './data.js';

let nextId = 1;
export function makeUnit(cls, name, side, x, y, level = 1) {
  const c = CLASSES[cls];
  const bonus = side === 'player' ? (level - 1) : 0;
  return {
    id: nextId++, cls, name, side, x, y, level,
    hp: c.hp + bonus * 3, maxHp: c.hp + bonus * 3,
    atk: c.atk + bonus, def: c.def, move: c.move,
    acted: false, moved: false, cooldown: 0, status: null, flash: 0,
  };
}

export function newBattle(missionIndex, seed = 7, levels = {}) {
  const m = MISSIONS[missionIndex];
  const units = [];
  m.wardens.forEach(([x, y], i) => {
    const w = WARDENS[i];
    units.push(makeUnit(w.cls, w.name, 'player', x, y, levels[w.name] || 1));
  });
  m.enemies.forEach(([cls, x, y], i) =>
    units.push(makeUnit(cls, CLASSES[cls].label.split(' ').pop() + ' ' + 'ABCDEF'[i], 'enemy', x, y)));
  let s = seed * 2654435761 % 4294967296;
  return {
    missionIndex, mission: m, map: m.map, units,
    turn: 1, phase: 'player', selectedId: null, hover: null,
    bellHp: 30, bellMax: 30, log: [m.intro], banner: null,
    over: null, stars: 0, kills: 0, undo: null,
    rng: () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; },
  };
}

export const alive = (g, side) => g.units.filter(u => u.hp > 0 && (!side || u.side === side));
export const unitAt = (g, x, y) => g.units.find(u => u.hp > 0 && u.x === x && u.y === y);
export const terrainAt = (g, x, y) => TERRAIN[g.map[y][x]];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function log(g, text) {
  g.log.push(text);
  if (g.log.length > 7) g.log.shift();
}

export function checkEnd(g) {
  if (g.over) return g.over;
  if (alive(g, 'enemy').length === 0) {
    g.over = 'victory';
    const survivors = alive(g, 'player').length;
    g.stars = 1 + (survivors >= 3 ? 1 : 0) + (g.turn <= 8 && g.bellHp >= 20 ? 1 : 0);
  } else if (alive(g, 'player').length === 0 || g.bellHp <= 0) {
    g.over = 'defeat';
  }
  return g.over;
}
