// All drawing: board, terrain, units, highlights, side panel and overlays.
import { CLASSES, COLS, ROWS, TERRAIN } from './data.js';
import { moveTiles, rangeOf, targetsInRange } from './rules.js';
import { alive, terrainAt } from './state.js';

export const TILE = 72, OX = 28, OY = 96;
export const tileCenter = (x, y) => [OX + x * TILE + TILE / 2, OY + y * TILE + TILE / 2];

function speckle(ctx, x, y, seed, color, n = 7) {
  ctx.fillStyle = color;
  let s = seed * 9301 + 49297;
  for (let i = 0; i < n; i++) {
    s = (s * 233280 + 9301) % 233280;
    const px = OX + x * TILE + 6 + (s % 60), py = OY + y * TILE + 6 + ((s >> 4) % 60);
    ctx.fillRect(px, py, 3, 2);
  }
}

function drawTerrain(ctx, g, time) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const ch = g.map[y][x], t = TERRAIN[ch];
    const px = OX + x * TILE, py = OY + y * TILE;
    ctx.fillStyle = (x + y) % 2 ? t.color : t.alt;
    ctx.fillRect(px, py, TILE, TILE);
    speckle(ctx, x, y, x * 31 + y * 17 + 3, 'rgba(0,0,0,0.16)');
    ctx.strokeStyle = 'rgba(10,20,24,0.35)'; ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
    const [cx, cy] = tileCenter(x, y);
    if (ch === 'w') {
      ctx.strokeStyle = 'rgba(160,225,240,0.55)'; ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        const off = Math.sin(time / 700 + x + i) * 3;
        ctx.moveTo(px + 10 + off, cy + i * 16);
        ctx.quadraticCurveTo(cx, cy + i * 16 - 6, px + TILE - 10 + off, cy + i * 16);
        ctx.stroke();
      }
    } else if (ch === 'f') {
      for (const [dx, dy, s] of [[-16, 8, 1], [14, 12, .8], [0, -12, 1.15]]) {
        ctx.fillStyle = '#4a3421'; ctx.fillRect(cx + dx - 2, cy + dy + 8 * s, 4, 10 * s);
        ctx.fillStyle = '#1e6b4a';
        ctx.beginPath(); ctx.moveTo(cx + dx, cy + dy - 24 * s);
        ctx.lineTo(cx + dx - 15 * s, cy + dy + 12 * s); ctx.lineTo(cx + dx + 15 * s, cy + dy + 12 * s);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2b8a5e';
        ctx.beginPath(); ctx.moveTo(cx + dx, cy + dy - 24 * s);
        ctx.lineTo(cx + dx - 8 * s, cy + dy + 2 * s); ctx.lineTo(cx + dx + 8 * s, cy + dy + 2 * s);
        ctx.closePath(); ctx.fill();
      }
    } else if (ch === 'h') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.moveTo(px + 8, py + TILE - 10); ctx.lineTo(cx, py + 14); ctx.lineTo(px + TILE - 8, py + TILE - 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a49b6d';
      ctx.beginPath(); ctx.moveTo(px + 16, py + TILE - 10); ctx.lineTo(cx, py + 22); ctx.lineTo(px + TILE - 16, py + TILE - 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8e0c8'; ctx.beginPath(); ctx.moveTo(cx - 7, py + 30); ctx.lineTo(cx, py + 22); ctx.lineTo(cx + 7, py + 30); ctx.lineTo(cx, py + 34); ctx.closePath(); ctx.fill();
    } else if (ch === 'r') {
      ctx.fillStyle = '#8b9099';
      ctx.fillRect(px + 12, py + 18, 9, 38); ctx.fillRect(px + TILE - 22, py + 26, 9, 30);
      ctx.fillRect(px + 8, py + 12, 17, 7); ctx.fillRect(px + TILE - 26, py + 20, 17, 7);
      ctx.fillStyle = '#6d727b'; ctx.fillRect(px + 26, py + TILE - 18, 22, 8);
    } else if (ch === 'B') {
      const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
      glow.addColorStop(0, 'rgba(242,193,78,0.55)'); glow.addColorStop(1, 'rgba(242,193,78,0)');
      ctx.fillStyle = glow; ctx.fillRect(px - 16, py - 16, TILE + 32, TILE + 32);
      ctx.strokeStyle = '#5a4517'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(px + 8, py + 14); ctx.lineTo(px + TILE - 8, py + 14); ctx.stroke();
      ctx.fillStyle = '#e8b93e';
      ctx.beginPath(); ctx.moveTo(cx - 17, cy + 20); ctx.quadraticCurveTo(cx - 15, cy - 16, cx, cy - 20);
      ctx.quadraticCurveTo(cx + 15, cy - 16, cx + 17, cy + 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b98a24'; ctx.fillRect(cx - 19, cy + 18, 38, 6);
      ctx.fillStyle = '#7a5c16'; ctx.beginPath(); ctx.arc(cx, cy + 28, 5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(cx - 9, cy - 12, 5, 22);
    }
  }
}

function drawHighlights(ctx, g) {
  const sel = g.units.find(u => u.id === g.selectedId);
  if (!sel || sel.hp <= 0 || g.phase !== 'player' || g.over) return;
  if (!sel.moved) {
    for (const key of moveTiles(g, sel).keys()) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillStyle = 'rgba(70,200,255,0.30)';
      ctx.fillRect(OX + x * TILE + 3, OY + y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = 'rgba(150,225,255,0.85)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(OX + x * TILE + 3, OY + y * TILE + 3, TILE - 6, TILE - 6);
      ctx.fillStyle = 'rgba(220,245,255,0.9)';
      ctx.beginPath(); ctx.arc(OX + x * TILE + TILE / 2, OY + y * TILE + TILE / 2, 4, 0, 7); ctx.fill();
    }
  }
  const { foes, allies } = targetsInRange(g, sel);
  for (const u of foes) {
    ctx.strokeStyle = '#ff5347'; ctx.lineWidth = 3;
    ctx.strokeRect(OX + u.x * TILE + 4, OY + u.y * TILE + 4, TILE - 8, TILE - 8);
    ctx.fillStyle = 'rgba(255,60,45,0.20)';
    ctx.fillRect(OX + u.x * TILE + 4, OY + u.y * TILE + 4, TILE - 8, TILE - 8);
  }
  for (const u of allies) {
    ctx.strokeStyle = '#5be37d'; ctx.lineWidth = 3;
    ctx.strokeRect(OX + u.x * TILE + 4, OY + u.y * TILE + 4, TILE - 8, TILE - 8);
  }
  if (g.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
    ctx.strokeRect(OX + g.hover.x * TILE + 1, OY + g.hover.y * TILE + 1, TILE - 2, TILE - 2);
  }
}

function drawUnit(ctx, g, u, time) {
  const c = CLASSES[u.cls];
  const [cx, cy] = tileCenter(u.x, u.y);
  const bob = Math.sin(time / 480 + u.id * 1.7) * 1.6;
  const grey = u.side === 'player' && u.acted && g.phase === 'player';
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 26, 20, 6, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? '#ffd95e' : '#ff6b5e'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(cx, cy + 25, 23, 7, 0, 0, 7); ctx.stroke();
  ctx.globalAlpha = grey ? 0.55 : 1;
  // cloak
  ctx.fillStyle = u.flash > 0 ? '#ffffff' : c.cloak;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 22 + bob);
  ctx.quadraticCurveTo(cx + 19, cy - 8 + bob, cx + 15, cy + 24);
  ctx.lineTo(cx - 15, cy + 24);
  ctx.quadraticCurveTo(cx - 19, cy - 8 + bob, cx, cy - 22 + bob);
  ctx.fill();
  ctx.fillStyle = c.trim; ctx.fillRect(cx - 13, cy + 14, 26, 4);
  // head + hood
  ctx.fillStyle = u.side === 'enemy' ? '#c9d4d1' : '#f0c8a0';
  ctx.beginPath(); ctx.arc(cx, cy - 16 + bob, 9, 0, 7); ctx.fill();
  ctx.fillStyle = c.cloak;
  ctx.beginPath(); ctx.arc(cx, cy - 19 + bob, 10, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(cx, cy - 16 + bob); ctx.fill();
  ctx.fillStyle = '#18242c';
  ctx.fillRect(cx - 5, cy - 17 + bob, 3, 3); ctx.fillRect(cx + 2, cy - 17 + bob, 3, 3);
  // weapon
  ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const wx = cx + 16, wy = cy - 2 + bob;
  if (c.weapon === 'sword' || c.weapon === 'scythe') {
    ctx.beginPath(); ctx.moveTo(wx - 6, wy + 12); ctx.lineTo(wx + 8, wy - 18); ctx.stroke();
    if (c.weapon === 'scythe') { ctx.beginPath(); ctx.arc(wx + 2, wy - 18, 11, -0.4, 1.8); ctx.stroke(); }
  } else if (c.weapon === 'bow') {
    ctx.strokeStyle = '#8a5a33'; ctx.beginPath(); ctx.arc(wx, wy - 4, 15, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = '#e8e0c8'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(wx + 5, wy - 18); ctx.lineTo(wx + 5, wy + 10); ctx.stroke();
  } else if (c.weapon === 'staff' || c.weapon === 'mace') {
    ctx.strokeStyle = '#8a5a33'; ctx.beginPath(); ctx.moveTo(wx - 4, wy + 16); ctx.lineTo(wx + 4, wy - 16); ctx.stroke();
    ctx.fillStyle = c.weapon === 'staff' ? '#f2994a' : '#7fd4e6';
    ctx.beginPath(); ctx.arc(wx + 5, wy - 19, 6, 0, 7); ctx.fill();
  } else if (c.weapon === 'claw') {
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 12, wy - 8);
    ctx.moveTo(wx, wy + 6); ctx.lineTo(wx + 13, wy + 2); ctx.stroke();
  } else if (c.weapon === 'chain') {
    ctx.strokeStyle = '#9aa4ae'; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(wx - 6, wy + 4); ctx.quadraticCurveTo(wx + 16, wy - 8, wx + 10, wy + 14); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#6d727b'; ctx.beginPath(); ctx.arc(wx + 10, wy + 16, 7, 0, 7); ctx.fill();
  } else if (c.weapon === 'spit') {
    ctx.fillStyle = '#b7e26b'; ctx.beginPath(); ctx.arc(wx + 4, wy - 6, 6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (c.boss) {
    ctx.fillStyle = '#e8b93e';
    ctx.beginPath(); ctx.moveTo(cx - 10, cy - 30 + bob); ctx.lineTo(cx - 5, cy - 38 + bob);
    ctx.lineTo(cx, cy - 31 + bob); ctx.lineTo(cx + 5, cy - 38 + bob); ctx.lineTo(cx + 10, cy - 30 + bob);
    ctx.closePath(); ctx.fill();
  }
  if (u.status === 'burning') {
    ctx.fillStyle = '#f2994a'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('▲', cx - 18, cy - 14 + bob);
  }
  // name + hp
  ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,16,20,0.72)';
  const label = u.name + (u.side === 'player' && u.level > 1 ? ' Lv' + u.level : '');
  ctx.fillRect(cx - 26, cy + 29, 52, 13);
  ctx.fillStyle = '#f4ecd8'; ctx.fillText(label, cx, cy + 39);
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(cx - 22, cy - 36 + bob, 44, 6);
  ctx.fillStyle = u.hp / u.maxHp > 0.4 ? '#5be37d' : '#ff5347';
  ctx.fillRect(cx - 21, cy - 35 + bob, 42 * Math.max(0, u.hp / u.maxHp), 4);
  if (g.selectedId === u.id) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    const p = 3 + Math.sin(time / 200) * 2;
    ctx.strokeRect(OX + u.x * TILE + p, OY + u.y * TILE + p, TILE - 2 * p, TILE - 2 * p);
  }
}

export const BUTTONS = [
  { id: 'special', label: 'Special', x: 792, y: 470, w: 140, h: 38 },
  { id: 'wait', label: 'Wait', x: 944, y: 470, w: 100, h: 38 },
  { id: 'undo', label: 'Undo move', x: 1056, y: 470, w: 110, h: 38 },
  { id: 'end', label: 'End Turn  (E)', x: 792, y: 518, w: 374, h: 44 },
];

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,28,36,0.92)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
}

