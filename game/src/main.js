// Input, turn flow, sound and deterministic screenshot setups.
import { CLASSES } from './data.js';
import { actEnemy } from './ai.js';
import { attack, forecast, heal, moveTiles, targetsInRange, tickStatuses, useSpecial } from './rules.js';
import { draw, BUTTONS, OX, OY, TILE } from './render.js';
import { alive, checkEnd, log, newBattle, unitAt } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let levels = {};
let g = newBattle(0, Number(params.get('seed') || 7), levels);
let specialArmed = false;
let audio = null;

function beep(freq, dur = 0.09, type = 'sine', gain = 0.05) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), v = audio.createGain();
    o.type = type; o.frequency.value = freq;
    v.gain.setValueAtTime(gain, audio.currentTime);
    v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(v).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* sound is decoration */ }
}
const sfx = {
  select: () => beep(660), move: () => beep(440, 0.07, 'triangle'),
  hit: () => beep(160, 0.14, 'sawtooth', 0.07), heal: () => { beep(880); setTimeout(() => beep(1174), 90); },
  bell: () => beep(523, 0.5, 'sine', 0.08), turn: () => beep(330, 0.12, 'triangle'),
};

const selected = () => g.units.find(u => u.id === g.selectedId && u.hp > 0);

function forecastInfo() {
  const sel = selected();
  if (!sel || !g.hover || g.phase !== 'player') return null;
  const target = unitAt(g, g.hover.x, g.hover.y);
  if (!target || target.id === sel.id) return null;
  const { foes, allies } = targetsInRange(g, sel);
  if (allies.includes(target)) return { attacker: sel, defender: target, healing: true };
  if (foes.includes(target)) return { attacker: sel, defender: target, f: forecast(g, sel, target, specialArmed && sel.cls === 'blade' ? 5 : 0, specialArmed && sel.cls === 'blade') };
  return null;
}

function afterAction() {
  checkEnd(g);
  if (g.over === 'victory') sfx.bell();
  const sel = selected();
  if (!sel || sel.acted) {
    g.selectedId = null; specialArmed = false;
    const next = alive(g, 'player').find(u => !u.acted);
    if (next && !g.over) g.selectedId = next.id;
  }
}

function endPlayerTurn() {
  if (g.phase !== 'player' || g.over) return;
  g.phase = 'enemy'; g.selectedId = null; specialArmed = false;
  g.banner = 'The Flood Strikes';
  sfx.turn();
  tickStatuses(g, 'enemy');
  const foes = alive(g, 'enemy');
  foes.forEach((foe, i) => setTimeout(() => {
    actEnemy(g, foe);
    if (foe.hp > 0) sfx.hit();
    if (i === foes.length - 1) setTimeout(startPlayerTurn, 650);
  }, 800 + i * 750));
  if (!foes.length) startPlayerTurn();
}

function startPlayerTurn() {
  if (g.over) { g.banner = null; return; }
  g.turn++; g.phase = 'player'; g.banner = null; g.undo = null;
  for (const u of alive(g)) { u.acted = false; u.moved = false; }
  tickStatuses(g, 'player');
  log(g, `— Turn ${g.turn}: the wardens move.`);
  const first = alive(g, 'player')[0];
  g.selectedId = first ? first.id : null;
  sfx.turn();
}

function nextMission() {
  if (g.over === 'victory') {
    for (const u of alive(g, 'player')) levels[u.name] = (levels[u.name] || 1) + 1;
    const idx = g.missionIndex < 2 ? g.missionIndex + 1 : 0;
    if (idx === 0) levels = {};
    g = newBattle(idx, 7 + idx * 13, levels);
  } else {
    g = newBattle(g.missionIndex, 7 + g.missionIndex * 13, levels);
  }
  g.selectedId = alive(g, 'player')[0].id;
}

function clickTile(x, y) {
  if (g.over) { nextMission(); return; }
  if (g.phase !== 'player') return;
  const clicked = unitAt(g, x, y);
  const sel = selected();
  if (sel && !sel.acted && clicked && clicked.id !== sel.id) {
    const { foes, allies } = targetsInRange(g, sel);
    if (specialArmed && foes.includes(clicked)) { useSpecial(g, sel, clicked); sfx.hit(); afterAction(); return; }
    if (allies.includes(clicked)) { heal(g, sel, clicked); sfx.heal(); afterAction(); return; }
    if (foes.includes(clicked)) { attack(g, sel, clicked); sfx.hit(); afterAction(); return; }
  }
  if (clicked && clicked.side === 'player' && !clicked.acted) {
    g.selectedId = clicked.id; specialArmed = false; sfx.select(); return;
  }
  if (sel && !sel.moved && !sel.acted && moveTiles(g, sel).has(x + ',' + y)) {
    g.undo = { id: sel.id, x: sel.x, y: sel.y };
    sel.x = x; sel.y = y; sel.moved = true; sfx.move();
    log(g, `${sel.name} takes position.`);
  }
}

