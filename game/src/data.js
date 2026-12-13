// Static design data: terrain, unit classes and the three campaign maps.
export const COLS = 10, ROWS = 8;

export const TERRAIN = {
  '.': { name: 'Causeway', cost: 1, def: 0, color: '#3d5a52', alt: '#42635a' },
  's': { name: 'Silt', cost: 1, def: 0, color: '#8a7a52', alt: '#937f55' },
  'f': { name: 'Reedwood', cost: 2, def: 2, color: '#274d3a', alt: '#2b5540' },
  'h': { name: 'Bell Hill', cost: 2, def: 1, rangeBonus: 1, color: '#6d6a4a', alt: '#75724f' },
  'r': { name: 'Ruins', cost: 2, def: 2, color: '#5a5e66', alt: '#62666f' },
  'w': { name: 'Floodwater', cost: 99, def: 0, color: '#1d4e63', alt: '#21576e' },
  'B': { name: 'Sunken Bell', cost: 99, def: 0, color: '#7a6428', alt: '#846d2c' },
};

export const CLASSES = {
  blade:  { label: 'Bell Blade', hp: 30, move: 4, range: [1, 1], atk: 11, def: 4, cloak: '#c8452c', trim: '#f2c14e', weapon: 'sword',
            special: 'Sunder', specialText: 'Strike for +5, ignoring defence.' },
  archer: { label: 'Reed Archer', hp: 22, move: 4, range: [2, 3], atk: 10, def: 2, cloak: '#2e7d5b', trim: '#d9e6a3', weapon: 'bow',
            special: 'Cross Volley', specialText: 'Hit target and its neighbours for 6.' },
  mage:   { label: 'Ember Scribe', hp: 20, move: 3, range: [1, 2], atk: 12, def: 1, cloak: '#5b3a8e', trim: '#f2994a', weapon: 'staff',
            special: 'Ember Nova', specialText: 'Burn a 3x3 patch for 7; leaves Burning.' },
  cleric: { label: 'Tide Cleric', hp: 24, move: 4, range: [1, 2], atk: 7, def: 3, cloak: '#e8e0c8', trim: '#2e7d9e', weapon: 'mace', heals: true,
            special: 'Sanctuary', specialText: 'Heal every adjacent ally for 10.' },
  husk:   { label: 'Salt Husk', hp: 18, move: 4, range: [1, 1], atk: 8, def: 1, cloak: '#6b7a7d', trim: '#c9d4d1', weapon: 'claw' },
  spitter:{ label: 'Brine Spitter', hp: 16, move: 3, range: [2, 3], atk: 9, def: 0, cloak: '#3f6d4e', trim: '#b7e26b', weapon: 'spit' },
  brute:  { label: 'Chain Brute', hp: 36, move: 3, range: [1, 1], atk: 13, def: 3, cloak: '#4a3b5c', trim: '#9b8ec4', weapon: 'chain' },
  wraith: { label: 'Bell Wraith', hp: 44, move: 4, range: [1, 2], atk: 14, def: 2, cloak: '#1c2438', trim: '#7fd4e6', weapon: 'scythe', boss: true },
};

export const WARDENS = [
  { cls: 'blade', name: 'Mara' }, { cls: 'archer', name: 'Ivo' },
  { cls: 'mage', name: 'Sef' }, { cls: 'cleric', name: 'Noor' },
];

export const MISSIONS = [
  {
    title: 'I. The Drowned Causeway',
    intro: 'Salt husks crawl from the flood. Hold the causeway, ring nothing yet.',
    map: [
      'ww..ff..ww',
      'w...ff.s.w',
      '..r....s..',
      '.f..hh..f.',
      '.f..hB..r.',
      '..s....r..',
      '.ss.ff....',
      'w...ff..ww',
    ],
    wardens: [[1, 6], [2, 7], [1, 5], [3, 6]],
    enemies: [['husk', 8, 1], ['husk', 7, 2], ['spitter', 9, 3], ['husk', 8, 5], ['brute', 7, 6]],
  },
  {
    title: 'II. Reedwood Ambush',
    intro: 'Spitters nest in the reedwood. Cover is life; hills stretch a bowshot.',
    map: [
      '.ff....ff.',
      'ff..ww..ff',
      '.f.w..w.f.',
      '...rhh....',
      '.f..hB.f..',
      '....hh..r.',
      '.r..ww..f.',
      '..s....ss.',
    ],
    wardens: [[1, 7], [0, 6], [2, 7], [1, 5]],
    enemies: [['spitter', 8, 0], ['husk', 7, 2], ['husk', 9, 4], ['spitter', 8, 6], ['brute', 6, 3], ['husk', 5, 1]],
  },
  {
    title: 'III. The Bell Wraith',
    intro: 'It wears the drowned bell like a crown. Break the crown, end the tide.',
    map: [
      'w..r..r..w',
      '..f....f..',
      '.r.wwww.r.',
      '...whhw...',
      '.f..hB..f.',
      '..s....s..',
      '.ss.ff.ss.',
      'w........w',
    ],
    wardens: [[2, 7], [1, 6], [3, 7], [2, 5]],
    enemies: [['wraith', 7, 1], ['brute', 8, 4], ['spitter', 9, 2], ['husk', 6, 6], ['husk', 8, 7], ['spitter', 5, 0]],
  },
];