function drawPanel(ctx, g, forecastInfo) {
  panel(ctx, 772, 96, 480, 576);
  const sel = g.units.find(u => u.id === g.selectedId) ||
    (g.hover && g.units.find(u => u.hp > 0 && u.x === g.hover.x && u.y === g.hover.y));
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 21px Georgia';
  ctx.fillText(g.mission.title, 792, 128);
  ctx.fillStyle = '#cfe3dd'; ctx.font = '14px Georgia';
  ctx.fillText(`Turn ${g.turn}   ·   ${g.phase === 'player' ? 'Wardens to act' : 'The flood strikes'}   ·   Bell ${g.bellHp}/${g.bellMax}`, 792, 152);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(792, 162, 440, 7);
  ctx.fillStyle = '#e8b93e'; ctx.fillRect(792, 162, 440 * g.bellHp / g.bellMax, 7);
  ctx.fillStyle = '#9fb8b0'; ctx.font = 'italic 13px Georgia';
  ctx.fillText('Defeat every foe. If the Bell falls, the tide wins.', 792, 188);

  if (sel) {
    const c = CLASSES[sel.cls], t = terrainAt(g, sel.x, sel.y);
    const [lo, hi] = rangeOf(g, sel);
    ctx.fillStyle = c.cloak; ctx.beginPath(); ctx.roundRect(792, 204, 440, 58, 8); ctx.fill();
    ctx.fillStyle = '#fff8e8'; ctx.font = 'bold 24px Georgia';
    ctx.fillText(sel.name, 808, 232);
    ctx.font = '15px Georgia';
    ctx.fillText(`${c.label}${sel.side === 'player' ? ' · Lv' + sel.level : ''} · on ${t.name}${t.def ? ' (+' + t.def + ' def)' : ''}`, 808, 252);
    ctx.textAlign = 'right'; ctx.font = 'bold 20px Georgia';
    ctx.fillText(`${sel.hp}/${sel.maxHp} HP`, 1216, 234); ctx.textAlign = 'left';
    ctx.fillStyle = '#e6f0ea'; ctx.font = '16px Georgia';
    ctx.fillText(`Move ${sel.move}    Range ${lo}–${hi}    Atk ${sel.atk}    Def ${sel.def}`, 792, 292);
    if (sel.side === 'player') {
      ctx.fillStyle = sel.cooldown ? '#8fa5a0' : '#f2c14e'; ctx.font = 'bold 15px Georgia';
      ctx.fillText(sel.cooldown ? `${c.special} — ready in ${sel.cooldown}` : `${c.special} ready`, 792, 318);
      ctx.fillStyle = '#b9cdc6'; ctx.font = '13px Georgia';
      ctx.fillText(c.specialText, 792, 338);
    }
  } else {
    ctx.fillStyle = '#b9cdc6'; ctx.font = '15px Georgia';
    ctx.fillText('Click a warden. Blue tiles are reachable;', 792, 232);
    ctx.fillText('red frames are foes in range. Forest and', 792, 254);
    ctx.fillText('ruins grant cover, hills stretch ranged shots.', 792, 276);
  }

  if (forecastInfo) {
    panel(ctx, 792, 352, 440, 104);
    const { attacker, defender, f, healing } = forecastInfo;
    ctx.fillStyle = '#ff8a7a'; ctx.font = 'bold 17px Georgia';
    ctx.fillText(healing ? `${attacker.name} mends ${defender.name}` : `${attacker.name}  →  ${defender.name}`, 808, 380);
    ctx.fillStyle = '#e6f0ea'; ctx.font = '16px Georgia';
    if (healing) ctx.fillText(`Restore ${Math.min(12, defender.maxHp - defender.hp)} HP. Click to confirm.`, 808, 406);
    else {
      ctx.fillText(`Damage ${f.dmg}   ·   Hit ${f.hit}%   ·   Cover +${f.cover}`, 808, 406);
      ctx.fillText(f.counter ? `Counter ${f.counter} if they survive.` : 'No counter — out of their reach.', 808, 430);
    }
  }

  for (const b of BUTTONS) {
    const active = b.id === 'end' ? g.phase === 'player' && !g.over
      : !!(sel && sel.side === 'player' && !sel.acted && g.phase === 'player' && !g.over &&
           (b.id !== 'special' || sel.cooldown === 0) && (b.id !== 'undo' || g.undo));
    ctx.fillStyle = b.id === 'end' ? (active ? '#c8452c' : '#5a3a34') : (active ? '#1f4d5e' : '#22333c');
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.5)'; ctx.stroke();
    ctx.fillStyle = active ? '#fff8e8' : '#7d929b';
    ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 6);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = '#9fb8b0'; ctx.font = 'bold 13px Georgia';
  ctx.fillText('CHRONICLE', 792, 592);
  ctx.font = '13.5px Georgia'; ctx.fillStyle = '#d7e6df';
  g.log.slice(-4).forEach((line, i) => ctx.fillText('· ' + line.slice(0, 60), 792, 614 + i * 18));
}