function clickButton(id) {
  const sel = selected();
  if (id === 'end') { endPlayerTurn(); return; }
  if (!sel || sel.acted || g.phase !== 'player') return;
  if (id === 'wait') { sel.acted = true; log(g, `${sel.name} holds the line.`); afterAction(); }
  if (id === 'undo' && g.undo && g.undo.id === sel.id) {
    sel.x = g.undo.x; sel.y = g.undo.y; sel.moved = false; g.undo = null; sfx.select();
  }
  if (id === 'special' && sel.cooldown === 0) {
    if (sel.cls === 'cleric') { useSpecial(g, sel, sel); sfx.heal(); afterAction(); }
    else { specialArmed = !specialArmed; log(g, specialArmed ? `${CLASSES[sel.cls].special} armed — pick a foe in range.` : 'Special lowered.'); sfx.select(); }
  }
}

canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  const x = Math.floor((mx - OX) / TILE), y = Math.floor((my - OY) / TILE);
  g.hover = x >= 0 && x < 10 && y >= 0 && y < 8 ? { x, y } : null;
});
canvas.addEventListener('click', e => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  for (const b of BUTTONS)
    if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h && !g.over) { clickButton(b.id); return; }
  const x = Math.floor((mx - OX) / TILE), y = Math.floor((my - OY) / TILE);
  if (x >= 0 && x < 10 && y >= 0 && y < 8) clickTile(x, y);
  else if (g.over) nextMission();
});
window.addEventListener('keydown', e => {
  if (e.key === 'e' || e.key === 'E') endPlayerTurn();
  if (e.key === 'Enter' && g.over) nextMission();
  if (e.key === 'Tab') {
    e.preventDefault();
    const ready = alive(g, 'player').filter(u => !u.acted);
    if (ready.length) {
      const i = ready.findIndex(u => u.id === g.selectedId);
      g.selectedId = ready[(i + 1) % ready.length].id; sfx.select();
    }
  }
  if (e.key === 'Escape') { specialArmed = false; g.selectedId = null; }
});

// Deterministic screenshot scenes: real game state, posed mid-battle.
function poseShot(name) {
  if (name === 'move') {
    g = newBattle(0, 7, {});
    const mara = g.units[0]; mara.x = 3; mara.y = 4;
    g.units[1].x = 2; g.units[1].y = 6; g.units[2].x = 4; g.units[2].y = 6; g.units[3].x = 3; g.units[3].y = 5;
    const husk = g.units.find(u => u.name === 'Husk A'); husk.x = 6; husk.y = 3; husk.hp = 11;
    g.turn = 3; g.selectedId = mara.id; g.hover = { x: 6, y: 3 };
    log(g, 'Mara holds the causeway.'); log(g, 'Ivo wounded Husk A for 7.');
  } else if (name === 'attack') {
    g = newBattle(1, 11, { Mara: 2, Ivo: 2, Sef: 2, Noor: 2 });
    const ivo = g.units[1]; ivo.x = 4; ivo.y = 3;
    g.units[0].x = 3; g.units[0].y = 4; g.units[2].x = 2; g.units[2].y = 5; g.units[3].x = 3; g.units[3].y = 6;
    const brute = g.units.find(u => u.cls === 'brute'); brute.x = 6; brute.y = 3; brute.hp = 24;
    const husk = g.units.find(u => u.cls === 'husk'); husk.x = 5; husk.y = 5; husk.hp = 9; husk.status = 'burning';
    g.turn = 4; g.selectedId = ivo.id; g.hover = { x: 6, y: 3 };
    log(g, 'Sef blooms an Ember Nova — foes burn.'); log(g, 'Ivo draws on the Chain Brute.');
  } else if (name === 'enemy') {
    g = newBattle(2, 19, { Mara: 3, Ivo: 3, Sef: 3, Noor: 3 });
    g.units[0].x = 4; g.units[0].y = 5; g.units[0].hp = 21;
    g.units[1].x = 3; g.units[1].y = 6; g.units[2].x = 5; g.units[2].y = 6; g.units[3].x = 4; g.units[3].y = 7;
    const wraith = g.units.find(u => u.cls === 'wraith'); wraith.x = 6; wraith.y = 3; wraith.hp = 31;
    g.turn = 5; g.phase = 'enemy'; g.banner = 'The Flood Strikes'; g.bellHp = 24;
    log(g, 'Bell Wraith cracks the Sunken Bell (24/30).');
    log(g, 'Chain Brute advances through the flood.');
  } else if (name === 'victory') {
    g = newBattle(2, 19, { Mara: 3, Ivo: 3, Sef: 3, Noor: 3 });
    g.units[0].x = 5; g.units[0].y = 4; g.units[1].x = 4; g.units[1].y = 5;
    g.units[2].x = 3; g.units[2].y = 6; g.units[3].x = 4; g.units[3].y = 7;
    for (const u of g.units) if (u.side === 'enemy') u.hp = 0;
    g.turn = 7; g.kills = 6; g.bellHp = 24; checkEnd(g);
    log(g, 'Bell Wraith down — the crown breaks.');
  }
}
if (params.get('shot')) { canvas.style.width = '100vw'; canvas.style.height = '100vh'; poseShot(params.get('shot')); }
else g.selectedId = alive(g, 'player')[0].id;

function frame(time) {
  for (const u of g.units) if (u.flash > 0) u.flash--;
  draw(ctx, g, time, forecastInfo());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