function drawHeader(ctx, g) {
  ctx.fillStyle = '#0b1c26'; ctx.fillRect(0, 0, 1280, 84);
  ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 30px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('Wardens of the Sunken Bell', 28, 42);
  ctx.fillStyle = '#9fb8b0'; ctx.font = 'italic 14px Georgia';
  ctx.fillText('turn-based tactics on a drowned causeway', 28, 66);
  // turn order strip
  const order = [...alive(g)].sort((a, b) =>
    (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
  ctx.font = 'bold 12px Georgia'; ctx.fillStyle = '#9fb8b0';
  ctx.fillText('TURN ORDER', 560, 26);
  order.slice(0, 11).forEach((u, i) => {
    const x = 560 + i * 62, y = 34;
    ctx.fillStyle = CLASSES[u.cls].cloak;
    ctx.beginPath(); ctx.roundRect(x, y, 54, 40, 7); ctx.fill();
    if (u.acted && u.side === 'player') { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.roundRect(x, y, 54, 40, 7); ctx.fill(); }
    ctx.strokeStyle = g.selectedId === u.id ? '#fff' : 'rgba(242,193,78,0.4)';
    ctx.lineWidth = g.selectedId === u.id ? 2.5 : 1; ctx.stroke();
    ctx.fillStyle = u.cls === 'cleric' ? '#274b5e' : '#fff8e8'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(u.name.slice(0, 7), x + 27, y + 17);
    ctx.font = '11px Georgia'; ctx.fillText(u.hp + ' HP', x + 27, y + 32);
    ctx.textAlign = 'left';
  });
}

export function draw(ctx, g, time, forecastInfo) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#102a38'); grad.addColorStop(1, '#0a1a24');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
  drawHeader(ctx, g);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18;
  ctx.fillStyle = '#0d222e'; ctx.fillRect(OX - 6, OY - 6, COLS * TILE + 12, ROWS * TILE + 12);
  ctx.restore();
  drawTerrain(ctx, g, time);
  drawHighlights(ctx, g);
  for (const u of [...alive(g)].sort((a, b) => a.y - b.y)) drawUnit(ctx, g, u, time);
  drawPanel(ctx, g, forecastInfo);
  if (g.banner) {
    ctx.fillStyle = 'rgba(6,14,20,0.62)'; ctx.fillRect(0, 300, 1280, 110);
    ctx.fillStyle = '#f2c14e'; ctx.font = 'bold 44px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(g.banner, 640, 368); ctx.textAlign = 'left';
  }
  if (g.over) {
    ctx.fillStyle = 'rgba(6,14,20,0.72)'; ctx.fillRect(0, 0, 1280, 720);
    panel(ctx, 340, 180, 600, 330);
    ctx.textAlign = 'center';
    ctx.fillStyle = g.over === 'victory' ? '#f2c14e' : '#ff6b5e';
    ctx.font = 'bold 52px Georgia';
    ctx.fillText(g.over === 'victory' ? 'The Bell Holds' : 'The Tide Takes All', 640, 268);
    if (g.over === 'victory') {
      ctx.font = '44px Georgia'; ctx.fillStyle = '#ffd95e';
      ctx.fillText('★'.repeat(g.stars) + '☆'.repeat(3 - g.stars), 640, 330);
    }
    ctx.fillStyle = '#e6f0ea'; ctx.font = '19px Georgia';
    ctx.fillText(`${g.mission.title} · ${g.turn} turns · ${g.kills} foes felled · Bell ${g.bellHp}/${g.bellMax}`, 640, 382);
    ctx.fillText(g.over === 'victory'
      ? (g.missionIndex < 2 ? 'Wardens level up. Click or press Enter for the next map.' : 'Campaign complete — the causeway is quiet. Enter to play again.')
      : 'Click or press Enter to try the map again.', 640, 420);
    ctx.textAlign = 'left';
  }
}
