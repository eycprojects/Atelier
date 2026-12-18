(() => {
'use strict';
// Raster-backed room/sprite canvases removed long canvas Paint spikes in tablet traces.
// Keep the display and refraction canvases accelerated: refraction copies the display
// each frame, so a software backing store there could force GPU readbacks.
// Full-size artwork uses 2 CSS px per art pixel. Short tracks fit at least 48 rows.
// Rooms are authored on 56 rows: a 96 px bar crops the top 8 rows, a 128 px bar reveals 8 more.
const PX = 2, ROWS = 56, TOP = 8, FLOOR = 54, GRAMS = 72, STILL_T = 1.5;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const LABELS = {window: 'A quiet look outside', prep: 'Grinding and tamping', brew: 'Brewing on the Decent', sip: 'Enjoying the first sip'};
const STAGE_P = {window: .07, prep: .35, brew: .6, sip: .92};
const phaseAt = p => p < .2 ? 'window' : p < .435 ? 'prep' : p < .76 ? 'brew' : 'sip';
// Story beats along the slider. Walks sit between the stations so dragging reads left to right.
const BEATS = [['window', 0, .14], ['walk', .14, .26], ['prep', .26, .40], ['walk', .40, .47], ['brew', .47, .70], ['walk', .70, .82], ['sip', .82, 2]];
const beatAt = p => BEATS.find(b => p < b[2])[0];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => k * k * (3 - 2 * k);
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function mix(c1, c2, k) {
  const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16), ch = s => Math.round(lerp(a >> s & 255, b >> s & 255, k));
  return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
}

// ---------- drawing ----------
function sprite(rows, pal) {
  const c = document.createElement('canvas'); c.width = Math.max(...rows.map(r => r.length)); c.height = rows.length;
  const g = c.getContext('2d', {willReadFrequently:true});
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (pal[row[x]]) { g.fillStyle = pal[row[x]]; g.fillRect(x, y, 1, 1); } });
  return c;
}
function pen(g) {
  return {
    g,
    r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
    o(x, y, w, h, fill, line) { this.r(x, y, w, h, line); this.r(x + 1, y + 1, w - 2, h - 2, fill); },
    put(s, x, y, flip) {
      x = Math.round(x); y = Math.round(y);
      if (!flip) { g.drawImage(s, x, y); return; }
      g.save(); g.translate(x + s.width, y); g.scale(-1, 1); g.drawImage(s, 0, 0); g.restore();
    },
    dither(x, y, w, h, c) { g.fillStyle = c; x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = (x + y + j) & 1; i < w; i += 2) g.fillRect(x + i, y + j, 1, 1); },
    // Dithered pool of light: solid core, checkerboard rim.
    glow(cx, cy, rx, ry, c) {
      g.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy);
      for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const q = i * i / (rx * rx) + j * j / (ry * ry); if (q < .32 || (q < 1 && ((i + j) & 1) === 0)) g.fillRect(cx + i, cy + j, 1, 1); }
    },
    // Pixel line built from w×w stamps, used for every limb so joints always meet.
    stroke(a, b, w, c) {
      let x = Math.round(a.x), y = Math.round(a.y); const ex = Math.round(b.x), ey = Math.round(b.y), dx = Math.abs(ex - x), sx = x < ex ? 1 : -1, dy = -Math.abs(ey - y), sy = y < ey ? 1 : -1, o = (w - 1) >> 1;
      let err = dx + dy; g.fillStyle = c;
      for (;;) { g.fillRect(x - o, y - o, w, w); if (x === ex && y === ey) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } }
    }
  };
}

// ---------- character art ----------
const FACE = {K: '#1c1e26', k: '#454c60', f: '#3d3f4a', S: '#f3c08f', s: '#d89a6c', L: '#fbdcb6', O: '#7d4a32', C: '#f29c82', M: '#8f4433', G: '#14151a', E: '#fffaf0', P: '#33211b', B: '#4a3a33'};
const HEAD = sprite([                      // front view: upswept spikes, faded sides, big round glasses
  '.......K...K......',
  '....K..KK.KK..K...',
  '...KK.KKK.KKK.KK..',
  '..KKKKKKKKKKKKKKK.',
  '.KKKKKkKKKKkKKKKK.',
  '.KKKKKKKKKKKKKKKK.',
  '.KKKKKKKKKKKKKKKK.',
  '.KKKSKKSSKSSKKSKK.',
  '.fKSSSSSSSSSSSSKf.',
  '.fSSBBBSSSSBBBSSf.',
  '.fSBSSSSSSSSSSBSf.',
  '.OSGGGGSSSSGGGGSO.',
  'OGGSSSSGGGGSSSSGGO',
  'sOGSSSSGSSGSSSSGOs',
  'sOGSSSSGSSGSSSSGOs',
  'OOGLLLLGSsGLLLLGOO',
  '.OSGGGGSSsSGGGGSO.',
  '.OSCCMSSSSSSMCCSO.',
  '..OSSSMMMMMMSSSO..',
  '...OSSSSSSSSSSO...',
  '....OOOOOOOOOO....'
], FACE);
const TORSO_ROWS = [
  '...UNNNNU...',
  '.UUTTTTTTUU.',
  'UTTTTTTTTTTU',
  'UTTTTTTTTTtU',
  'UTTTTTTTTTtU',
  'UTTTTTTTTTtU',
  'UTTTTTTTTTtU',
  'UTTTTTTTTTtU',
  'UTTTTTTTTttU',
  'UTTTTTTTtttU',
  'UttttttttttU',
  '.WHHHHHHHhW.',
  '.WHHHHHHHhW.',
  '.WHHHWWHHhW.'
];
const SHOE_ROWS = ['.OOOO.', 'OAAAAO', 'OaaaaO'];
// Casual outfits, one per room: cream tee, workshop apron, knitted jumper. Never a suit.
const OUTFITS = [
  {T: '#f8ecd2', t: '#dccaa2', U: '#8f7b55', H: '#84997a', h: '#6a7f62', W: '#465541', A: '#fdf8ea', a: '#c2bca6', O: '#5d584c', long: false},
  {T: '#dd7f52', t: '#bd633c', U: '#7c3c24', H: '#565b6b', h: '#444957', W: '#2a2d37', A: '#d0a063', a: '#8a6238', O: '#4c3620', long: false, apron: {A: '#6187b0', a: '#486b93', O: '#2d4666'}},
  {T: '#ebb44c', t: '#c99234', U: '#7f591a', H: '#56668a', h: '#445272', W: '#28324a', A: '#efe8d8', a: '#b3ad9c', O: '#57544d', long: true}
].map(o => ({...o, torso: sprite(TORSO_ROWS, {...o, N: FACE.s}), shoe: sprite(SHOE_ROWS, o)}));
const ARM = 6.5, LEG = 4.5, CW = 56, CH = 52, CX = 26, CY = 50;

// Two equal segments from a fixed joint: the elbow or knee is solved, never placed by hand.
function solve(s, h, len, bend) {
  let dx = h.x - s.x, dy = h.y - s.y, d = Math.hypot(dx, dy); const max = len * 2 - .05;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  if (d < .5) { dx = 0; dy = .5; d = .5; }
  const b = Math.sqrt(Math.max(0, len * len - d * d / 4));
  return {s, e: {x: s.x + dx / 2 - dy / d * b * bend, y: s.y + dy / 2 + dx / d * b * bend}, h: {x: s.x + dx, y: s.y + dy}};
}

// ---------- props ----------
// The Decent is drawn three-quarter from its group side, like the 3D model on the brew screen:
// an angled tablet perched on a neck, a compact square case, a separate rounded group head
// cantilevered toward the barista, the drip tray under it and a slim wand down the far side.
const MACHINES = {
  black: {F: '#2b3138', x: '#0e1c26', n: '#5c6670', h: '#5d6772', B: '#272b33', b: '#1a1d23', D: '#0b0c0f', Q: '#333943', H: '#69737f', q: '#1a1d23', C: '#c5cdce', G: '#aab4b7', g: '#59636a', T: '#1b1e24', L: '#15171b', w: '#dfe5e5', W: '#8b979b', R: '#f4f8f8', l: '#eef4f4'},
  white: {F: '#2b3138', x: '#0e1c26', n: '#7f8a8f', h: '#ffffff', B: '#eef1ee', b: '#cfd5d3', D: '#6f7a80', Q: '#e3e7e5', H: '#ffffff', q: '#b4bcbb', C: '#8b969a', G: '#e6ebeb', g: '#8b969a', T: '#c6cdcb', L: '#59636a', w: '#98a3a7', W: '#56616a', R: '#7d898d', l: '#3a3e45'}
};
const DE1_ROWS = [
  '.........FFFFFFFFFFFFFFFFFFFF.....',
  '.........FxxxxxxxxxxxxxxxxxxF.....',
  '........FxxxxxxxxxxxxxxxxxxF......',
  '........FxxxxxxxxxxxxxxxxxxF......',
  '........FxxxxxxxxxxxxxxxxxxF......',
  '.......FxxxxxxxxxxxxxxxxxxF.......',
  '.......FFFFFFFFFFFFFFFFFFFF.......',
  '...............nnnnnn.............',
  '..............DhhhhhhhhhhhhhhD....',
  '..............DBBBBBBBBBBBBbbD....',
  '......DDDDDDDDDBBBBBBBBBRRBbbD....',
  '.....DHHHHHHHQbBBBBBBBBBBBwbbD....',
  '....DQQQQQQQQQbBBBBBBBBBBBwbbD....',
  '....DQQQQQQQQQbBBBBBBBBBBBBwbD....',
  '....DqqqqqqqqqbBBBBBBBBBBBBwbD....',
  '.....DCCCCCCCDDBBBBBBBBBBBBbwD....',
  '..............DBBBBBBBBBBBBbwD....',
  '..............DBBBBBBBBBBBBbbw....',
  '..............DBBBBBBBBBBBBbbw....',
  '..............DBBBBBBBBBBBBbbDw...',
  '..............DBBBBBBBBBBBBbbDw...',
  '..............DBBBBBBllllBBbbD.w..',
  '..............DBBBBBBBBBBBBbbD.W..',
  '..............DBBBBBBBBBBBBbbD....',
  '.DGgGgGgGgGgGgDTTTTTTTTTTTTTTD....',
  '.DTTTTTTTTTTTTTTTTTTTTTTTTTTTD....',
  '...LL...........LL........LL......'
];
const DE1 = {black: sprite(DE1_ROWS, MACHINES.black), white: sprite(DE1_ROWS, MACHINES.white)};
const DE1_TOP = 17, DE1_W = 34;           // machine rows 17..43, feet on the counter
const SCREEN_X = [10, 9, 9, 9, 8];        // the tablet leans, so each screen row starts a little further left
const PF_AT = {x: -1, y: 16}, CUP_AT = {x: 5, y: 19};   // locked portafilter and cup, relative to the machine
const PF_PAL = {H: '#c07c40', h: '#8a5428', k: '#59626d', C: '#e3e9e9', c: '#9eaaae', e: '#7d898d'};
const PF = sprite(['HHHHHkCCCCCCCC', 'hhhhhkcccccccc'], PF_PAL);
const PF_GRIP = sprite(['HHHHH', 'hhhhh'], PF_PAL);      // redrawn over a closed hand so fingers wrap the handle
const PF_LOCKED = sprite(['HHHHHkCCCCCCCC', 'hhhhhkcccccccc', '........e..e..'], PF_PAL);
const CUP_PAL = {O: '#3f4d57', g: '#edf6f8'};
const CUP = sprite(['OgggggO..', 'OgggggOO.', 'OgggggO.O', 'OgggggOO.', '.OOOOO...'], CUP_PAL);
const CUP_TILT = sprite(['OggggO...', 'OgggggOO.', '.OggggO.O', '.OggggOO.', '..OOOO...'], CUP_PAL);
const TAMPER = sprite(['.kKKK.', '.KKKK.', '.KKKK.', '..ss..', 'SSSSSS'], {K: '#9a5f30', k: '#cf9156', s: '#8b979b', S: '#e3e9e9'});
const GRINDER_ROWS = [
  '....OOOOOOOOOOOO',
  '....OggggggggggO',
  '....ObgbbgbbgbbO',
  '.....ObbgbbbgbO.',
  '......ObbbgbbO..',
  '.......ObbbbO...',
  '.....OOOOOOOOOO.',
  '.....OWWWWWWWWwO',
  '..OOOOWWaaWWWWwO',
  '.OcccOWWaaWWWWwO',
  '.OkOOOWWWWWWWWwO',
  '.....OWWWWWWWWwO',
  '.....OWWWWWWWWwO',
  '.....OWWWWWWWWwO',
  '.....OWWWWWWWWwO',
  '.....OWWWWWWWWwO',
  '.....OwwwwwwwwwO',
  '....OOOOOOOOOOOO',
  '....ODDDDDDDDDDO',
  '....ODDDDDDDDDDO',
  '....OOOOOOOOOOOO'
];
const CAT_ROWS = ['.O...O..', 'OCO.OCO.', 'OCCOCCO.', 'OCECECO.', 'OCCCCCO.', '.OCCCCO.', '.OCCCCCO', '.OCCCCCO', '.OOOOOOO'];   // sitting on the sill, facing the room
// Pour-over corner: gooseneck kettle and a V60 on its glass server.
const KETTLE_ROWS = [
  '.......OOO.....',
  '.....OOOOOOO...',
  'OO..OKkKKKKKOOO',
  '.O..OKkKKKKKO.O',
  '.O..OKKKKKKKO.O',
  '.O..OKKKKKKKO.O',
  '..O.OKKKKKKKOO.',
  '...OOKKKKKKKO..',
  '...OKKKKKKKKO..',
  '...OOOOOOOOOO..'
];
const KETTLES = [{O: '#14161a', K: '#2f333b', k: '#6a7380'}, {O: '#5f2f17', K: '#c8763f', k: '#f2b27a'}, {O: '#2f373c', K: '#b9c2c6', k: '#f3f6f6'}].map(pal => sprite(KETTLE_ROWS, pal));
const V60 = sprite([
  'OOOOOOOOO..',
  'OWWWWWWWOOO',
  '.OWwWwWO..O',
  '..OWwWO.OO.',
  '.OOOOOOO...',
  '..OgggO....',
  '.OgggggO...',
  '.OgggggO...',
  '.OcccccO...',
  '.OcccccO...',
  '.OOOOOOO...'
], {O: '#4f463e', W: '#fdf9ee', w: '#d6cfbb', g: '#dcebed', c: '#5a2f1a'});

// ---------- dachshund ----------
// Long body, short legs, floppy ear. Four poses share one rump position so a change of pose never shifts the dog.
const DOG_PAL = {O: '#4a2413', B: '#c06b35', b: '#96491f', L: '#e6a86c', E: '#6b3217', N: '#1c1210', P: '#1c1210', C: '#4a2413'};
const DOG = {
  stand: sprite([
    '..............OOO.....',
    '............OOBBBOOO..',
    '...........OEEBPBBBBN.',
    '...........OEEBBBLLLO.',
    '..OOOOOOOOOOEEBBOOOO..',
    '.OBBBBBBBBBBBEBBO.....',
    '.OBBBBBBBBBBBBBBO.....',
    '.OLBBBBBBBBBBBLLO.....',
    '..OOOOOOOOOOOOOO......'
  ], DOG_PAL),
  sit: sprite([
    '.........OOO.....',
    '.......OOBBBOOO..',
    '......OEEBPBBBBN.',
    '......OEEBBBLLLO.',
    '......OEEBBOOOO..',
    '.....OBBEBBO.....',
    '....OBBBBBLO.....',
    '...OBBBBBBLO.....',
    '..OBBBBBBOLO.....',
    '.OBBbbbBBOLO.....',
    '.OOLLLOOOOLLO....'
  ], DOG_PAL),
  lie: sprite([
    '..............OOO.....',
    '............OOBBBOOO..',
    '...........OEEBPBBBBN.',
    '...........OEEBBBLLLO.',
    '..OOOOOOOOOOEEBBOOOO..',
    '.OBBBBBBBBBBBEBBO.....',
    'OBBbbBBBBBBBBBBLLOOO..',
    'OOOLLLOOOOOOOOOLLLLO..'
  ], DOG_PAL),
  sleep: sprite([
    '...............OOOO...',
    '..OOOOOOOOOOOOOBBBBOO.',
    '.OBBBBBBBBBBBEEBCCBBBN',
    'OBBBBBBBBBBBBEEBBBLLLO',
    'OBBbbBBBBBBBBBEBLLOOO.',
    'OOOLLLOOOOOOOOOOLLO...'
  ], DOG_PAL)
};
const DW = 28, DH = 13, DX = 13, DOG_EDGE = 34;   // dog canvas; DOG_EDGE keeps it clear of the pill's rounded floor corners


// ---------- rooms ----------
const SCENES = [
  { // Morning ritual: sun-washed plaster, pale oak, sage chair
    wall: '#f3e2be', wallHi: '#f9eed3', wallLo: '#e4cfa3', floor: '#d39b63', floorHi: '#e2b079', floorLo: '#a9743f', skirt: '#fff5dc', skirtLo: '#bd9462',
    counter: {top: '#fdf0d2', edge: '#c9a46c', body: '#ecc891', panel: '#f6dba9', line: '#a8773f', knob: '#8a5a30', kick: '#7a5230'},
    shelf: '#c9925a', shelfLo: '#8f6034', machine: 'black', grinder: {W: '#f8f4ea', w: '#d6cfbd', a: '#e3a34c'},
    chair: {F: '#a3c199', f: '#84a57e', O: '#48614a', wood: '#9a6a3e'}, rug: ['#e9d9b4', '#7fa08a'],
    veil: 'rgba(42,38,96,.5)', veilEdge: 'rgba(42,38,96,.28)'
  },
  { // The coffee workshop: sage tiles, butcher block, pegboard and pendants
    wall: '#f0e7d0', wallHi: '#f8f1df', wallLo: '#ddd1b4', floor: '#b9694a', floorHi: '#cc7d5b', floorLo: '#8f4b33', skirt: '#6f8f7a', skirtLo: '#4d6a57',
    counter: {top: '#e9b876', edge: '#a8763f', body: '#5f8b74', panel: '#73a089', line: '#3c5f4d', knob: '#f1d9a0', kick: '#2f4a3c'},
    shelf: '#a8763f', shelfLo: '#6d4826', machine: 'black', grinder: {W: '#3a3e46', w: '#282b32', a: '#e3a34c'},
    chair: {F: '#c98a52', f: '#a86c3b', O: '#5f3a1e', wood: '#4a3523'}, rug: ['#e6d3a5', '#5f8b74'],
    veil: 'rgba(14,38,40,.56)', veilEdge: 'rgba(14,38,40,.3)'
  },
  { // Rainy evening: deep teal walls, walnut, a warm lamp over the reading chair
    wall: '#2f4c5f', wallHi: '#385a6e', wallLo: '#284253', floor: '#6b4a3a', floorHi: '#7d5a47', floorLo: '#4a3126', skirt: '#57392c', skirtLo: '#3a251c',
    counter: {top: '#b98455', edge: '#70492c', body: '#5a3b2b', panel: '#6c4835', line: '#33201a', knob: '#e7b866', kick: '#27170f'},
    shelf: '#8b5d3b', shelfLo: '#53341f', machine: 'white', grinder: {W: '#e8e2d4', w: '#bdb6a6', a: '#d98a4a'},
    chair: {F: '#b0583f', f: '#8d4130', O: '#4c2218', wood: '#3a251c'}, rug: ['#8f4a3c', '#e3b56a'],
    veil: 'rgba(6,10,30,.6)', veilEdge: 'rgba(6,10,30,.34)'
  }
].map(s => ({...s, grinderSprite: sprite(GRINDER_ROWS, {O: '#3b3531', g: '#e3f1f2', b: '#6b3f24', c: '#c5cdce', k: '#1c1a18', D: '#a86f3e', ...s.grinder})}));
const CATS = [null, sprite(CAT_ROWS, {O: '#5a3a22', C: '#e8a257', E: '#3a2a1c'}), sprite(CAT_ROWS, {O: '#0e0f16', C: '#4a4e63', E: '#f6cf7a'})];

function jar(d, x, y, body, lid) { d.o(x, y - 6, 5, 6, body, '#4b3a2c'); d.r(x, y - 7, 5, 1, lid); d.r(x + 1, y - 5, 1, 3, 'rgba(255,255,255,.4)'); }
function books(d, x, y, cols) { cols.forEach((c, i) => { const h = 5 + (i * 2) % 3; d.r(x, y - h, 2, h, c); d.r(x, y - h, 1, h, 'rgba(255,255,255,.22)'); x += 2 + (i & 1); }); return x; }
function pot(d, x, y, leaf, leafHi) { // small trailing plant, y is the shelf surface
  d.o(x, y - 4, 6, 4, '#d98a5a', '#7c4326'); d.r(x - 1, y - 8, 8, 4, leaf); d.r(x + 1, y - 10, 4, 3, leaf); d.r(x, y - 8, 2, 1, leafHi); d.r(x + 3, y - 10, 2, 1, leafHi);
  d.r(x - 2, y - 5, 2, 5, leaf); d.r(x - 2, y - 5, 1, 1, leafHi); d.r(x + 6, y - 6, 2, 4, leaf);
}
function shelf(d, L, sc, x0, x1, y) { d.r(x0, y, x1 - x0, 2, sc.shelf); d.r(x0, y + 1, x1 - x0, 1, sc.shelfLo); d.r(x0 + 3, y + 2, 2, 3, sc.shelfLo); d.r(x1 - 5, y + 2, 2, 3, sc.shelfLo); }
function picture(d, x, y, w, h, wood, paper, draw) { d.o(x, y, w, h, paper, wood); d.r(x + 1, y + 1, w - 2, 1, 'rgba(0,0,0,.08)'); draw && draw(x + 2, y + 2, w - 4, h - 4); }

const WALLS = [
  (d, L, sc) => {
    const W = L.W; d.r(0, -TOP, W, 60, sc.wall); d.r(0, -TOP, W, 3, sc.wallLo); d.r(0, -5, W, 1, sc.wallHi);
    for (let y = -4; y < 39; y++) for (let x = 0; x < W; x++) { const n = hash(x, y); if (n > .965) d.r(x, y, 1, 1, sc.wallHi); else if (n < .02) d.r(x, y, 1, 1, sc.wallLo); }
    d.r(0, 39, W, 1, sc.wallHi); d.r(0, 40, W, 1, '#d2b988'); d.r(0, 41, W, 8, '#ecd9b2');
    for (let x = 6; x < W; x += 11) { d.r(x, 42, 1, 6, '#d6bf93'); d.r(x + 1, 42, 1, 6, '#f7e9c8'); }
  },
  (d, L, sc) => {
    const W = L.W; d.r(0, -TOP, W, 60, sc.wall); d.r(0, -TOP, W, 2, sc.wallLo);
    for (let y = -5; y < 19; y++) for (let x = 0; x < W; x++) if (hash(x, y) > .97) d.r(x, y, 1, 1, sc.wallHi);
    d.r(0, 19, W, 1, '#8b5f36'); d.r(0, 20, W, 1, '#c18b55'); d.r(0, 21, W, 28, '#7fa48d');
    for (let y = 21; y < 49; y += 7) for (let x = ((y / 7) & 1) * 4 - 1; x < W; x += 8) { d.r(x, y, 7, 6, '#93b8a0'); d.r(x, y, 7, 1, '#aacdb5'); d.r(x, y, 1, 6, '#aacdb5'); d.r(x + 6, y + 1, 1, 5, '#84aa93'); }
  },
  (d, L, sc) => {
    const W = L.W; d.r(0, -TOP, W, 60, sc.wall); d.r(0, -TOP, W, 3, sc.wallLo);
    for (let x = 3; x < W; x += 7) { d.r(x, -5, 1, 41, sc.wallLo); d.r(x + 3, -5, 1, 41, sc.wallHi); }
    for (let x = 6; x < W; x += 14) for (let y = 0; y < 36; y += 9) d.r(x, y + (x % 4), 1, 1, '#c9a35a');
    d.r(0, 36, W, 1, '#7a5540'); d.r(0, 37, W, 12, '#523629');
    for (let x = 2; x < W; x += 13) { d.o(x, 39, 11, 9, '#5d3f30', '#3c261c'); d.r(x + 1, 40, 9, 1, '#70503d'); }
  }
];
function floor(d, L, sc, index) {
  const W = L.W; d.r(0, 49, W, 1, sc.skirt); d.r(0, 50, W, 1, sc.skirtLo); d.r(0, 51, W, 6, sc.floor);
  if (index === 1) { for (let y = 51; y < 57; y += 3) for (let x = ((y - 51) / 3 & 1) * 5 - 2; x < W; x += 10) { d.r(x, y, 5, 3, sc.floorHi); d.r(x, y + 2, 10, 1, sc.floorLo); } return; }
  for (let y = 51; y < 57; y += 2) { d.r(0, y + 1, W, 1, sc.floorLo); for (let x = (y * 7) % 19; x < W; x += 23) { d.r(x, y, 1, 1, sc.floorLo); d.r(x + 3, y, 9, 1, sc.floorHi); } }
}

const WINDOWS = [
  (d, L) => { // tall sash window with tied linen curtains
    const {x, w} = L.win, mid = x + (w >> 1) - 1;
    d.r(x - 3, 7, w + 6, 32, '#9a7650'); d.r(x - 2, 8, w + 4, 30, '#fff6e0'); d.g.clearRect(x, 10, w, 26);
    d.r(mid, 10, 2, 26, '#fff6e0'); d.r(mid + 2, 10, 1, 26, 'rgba(120,90,50,.25)'); d.r(x, 21, w, 2, '#fff6e0'); d.r(x, 23, w, 1, 'rgba(120,90,50,.25)');
    d.r(x - 6, 38, w + 12, 2, '#fffaf0'); d.r(x - 6, 40, w + 12, 1, '#c9ab7d');
    d.r(x - 11, 5, w + 22, 1, '#6b4a34'); d.r(x - 12, 4, 2, 3, '#8a6344'); d.r(x + w + 10, 4, 2, 3, '#8a6344');
    for (const side of [0, 1]) for (let r = 6; r < 38; r++) {
      const wd = r < 19 ? 7 : r < 22 ? 5 : r < 25 ? 3 : r < 28 ? 5 : 6, cx = side ? x + w + 9 - wd : x - 9;
      d.r(cx, r, wd, 1, '#ea9670'); for (let i = 1; i < wd; i += 2) d.r(cx + i, r, 1, 1, '#d17a54');
      d.r(side ? cx : cx + wd - 1, r, 1, 1, '#a9583a'); if (r > 21 && r < 25) d.r(cx, r, wd, 1, '#fbe3a8');
    }
  },
  (d, L) => { // arched garden window with a flower box
    const {x, w} = L.win;
    for (let i = -3; i < w + 3; i++) { const top = L.arch(clamp(i, 0, w - 1)) - 3; d.r(x + i, top, 1, 39 - top, '#6e4b33'); }
    for (let i = -1; i < w + 1; i++) { const top = L.arch(clamp(i, 0, w - 1)) - 1; d.r(x + i, top, 1, 37 - top, '#b98a5c'); }
    for (let i = 0; i < w; i++) { const top = L.arch(i); d.g.clearRect(x + i, top, 1, 36 - top); }
    const mid = x + (w >> 1) - 1; d.r(mid, 10, 2, 26, '#b98a5c'); d.r(x, 22, w, 2, '#b98a5c'); d.r(x, 24, w, 1, 'rgba(60,40,20,.3)');
    d.r(x - 5, 38, w + 10, 2, '#d7ae7c'); d.r(x - 5, 40, w + 10, 1, '#7d5636');
    d.o(x + 2, 41, w - 4, 5, '#b9694a', '#6e3a26');
    for (let i = 4; i < w - 5; i += 3) { d.r(x + i, 39, 2, 2, '#4f9a5d'); d.r(x + i + (i & 1), 38, 1, 1, ['#f6d24a', '#f08a7a', '#fff3da'][(i / 3 | 0) % 3]); }
  },
  (d, L) => { // wide loft window, blind half raised
    const {x, w} = L.win, third = Math.round(w / 3);
    d.r(x - 3, 7, w + 6, 32, '#121a25'); d.r(x - 2, 8, w + 4, 30, '#40566a'); d.g.clearRect(x, 10, w, 26);
    d.r(x + third - 1, 10, 2, 26, '#40566a'); d.r(x + third * 2 - 1, 10, 2, 26, '#40566a'); d.r(x, 10, w, 3, '#cdb68e'); d.r(x, 12, w, 1, '#a18c66');
    for (let i = 2; i < w; i += 4) d.r(x + i, 10, 1, 2, '#b9a47c');
    d.r(x - 5, 38, w + 10, 2, '#7a5540'); d.r(x - 5, 40, w + 10, 1, '#3c261c');
  }
];

const SKIES = [
  (d, L, m, t) => { // dawn warms into day as the yield rises
    const {x, w} = L.win, k = ease(clamp(m.p * 1.5));
    const dawn = ['#5d6aa8', '#8d7fb5', '#c990a8', '#f0a98c', '#f9c98c', '#fde3a8'], day = ['#69b7e6', '#7cc2ea', '#93cfee', '#addbf0', '#c9e8f1', '#e7f4ee'];
    [5, 5, 4, 4, 4, 4].reduce((y, h, i) => { d.r(x, y, w, h, mix(dawn[i], day[i], k)); return y + h; }, 10);
    const sx = x + Math.round(w * .68), sy = Math.round(lerp(33, 16, k));
    d.glow(sx, sy, 8, 8, 'rgba(255,240,190,.3)'); d.r(sx - 2, sy - 3, 5, 7, '#fff4c8'); d.r(sx - 3, sy - 2, 7, 5, '#fff4c8');
    for (const [off, cy, len] of [[0, 13, 9], [w * .6, 17, 7]]) { const cx = x + ((t * 1.1 + off) % (w + 14)) - 12, c = mix('#f8c7b4', '#ffffff', k); d.r(cx, cy, len, 2, c); d.r(cx + 2, cy - 1, len - 4, 1, c); }
    for (let i = 0; i < w; i++) { const h = Math.round(5 + 3 * Math.sin(i * .19 + 1) + 2 * Math.sin(i * .07)); d.r(x + i, 36 - h, 1, h, mix('#7f7aa6', '#8fc3a2', k)); }
    for (let i = 0; i < w; i++) { const h = Math.round(3 + 2.4 * Math.sin(i * .13 + 4)); d.r(x + i, 36 - h, 1, h, mix('#565b86', '#5f9f6e', k)); }
    if (k > .45) for (const [off, by] of [[3, 14], [11, 12]]) { const bx = x + ((t * 3 + off * 5) % (w + 8)) - 4, up = Math.floor(t * 5 + off) & 1; d.r(bx, by + up, 1, 1, '#4a4f6a'); d.r(bx + 1, by + 1 - up, 1, 1, '#4a4f6a'); d.r(bx + 2, by + up, 1, 1, '#4a4f6a'); }
  },
  (d, L, m, t) => { // a leafy garden, branches swaying
    const {x, w} = L.win; d.r(x, 10, w, 10, '#bfe4f1'); d.r(x, 20, w, 16, '#d6efe6');
    d.glow(x + w - 8, 14, 7, 6, 'rgba(255,246,200,.5)');
    for (let i = 0; i < w; i++) { const h = Math.round(6 + 3 * Math.sin(i * .24) + 2 * Math.sin(i * .09 + 2)); d.r(x + i, 36 - h, 1, h, '#86c285'); }
    const tx = x + Math.round(w * .3); d.r(tx, 18, 2, 18, '#7a5a3c'); d.r(tx + 2, 24, 4, 1, '#7a5a3c');
    [[-7, 11, 9, 6], [0, 9, 10, 7], [-3, 15, 12, 5], [5, 14, 8, 6]].forEach(([a, b, cw, ch], i) => { const s = Math.round(Math.sin(t * .9 + i * 1.7)); d.r(tx + a + s, b, cw, ch, i & 1 ? '#3f8650' : '#4f9a5d'); d.r(tx + a + s + 1, b, cw - 4, 1, '#8fd08a'); d.r(tx + a + s, b + ch - 1, cw - 2, 1, '#2f6c40'); });
    for (let i = 0; i < w; i++) { const h = Math.round(3 + 2 * Math.sin(i * .31 + 1)); d.r(x + i, 36 - h, 1, h, '#4f9a5d'); if (hash(i, 3) > .86) d.r(x + i, 35 - h, 1, 1, ['#f6d24a', '#f08a7a'][i & 1]); }
    for (const [ph, col] of [[0, '#f6a23a'], [2.4, '#fff3da']]) { const bx = x + w * .62 + Math.sin(t * .7 + ph) * w * .22, by = 20 + Math.sin(t * 1.3 + ph * 2) * 5, open = Math.floor(t * 9 + ph) & 1; d.r(bx, by, 1, 1, col); d.r(bx + (open ? 1 : 0), by - 1, 1, 1, col); }
  },
  (d, L, m, t) => { // city lights behind steady rain
    const {x, w} = L.win; ['#101733', '#151d3f', '#1c244b', '#262b58', '#352f5e'].forEach((c, i) => d.r(x, 10 + i * 5, w, 6, c));
    const flash = !reduce.matches && (t % 13 < .1 || (t % 13 > .22 && t % 13 < .3)); if (flash) d.r(x, 10, w, 26, 'rgba(190,205,255,.34)');
    for (let i = 0, bx = x - 2; bx < x + w; i++) {
      const bw = 5 + Math.floor(hash(i, 7) * 5), bh = 7 + Math.floor(hash(i, 9) * 13), by = 36 - bh; d.r(bx, by, bw, bh, i & 1 ? '#0c1128' : '#111936');
      for (let wy = by + 2; wy < 35; wy += 3) for (let wx = bx + 1; wx < bx + bw - 1; wx += 2) { const n = hash(wx, wy); if (n < .42) d.r(wx, wy, 1, 1, (n < .1 && Math.floor(t / 2.5 + n * 40) & 1) ? '#7a6436' : '#f6cf7a'); }
      if (i === 2) { d.r(bx + 2, by - 4, 1, 4, '#0c1128'); if (Math.floor(t) & 1) d.r(bx + 2, by - 5, 1, 1, '#ff6a5a'); }
      bx += bw + 1;
    }
    for (let i = 0; i < w / 2.5; i++) { const rx = x + ((i * 9.7 + t * 9) % w), ry = 10 + ((i * 13.3 + t * 38) % 24); d.r(rx, ry, 1, 2, 'rgba(165,190,235,.5)'); }
    for (let i = 0; i < 5; i++) { const dx = x + 3 + Math.floor(hash(i, 21) * (w - 6)), dy = 13 + ((t * (1.2 + i * .3) + i * 7) % 22); d.r(dx, dy, 1, 1, 'rgba(215,228,250,.75)'); }
  }
];

function counter(d, L, sc) {
  const c = sc.counter, x0 = L.cx0, w = L.cx1 - L.cx0;
  d.r(x0, 46, w, 5, c.body); d.r(x0, 50, w, 1, c.kick); d.r(x0, 46, 1, 5, c.line); d.r(x0 + w - 1, 46, 1, 5, c.line);
  for (let x = x0 + 2; x < x0 + w - 6; x += 13) { d.o(x, 46, 12, 4, c.panel, c.line); d.r(x + 9, 47, 1, 2, c.knob); }
  d.r(x0 - 1, 44, w + 2, 1, c.top); d.r(x0 - 1, 45, w + 2, 1, c.edge);
}
function chairBack(d, L, sc) {
  const s = L.seat, c = sc.chair, r = sc.rug;
  d.r(s - 15, 52, 31, 3, r[0]); d.r(s - 16, 53, 33, 1, r[0]); d.r(s - 13, 53, 27, 1, r[1]); for (let x = s - 12; x < s + 14; x += 4) d.r(x, 52, 2, 1, r[1]);
  d.r(s - 4, 51, 2, 2, c.wood); d.r(s + 10, 51, 2, 2, c.wood);
  d.r(s + 5, 29, 8, 21, c.O); d.r(s + 6, 28, 6, 1, c.O); d.r(s + 6, 29, 6, 20, c.F); d.r(s + 10, 30, 2, 19, c.f); d.r(s + 7, 30, 2, 1, 'rgba(255,255,255,.3)');
  d.o(s - 7, 40, 13, 4, c.f, c.O);
  d.o(s - 7, 45, 17, 4, c.F, c.O); d.r(s - 6, 46, 14, 1, 'rgba(255,255,255,.22)'); d.o(s - 6, 48, 18, 3, c.f, c.O);
}
function chairFront(d, L, sc) {
  const s = L.seat, c = sc.chair;
  d.r(s - 4, 41, 16, 5, c.O); d.r(s - 5, 42, 1, 3, c.O); d.r(s - 4, 42, 15, 3, c.F); d.r(s - 3, 42, 12, 1, 'rgba(255,255,255,.25)'); d.r(s - 4, 44, 15, 1, c.f);
}
function lamp(d, x, shade, shadeLo) {
  d.r(x, 21, 1, 30, '#3c3027'); d.r(x - 3, 51, 7, 2, '#3c3027'); d.r(x - 2, 50, 5, 1, '#5a4a3c');
  d.r(x - 4, 13, 9, 3, '#3c3027'); d.r(x - 5, 15, 11, 4, '#3c3027'); d.r(x - 6, 18, 13, 4, '#3c3027');
  d.r(x - 3, 14, 7, 2, shade); d.r(x - 4, 16, 9, 3, shade); d.r(x - 5, 19, 11, 2, shade); d.r(x - 5, 20, 11, 1, shadeLo); d.r(x - 2, 14, 2, 5, 'rgba(255,255,255,.25)');
}

const DECOR = [
  (d, L, sc) => { // Morning ritual
    const {gx, mx, seat} = L;
    shelf(d, L, sc, gx - 6, mx + 30, 12);
    let x = gx - 3; jar(d, x, 12, '#f1dca8', '#8a5a30'); jar(d, x + 7, 12, '#9a5f3a', '#f3e2be'); x = books(d, x + 16, 12, ['#d9674f', '#f0c35a', '#5f9f8a', '#f3ead2', '#7c8fc0']);
    if (mx - gx > 44) pot(d, x + 5, 12, '#5a9c62', '#8fd08a');
    for (let c = 0; c < 3; c++) { d.o(mx + 6 + c * 7, 8, 6, 4, '#fffaf0', '#8c7a5a'); d.r(mx + 12 + c * 7, 9, 1, 2, '#8c7a5a'); }
    if (mx - gx > 30) jar(d, gx + 18, 44, '#c98a4e', '#fff5dc');
    if (!L.pour && seat - mx > 66) { const px = mx + 44; d.o(px, 46, 8, 7, '#d98a5a', '#7c4326'); d.r(px + 3, 28, 2, 18, '#6f5234'); [[-4, 22, 9, 6], [1, 26, 9, 6], [-5, 31, 8, 6], [2, 35, 8, 5], [-2, 17, 8, 6]].forEach(([a, b, w, h]) => { d.r(px + a, b, w, h, '#4f9460'); d.r(px + a + 1, b, w - 3, 1, '#86c98a'); d.r(px + a, b + h - 1, w - 2, 1, '#356f47'); }); }
    picture(d, seat - 5, 4, 14, 11, '#8a5a30', '#fdf0d2', (x0, y0, w, h) => { d.r(x0, y0 + h - 3, w, 3, '#7fa08a'); d.r(x0 + w - 4, y0 + 1, 3, 3, '#f2a65a'); });
    lamp(d, seat + 18, '#f6e6c0', '#d9c08a');
    for (let r = 41; r < 55; r++) d.dither(L.win.x + 4 + (r - 41), r, Math.round(L.win.w * .7), 1, 'rgba(255,244,196,.34)');
  },
  (d, L, sc) => { // The coffee workshop
    const {gx, mx, seat} = L, pw = mx - gx - 22;
    if (pw > 14) { const px = gx + 17; d.o(px, 2, pw, 15, '#e1c193', '#8b5f36'); for (let y = 4; y < 16; y += 3) for (let x = px + 2; x < px + pw - 1; x += 3) d.r(x, y, 1, 1, '#b08a58');
      d.r(px + 3, 5, 1, 8, '#59626d'); d.r(px + 2, 12, 3, 2, '#c5cdce'); d.o(px + 8, 6, 5, 6, '#c5cdce', '#59626d'); d.r(px + 13, 7, 1, 3, '#59626d'); if (pw > 26) { d.r(px + 18, 5, 1, 6, '#9a5f30'); d.r(px + 17, 10, 3, 4, '#f1dca8'); d.r(px + 23, 5, 2, 5, '#d9674f'); d.r(px + 22, 10, 4, 1, '#59626d'); } }
    shelf(d, L, sc, mx - 2, mx + 32, 12); jar(d, mx + 2, 12, '#9a5f3a', '#f1dca8'); jar(d, mx + 9, 12, '#f1dca8', '#8b5f36'); pot(d, mx + 20, 12, '#4f9a5d', '#8fd08a');
    for (const px of L.pendants) { d.r(px, -TOP, 1, 12, '#3c3027'); d.r(px - 2, 4, 5, 1, '#33483e'); d.r(px - 3, 5, 7, 2, '#3f5a4d'); d.r(px - 4, 7, 9, 1, '#33483e'); d.r(px - 1, 8, 3, 1, '#ffe6a3'); }
    if (gx - 24 - (L.win.x + L.win.w + 6) > 9) { const sx = gx - 37; d.o(sx, 43, 11, 10, '#cfa873', '#7d5a34'); d.r(sx + 2, 42, 7, 1, '#7d5a34'); d.r(sx + 3, 46, 5, 1, '#8a6238'); d.r(sx + 3, 48, 5, 1, '#8a6238'); d.r(sx + 1, 44, 1, 8, '#e3c08e'); }
    picture(d, seat - 6, 3, 17, 13, '#6d4826', '#2f3d38', (x0, y0, w) => { d.r(x0 + 1, y0 + 1, w - 4, 1, '#f1e9d2'); d.r(x0 + 1, y0 + 4, w - 7, 1, '#b9c8bd'); d.r(x0 + 1, y0 + 6, w - 5, 1, '#b9c8bd'); d.r(x0 + w - 3, y0 + 4, 2, 3, '#e3a34c'); });
    const px = seat + 17; d.o(px, 46, 8, 7, '#b9694a', '#6e3a26'); d.r(px + 2, 27, 4, 19, '#5f9c62'); d.r(px + 3, 27, 1, 19, '#8fd08a'); d.r(px - 1, 33, 3, 2, '#5f9c62'); d.r(px - 1, 30, 2, 4, '#5f9c62'); d.r(px + 6, 36, 3, 2, '#5f9c62'); d.r(px + 7, 32, 2, 5, '#5f9c62');
  },
  (d, L, sc) => { // Rainy evening
    const {gx, mx, seat, W} = L;
    shelf(d, L, sc, gx - 6, mx + 30, 12);
    let x = books(d, gx - 3, 12, ['#b0583f', '#e3b56a', '#4f7f8a', '#d9cdb0', '#7a5f9a', '#b0583f', '#e3b56a']); jar(d, x + 3, 12, '#3f5d6e', '#e3b56a');
    if (mx - gx > 44) { x += 12; d.o(x, 6, 9, 6, '#6c4835', '#33201a'); d.r(x + 2, 8, 2, 2, '#e3b56a'); d.r(x + 5, 8, 3, 1, '#9fb4bf'); d.r(x + 5, 10, 3, 1, '#9fb4bf'); }
    pot(d, mx + 18, 12, '#3f7a62', '#6fb08f');
    lamp(d, seat + 18, '#f2c777', '#c9973f');
    const bx = seat + 24; d.r(bx, 6, W - bx, 45, '#3c261c');
    for (let y = 8, i = 0; y < 50; y += 10, i++) { d.r(bx + 1, y, W - bx, 8, '#2a1a13'); books(d, bx + 2, y + 8, ['#b0583f', '#e3b56a', '#4f7f8a', '#d9cdb0', '#7a5f9a', '#5f8f6a'].slice(i % 3)); }
    picture(d, seat - 6, 5, 13, 10, '#33201a', '#d9cdb0', (x0, y0, w, h) => { d.r(x0, y0 + h - 2, w, 2, '#4f7f8a'); d.r(x0 + 2, y0 + 1, 2, 2, '#e3b56a'); });
  }
];

// ---------- models ----------

const LENS = 84;                          // CSS px: the resting glass and the native range thumb (pixel-yield.css)
function layout(m) {
  const tw = m.sizeHint?.width??m.track.clientWidth, th = LENS, W = m.w;
  const lens = p => (th / 2 + (tw - th) * p) / m.pixelSize;       // lens centre in art pixels
  // The profile's baseline sits at the brewing beat, independent of slider range.
  const at = story => story <= .585 ? story / .585 * m.anchor : m.anchor + (story - .585) / .415 * (1 - m.anchor);
  // Composition: barista and Decent are framed as one subject on the lens centre. The head starts
  // 22 px to its left, the case ends 22 px to its right, and the pour falls just right of centre.
  const centre = Math.round(lens(m.anchor)), brewRoot = centre - 14, mx = brewRoot + 7;
  const prepRoot = Math.min(brewRoot - 32, Math.round(lens(at(.33)))), winRoot = Math.min(prepRoot - 35, Math.round(lens(at(STAGE_P.window))));
  const gx = prepRoot + 9, seat = Math.min(W - 22, Math.max(Math.round(lens(at(STAGE_P.sip))), mx + 50));
  const pour = seat - mx >= 83 ? mx + 37 : null;         // kettle and V60 only where the counter has room
  const ww = clamp(Math.round(W * .2), 30, 56), wx = Math.max(6, winRoot - (ww >> 1) + 2);
  return {
    W, lens, winRoot, prepRoot, brewRoot, seat, gx, mx, pour, centre, lensHalf: th / m.pixelSize / 2, win: {x: wx, w: ww}, cx0: gx - 24, cx1: pour ? mx + 65 : mx + 35,
    arch: i => 10 + Math.round(8 * (1 - Math.sqrt(Math.max(0, 1 - ((i + .5 - ww / 2) / (ww / 2)) ** 2)))),
    pendants: [gx + 6, mx + 44], lampX: seat + 18
  };
}
function targetX(p, L) {
  const walk = (a, b, from, to) => lerp(from, to, ease(clamp((p - a) / (b - a))));
  return p < .14 ? L.winRoot : p < .26 ? walk(.14, .26, L.winRoot, L.prepRoot) : p < .40 ? L.prepRoot : p < .47 ? walk(.40, .47, L.prepRoot, L.brewRoot) : p < .70 ? L.brewRoot : p < .82 ? walk(.70, .82, L.brewRoot, L.seat) : L.seat;
}
function paintRoom(m) {
  const L = m.L, sc = SCENES[m.index], g = m.bg.getContext('2d', {willReadFrequently:true}), d = pen(g);
  m.bg.width = L.W; m.bg.height = ROWS + TOP; g.setTransform(1, 0, 0, 1, 0, TOP);
  WALLS[m.index](d, L, sc); floor(d, L, sc, m.index); WINDOWS[m.index](d, L, sc); DECOR[m.index](d, L, sc); counter(d, L, sc);
  d.put(sc.grinderSprite, L.gx - 2, 23); d.put(DE1[sc.machine], L.mx, DE1_TOP);
  if (L.pour) { d.put(KETTLES[m.index], L.pour, 34); d.put(V60, L.pour + 17, 33); }
  chairBack(d, L, sc);
}
function size(m) {
  const width = m.sizeHint?.width ?? m.track.clientWidth;
  const height = m.sizeHint?.height ?? m.track.clientHeight;
  // Preserve the scene and floor in a compact tablet bar. The browser keeps
  // the artwork pixelated when it maps these art rows to the track's CSS box.
  const pixelSize = Math.min(PX, Math.max(1, height / 48));
  const w = Math.max(60, Math.ceil(width / pixelSize)), h = Math.max(1, Math.round(height / pixelSize));
  if (w === m.w && h === m.h && m.pixelSize === pixelSize && m.L) return;
  const widthChanged = w !== m.w || m.pixelSize !== pixelSize, old = m.L;
  m.pixelSize = pixelSize; m.w = w; m.h = h; m.canvas.width = w; m.canvas.height = h;
  m.canvas.style.width = w * pixelSize + 'px'; m.canvas.style.height = h * pixelSize + 'px';
  m.ctx = m.canvas.getContext('2d'); m.ctx.imageSmoothingEnabled = false;
  if (widthChanged || !old) { m.L = layout(m); paintRoom(m); m.x = old && m.x !== null ? m.x * m.L.W / old.W : null; m.dog.x = old && m.dog.x !== null ? clamp(m.dog.x * m.L.W / old.W, DOG_EDGE, m.L.W - DOG_EDGE) : null; }
}
// ---------- simulation ----------
function step(m, dt) {
  const L = m.L, still = reduce.matches, beat = beatAt(m.p), tx = targetX(m.p, L);
  if (m.x === null) { m.x = tx; m.pf = m.p < .40 ? 'grinder' : 'group'; m.fill = m.p < .47 ? 0 : m.p >= .70 ? 1 : clamp(((m.p - .47) / .23 - .1) / .86); m.atT = 9; }
  const dx = tx - m.x;
  if (still) { m.x = tx; m.v = 0; }
  else if (dx !== 0) {
    const want = Math.sign(dx) * Math.min(40, Math.sqrt(Math.abs(dx) * 150)); m.v += clamp(want - m.v, -170 * dt, 170 * dt);
    const s = m.v * dt; if (Math.abs(dx) < .05 || Math.abs(s) >= Math.abs(dx)) { m.x = tx; m.v = 0; } else { m.x += s; m.stride += Math.abs(s) / 12; }
    if (Math.abs(dx) > .3) m.dir = Math.sign(dx);
  } else m.v = 0;
  m.walking = m.x !== tx;
  const at = !m.walking && beat !== 'walk' ? beat : null;
  if (at !== m.at) { m.cameWithPF = m.pf === 'hand'; m.at = at; m.atT = 0; } else if (at) m.atT += dt;
  if (still && at) m.atT = 99;
  if (m.p < .40) m.pf = 'grinder'; else if (m.p < .47) m.pf = 'hand';
  else if (m.pf !== 'hand' || still || (m.at === 'brew' && m.atT > .45) || m.x > L.brewRoot + 1) m.pf = 'group';
  // The cup changes hands exactly when the walking hand passes over the drip tray.
  m.cupHeld = m.dir > 0 ? m.x >= L.mx + 4 : m.x > L.mx + 12;
  const u = (m.p - .47) / .23, want = m.p < .47 ? 0 : m.p >= .70 ? 1 : clamp((u - .1) / .86);
  m.started = m.at === 'brew' && m.atT > (m.cameWithPF ? 1.15 : .45);
  if (still) m.fill = want; else if (want < m.fill) m.fill = Math.max(want, m.fill - dt * 1.5); else if (m.started || m.p >= .70) m.fill = Math.min(want, m.fill + dt * (m.p >= .70 ? 1.2 : .45));
  m.pouring = m.started && u < .985;
  const sitWant = m.at === 'sip' ? 1 : 0; m.sit = still ? sitWant : m.sit + clamp(sitWant - m.sit, -dt * 4.5, dt * 4.5);
  stepDog(m, dt);
}

// Pose targets are in character space: +x is the way the character faces, y is up-negative from the floor.
function pose(m, t, dt) {
  const L = m.L, still = reduce.matches, q = m.sit, frameN = (Math.floor(m.stride * 8) + .5) / 8, c = Math.cos(2 * Math.PI * frameN);
  const walkPose = m.walking || !m.at, face = walkPose ? m.dir : (m.at === 'window' || m.at === 'sip') ? -1 : 1;
  let bx = -Math.round(q), by = Math.round(3 * q), lean = 0, headDy = 0, eyes = 'fwd', over = false, tilt = false, held = null, farBend = 1;
  let near = {x: bx - 4, y: by - 10.5}, far = {x: bx + 4, y: by - 10.5};
  const foot = ph => { ph = ((ph % 1) + 1) % 1; if (ph < .5) return {x: 3 - 12 * ph, lift: 0}; const k = (ph - .5) * 2; return {x: -3 + 6 * k, lift: Math.sin(Math.PI * k) * 2.6}; };
  let fa = {x: 0, lift: 0}, fb = {x: 0, lift: 0};
  if (walkPose) {
    fa = foot(frameN); fb = foot(frameN + .5); if (Math.max(fa.lift, fb.lift) > 1.6) by -= 1;
    near = {x: -3 - c * 3.4, y: by - 10.5 - Math.abs(c) * .6}; far = {x: 3 + c * 3.4, y: by - 10.5 - Math.abs(c) * .6};
    if (m.cupHeld) { far = {x: 8, y: -16}; held = 'cup'; } else if (m.pf === 'hand') { far = {x: 8, y: -14}; held = 'pf'; }
  } else if (m.at === 'window') { far = {x: 9, y: -16.5}; eyes = 'up'; }
  else if (m.at === 'prep') {
    eyes = 'down';
    if ((m.p - .26) / .14 < .5) { far = {x: 1, y: -11.5}; held = 'grind'; }
    else { const cyc = still ? .6 : (m.atT % 1.6) / 1.6, press = cyc > .38 && cyc < .86; far = {x: 9, y: press ? -16 : -18}; near = {x: 1, y: -11.5}; held = 'tamp'; farBend = -1; if (press) { by += 1; headDy = 1; } }
  } else if (m.at === 'brew') {
    const T = m.atT, t0 = m.cameWithPF ? .7 : 0;
    if (m.cameWithPF && T < .7) { far = {x: 8, y: -20.5}; if (m.pf === 'hand') held = 'pf'; }      // offers the portafilter up to the group
    else if (T < t0 + .8) { far = {x: 13, y: -31}; lean = 2; eyes = 'up'; held = 'tap'; }             // taps the corner of the tablet
    else { far = {x: 8, y: -20}; eyes = 'down'; }                                                    // hand on the handle, watching the pour
  } else if (m.at === 'sip') {
    const cyc = Math.max(0, m.atT - .6) % 5.6, lift = still ? 1 : m.atT < .6 ? 0 : cyc < .9 ? ease(cyc / .9) : cyc < 2.1 ? 1 : cyc < 2.9 ? 1 - ease((cyc - 2.1) / .8) : 0;
    far = {x: bx + lerp(8, 7, lift), y: by + lerp(-14.5, -24, lift)}; near = {x: 1, y: -14.5}; held = 'cup'; over = true;
    if (lift > .85) { eyes = 'closed'; tilt = true; }
  }
  if (m.cupHeld && !held) held = 'cup';
  if (!walkPose && held !== 'tamp' && !still && Math.sin(t * 1.9) > .6) headDy -= 1;      // slow breath
  // Hands ease toward their targets so a pose change never snaps an arm.
  if (!m.hands || still || dt > .2) m.hands = {n: {...near}, f: {...far}};
  else { const k = 1 - Math.exp(-dt * 15); for (const [h, tg] of [[m.hands.n, near], [m.hands.f, far]]) { h.x += (tg.x - h.x) * k; h.y += (tg.y - h.y) * k; } }
  const ns = {x: bx + lean - 3, y: by - 21}, fs = {x: bx + lean + 3, y: by - 21};
  const nearRig = solve(ns, m.hands.n, ARM, 1), farRig = solve(fs, m.hands.f, ARM, farBend);
  const hipN = {x: bx - 2, y: by - 11}, hipF = {x: bx + 2, y: by - 11};
  const legN = solve(hipN, {x: lerp(-2 + fa.x, 4, q), y: -3 - fa.lift * (1 - q)}, LEG, -1), legF = solve(hipF, {x: lerp(2 + fb.x, 8, q), y: -3 - fb.lift * (1 - q)}, LEG, -1);
  return {face, bx, by, lean, headDy, eyes, over, tilt, held, walkPose, behind: walkPose && !held, nearRig, farRig, legN, legF};
}

function drawCharacter(m, P, t) {
  const g = m.cc.getContext('2d', {willReadFrequently:true}), d = pen(g), o = OUTFITS[m.index], L = m.L;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(1, 0, 0, 1, CX, CY);
  const leg = (rig, shade) => {
    d.stroke(rig.s, rig.e, 5, o.W); d.stroke(rig.e, rig.h, 5, o.W); d.stroke(rig.s, rig.e, 3, shade); d.stroke(rig.e, rig.h, 3, shade);
    d.put(o.shoe, Math.round(rig.h.x) - 2, Math.round(rig.h.y));
  };
  const hand = h => { const x = Math.round(h.x), y = Math.round(h.y); d.r(x - 1, y - 2, 3, 5, FACE.O); d.r(x - 2, y - 1, 5, 3, FACE.O); d.r(x - 1, y - 1, 3, 3, FACE.S); d.r(x - 1, y - 1, 2, 1, FACE.L); };
  const arm = (rig, shade) => {
    const cuff = {x: lerp(rig.s.x, rig.e.x, .72), y: lerp(rig.s.y, rig.e.y, .72)};
    if (o.long) { d.stroke(rig.s, rig.e, 5, o.U); d.stroke(rig.e, rig.h, 5, o.U); d.stroke(rig.s, rig.e, 3, shade); d.stroke(rig.e, rig.h, 3, shade); }
    else { d.stroke(rig.s, rig.e, 4, FACE.O); d.stroke(rig.e, rig.h, 4, FACE.O); d.stroke(rig.s, cuff, 5, o.U); d.stroke(rig.s, rig.e, 2, FACE.S); d.stroke(rig.e, rig.h, 2, FACE.S); d.stroke(rig.s, cuff, 3, shade); }
    hand(rig.h);
  };
  const fh = {x: Math.round(P.farRig.h.x), y: Math.round(P.farRig.h.y)};
  const farArm = () => {                                         // the forearm passes behind the cup, the hand closes over its handle
    arm(P.farRig, o.t);
    if (P.held === 'cup') { drawCup(d, fh.x - 7, fh.y - 2, m.fill, P.tilt); hand(P.farRig.h); }
  };
  leg(P.legF, o.h); leg(P.legN, o.H);
  if (P.behind) farArm();
  d.put(o.torso, P.bx + P.lean - 6, P.by - 23);
  if (o.apron) { const a = o.apron, ax = P.bx + P.lean, ay = P.by; d.r(ax - 2, ay - 22, 1, 3, a.O); d.r(ax + 2, ay - 22, 1, 3, a.O); d.o(ax - 4, ay - 19, 9, 8, a.A, a.O); d.r(ax - 1, ay - 16, 3, 2, a.a); d.o(ax - 5, ay - 12, 11, 4 - Math.round(2 * m.sit), a.A, a.O); }
  if (P.held === 'grind' || P.held === 'tamp') d.put(PF, -1, -12);
  const pfY = Math.round(P.farRig.h.y - .5);
  if (P.held === 'pf') d.put(PF, fh.x - 2, pfY);
  if (P.held === 'tamp') d.put(TAMPER, fh.x - 3, fh.y - 1);
  if (!P.over && !P.behind) farArm();
  if (P.held === 'pf') d.put(PF_GRIP, fh.x - 2, pfY);
  const hx = P.bx + P.lean - 8, hy = P.by + P.headDy - 43;
  d.put(HEAD, hx, hy);
  for (const ex of [3, 11]) {                                   // open, friendly eyes inside each 4×4 lens
    const x = hx + ex, y = hy + 12, blink = !reduce.matches && (t * 1.1) % 4.2 < .13;
    if (P.eyes === 'closed') { d.r(x + 1, y + 1, 2, 1, FACE.P); d.r(x, y + 2, 1, 1, FACE.P); d.r(x + 3, y + 2, 1, 1, FACE.P); }
    else if (blink) d.r(x, y + 2, 4, 1, FACE.P);
    else {
      const dx = P.eyes === 'fwd' && P.walkPose ? 1 : 0, dy = P.eyes === 'up' ? -1 : P.eyes === 'down' ? 1 : 0;
      d.r(x + 1, y, 2, 1, FACE.E); d.r(x, y + 1, 4, 2, FACE.E); if (dy > 0) { d.r(x + 1, y, 2, 1, FACE.S); d.r(x + 1, y + 3, 2, 1, FACE.E); }
      d.r(x + 1 + dx, y + 1 + dy, 2, 2, FACE.P); d.r(x + 2 + dx, y + 1 + dy, 1, 1, '#8a5a3c');
    }
  }
  if (P.over) farArm();
  arm(P.nearRig, o.T);
}
function drawCup(d, x, y, fill, tilt) {
  d.put(tilt ? CUP_TILT : CUP, x, y);
  const rows = Math.round(clamp(fill) * 3);
  for (let i = 0; i < rows; i++) d.r(x + 1 + (tilt && i < 2 ? 1 : 0), y + 3 - i, tilt ? 4 : 5, 1, i === rows - 1 ? '#cf9050' : '#4a2717');
}
function steam(d, x, y, t) {
  for (let i = 0; i < 3; i++) { const ph = ((t * .42 + i / 3) % 1 + 1) % 1; d.r(x + i * 2 - 1 + Math.round(Math.sin(ph * 5 + i * 2) * 1.2), y - Math.round(ph * 7), 1, ph < .55 ? 2 : 1, 'rgba(255,255,255,' + (.6 * (1 - ph)).toFixed(2) + ')'); }
}
function tablet(d, L, m, t) {
  const y = DE1_TOP + 1, live = m.started || m.fill > 0, sx = row => L.mx + SCREEN_X[row];
  for (let row = 0; row < 5; row++) d.r(sx(row), y + row, 18, 1, live ? '#0c1a22' : '#12303a');
  if (!live) { for (let i = 0; i < 4; i++) d.r(sx(2) + 1 + i * 4, y + 2, 3, 2, ['#3f8f8a', '#2f6f7a', '#3f8f8a', '#e3a34c'][i]); d.r(sx(0) + 1, y, 7, 1, '#6fb0b0'); return; }
  const n = Math.max(1, Math.round(m.fill * 18)), P = [4, 3, 2, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3], F = [4, 4, 4, 4, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
  for (let i = 0; i < n; i++) { d.r(sx(F[i]) + i, y + F[i], 1, 1, '#5db7ff'); d.r(sx(P[i]) + i, y + P[i], 1, 1, '#6fe08a'); }
  if (m.pouring && Math.floor(t * 3) & 1) d.r(sx(P[n - 1]) + n - 1, y + P[n - 1], 1, 1, '#ffffff');
}

// ---------- dachshund behaviour ----------
// Idle choices use a per-instance seed. Movement always wins over the dog's own plans.
function dogHome(m) {
  return clamp(m.x - m.dir * 24, DOG_EDGE, m.L.W - DOG_EDGE);
}
function stepDog(m, dt) {
  const g = m.dog, L = m.L, home = dogHome(m), rnd = k => hash(++g.n, k);
  const pose = (mode, duration) => {g.mode = mode; g.t = 0; g.hold = duration;};
  if (g.x === null || reduce.matches) {
    Object.assign(g, {x: home, v: 0, wander: null, mode: m.p >= .82 ? 'lie' : 'sit', t: 0, hold: 2 + rnd(2) * 3, follow: 0, intent: 'idle', dir: m.x < home ? -1 : 1});
    return;
  }
  g.t += dt;
  if (m.walking) {
    g.follow = 2; g.wander = null; g.intent = 'follow'; g.nap = false;
  } else if (g.follow > 0 && Math.abs(home - g.x) < 10) g.follow = Math.max(0, g.follow - dt);
  if (g.intent === 'follow' && g.follow === 0) {g.intent = 'idle'; pose('stand', 1 + rnd(3) * 2);}
  const goal = g.intent === 'follow' ? home : g.wander === null ? g.x : g.wander, gap = goal - g.x;
  if (g.mode === 'walk') {
    const speed = g.intent === 'follow' ? 38 : 14 + g.pace * 6;
    const want = Math.sign(gap) * Math.min(speed, Math.sqrt(Math.abs(gap) * 90));
    g.v += clamp(want - g.v, -100 * dt, 100 * dt);
    const move = g.v * dt;
    if (Math.abs(gap) < .4 || (Math.sign(move) === Math.sign(gap) && Math.abs(move) >= Math.abs(gap))) {
      g.x = goal; g.v = 0;
      if (g.intent === 'wander') {g.wander = null; g.intent = 'idle'; pose('sniff', 2 + rnd(4) * 3);}
      else {pose('stand', 1 + rnd(5)); g.dir = m.x < g.x ? -1 : 1;}
    } else {g.x = clamp(g.x + move, DOG_EDGE, L.W - DOG_EDGE); g.stride += Math.abs(move) / 7; if (Math.abs(g.v) > 1) g.dir = Math.sign(g.v);}
    return;
  }
  if (Math.abs(gap) > 6) {
    const [next, delay] = {sleep:['lie',.25], lie:['stand',.25], sit:['stand',.18], sniff:['stand',.12], stand:['walk',.12]}[g.mode];
    if (g.t > delay) pose(next, .2);
    return;
  }
  if (g.intent === 'follow') return;
  if (g.t <= g.hold) return;
  // Get up gradually before choosing a new activity; no instant sleeping-to-walking jump.
  if (g.mode === 'sleep') {pose('lie', .7); return;}
  if (g.mode === 'lie') {if(g.nap){g.nap=false;pose('sleep',6+rnd(13)*5);}else pose('stand',.7);return;}
  const pick = rnd(6);
  if (pick < .48) {
    let to = DOG_EDGE + rnd(7) * (L.W - DOG_EDGE * 2);
    if (Math.abs(to - g.x) < 22) to = clamp(g.x + (g.x < L.W/2 ? 1 : -1) * (28 + rnd(8)*30), DOG_EDGE, L.W-DOG_EDGE);
    g.wander = to; g.intent = 'wander'; g.pace = rnd(9); pose('stand', .3);
  } else if (pick < .68) {pose('sniff', 2 + rnd(10)*3);}
  else if (pick < .83) {pose('sit', 3 + rnd(11)*4); g.dir = rnd(12) < .5 ? -1 : 1;}
  else if (g.mode === 'sit') {g.nap=true;pose('lie',1.2);}
  else {pose('lie', 3 + rnd(14)*4);}
}
function drawDog(m, d, t) {
  const g = m.dog, c = m.dc.getContext('2d', {willReadFrequently:true}), k = pen(c), still = reduce.matches, walking = g.mode === 'walk', upright = walking || g.mode === 'stand' || g.mode === 'sniff';
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, DW, DH);
  const th = 2 * Math.PI * g.stride, bob = walking && Math.abs(Math.cos(th)) > .75 ? 1 : 0;
  const wag = !still && (upright || (g.mode === 'sit' && g.t < 3) || (g.mode === 'lie' && g.t % 6.1 < .7)) && (Math.floor(t * 8) & 1) === 1;
  // Diagonal pairs trot together; a leg lifts only while it swings forward, so paws never skate.
  const leg = (x, phase, near) => {
    const sw = walking ? Math.round(Math.sin(th + phase) * 1.4) : 0, lift = walking && Math.cos(th + phase) > .35 ? 1 : 0, top = 11 - bob, h = 2 + bob - lift;
    if (!near) { k.r(x + sw, top, 2, h, DOG_PAL.O); return; }
    k.r(x + sw, top, 3, h, DOG_PAL.O); k.r(x + sw + 1, top, 1, h, DOG_PAL.B); k.r(x + sw + 1, top + h - 1, 1, 1, DOG_PAL.L);
  };
  if (upright) { leg(8, 0, false); leg(13, Math.PI, false); }
  const top = {stand: 3 - bob, walk: 3 - bob, sit: 2, lie: 5, sleep: 7, sniff: 3}[g.mode];
  if (g.mode === 'sniff') {
    // Keep the long torso fixed while the muzzle dips to sniff the floor.
    c.drawImage(DOG.stand, 0, 0, 11, DOG.stand.height, 3, top, 11, DOG.stand.height);
    const dip = !still && Math.sin(t * 6) > 0 ? 1 : 0;
    c.drawImage(DOG.stand, 11, 0, DOG.stand.width-11, DOG.stand.height, 14, top+2+dip, DOG.stand.width-11, DOG.stand.height);
  } else k.put(DOG[walking ? 'stand' : g.mode], 3, top);
  if (upright) { leg(5, Math.PI, true); leg(15, 0, true); }
  const tail = upright ? (wag ? [[4, 7], [3, 7], [2, 6]] : [[4, 7], [3, 6], [2, 5]]).map(([x, y]) => [x, y - bob])
    : g.mode === 'sit' ? (wag ? [[3, 12], [2, 11], [1, 10]] : [[3, 12], [2, 12], [1, 12]])
    : wag ? [[2, 11], [1, 10]] : [[2, 12], [1, 12]];
  for (const [x, y] of tail) k.r(x, y, 1, 1, DOG_PAL.b);
  if (g.mode === 'sleep' && !still && Math.sin(t * 1.5) > .15) { k.r(8, 7, 7, 1, DOG_PAL.O); k.r(8, 8, 7, 1, DOG_PAL.B); }    // slow breath along the back
  const x = Math.round(g.x), flip = g.dir < 0;
  d.put(m.dc, flip ? x - (DW - 1 - DX) : x - DX, FLOOR - (DH - 1), flip);
}

function paint(m, t, dt) {
  const g = m.ctx, d = pen(g), L = m.L, sc = SCENES[m.index], W = L.W, rootX = Math.round(m.x), P = pose(m, t, dt);
  g.setTransform(1, 0, 0, 1, 0, m.h - ROWS);
  SKIES[m.index](d, L, m, t); g.drawImage(m.bg, 0, -TOP);
  const {gx, mx} = L, bound = L.lens(m.rawP), lit = x => x < bound;
  // room life
  if (m.index === 1) for (const px of L.pendants) if (lit(px)) { d.glow(px, 13, 9, 6, 'rgba(255,225,150,.2)'); d.r(px - 1, 8, 3, 1, '#fff6cf'); }
  if (m.index === 2) {
    const {x, w} = L.win; for (let i = 0; i < w + 8; i += 5) { const lx = x - 4 + i, ly = 4 + Math.round(2 * Math.sin(i / (w + 8) * Math.PI)); d.r(lx, ly - 1, 1, 1, '#1c2733'); d.r(lx, ly, 1, 1, ['#f6cf7a', '#f08a7a', '#8fd0c0'][(i / 5) % 3]); if ((Math.floor(t * 1.5) + i) % 4 === 0) d.r(lx, ly, 1, 1, '#fff6cf'); }
  }
  const cat = CATS[m.index];
  if (cat) { const cx = L.win.x + 4, cy = 29, tail = Math.round(Math.sin(t * 1.4) * 1.3), col = m.index === 1 ? '#5a3a22' : '#0e0f16'; d.put(cat, cx, cy); d.r(cx + 8, cy + 7, 2, 1, col); d.r(cx + 10, cy + 6 + Math.min(0, tail), 1, 2, col); d.r(cx + 10 + (tail > 0 ? 1 : 0), cy + 5 + Math.min(0, tail), 1, 1, col); }
  // grinder: beans rattle and grounds fall while the portafilter is held under the chute
  const grinding = P.held === 'grind';
  if (grinding && !reduce.matches) for (let i = 0; i < 4; i++) if (hash(i, Math.floor(t * 14)) > .5) d.r(gx + 4 + i * 2, 25 + (i & 1), 1, 1, '#3d2414');
  if (m.pf === 'grinder' && !grinding && P.held !== 'tamp') d.put(PF, gx - 10, 42);
  if (P.held !== 'tamp') d.put(TAMPER, gx - 19, 39);
  // Decent: tablet, portafilter, espresso
  tablet(d, L, m, t);
  if (m.pf === 'group') d.put(PF_LOCKED, mx + PF_AT.x, DE1_TOP + PF_AT.y);
  if (!m.cupHeld) drawCup(d, mx + CUP_AT.x, DE1_TOP + CUP_AT.y, m.fill, false);
  if (m.pouring) for (const sx of [mx + 7, mx + 10]) for (let y = DE1_TOP + CUP_AT.y; y < DE1_TOP + CUP_AT.y + 4; y++) d.r(sx, y, 1, 1, (y + Math.floor(t * 12)) & 1 ? '#d99a52' : '#7a4424');
  // character
  if (m.sit <= .5) chairFront(d, L, sc);
  drawCharacter(m, P, t);
  const flip = P.face < 0; d.put(m.cc, flip ? rootX - (CW - 1 - CX) : rootX - CX, FLOOR - CY, flip);
  const grip = {x: rootX + P.face * Math.round(P.farRig.h.x), y: FLOOR + Math.round(P.farRig.h.y)};
  if (m.pf === 'group' && m.at === 'brew' && !P.held && Math.abs(grip.x - (mx + PF_AT.x + 2)) <= 1 && Math.abs(grip.y - (DE1_TOP + PF_AT.y + 1)) <= 1) d.put(PF_GRIP, mx + PF_AT.x, DE1_TOP + PF_AT.y);
  if (grinding) for (let y = 34; y < 42; y++) if (reduce.matches || (y + Math.floor(t * 16)) % 3) d.r(gx, y, 1, 1, '#6b3f24');
  if (m.sit > .5) chairFront(d, L, sc);
  drawDog(m, d, t);
  const world = h => ({x: rootX + P.face * h.x, y: FLOOR + h.y});
  const cupAt = m.cupHeld ? {x: rootX + P.face * (Math.round(P.farRig.h.x) - 4), y: FLOOR + Math.round(P.farRig.h.y) - 2} : {x: mx + CUP_AT.x + 3, y: DE1_TOP + CUP_AT.y};
  if (m.fill > .3 && !(P.tilt)) steam(d, cupAt.x, cupAt.y - 1, t);
  // The bright/dark division lives inside the glass, never beyond its rim.
  const shade = g.createLinearGradient(bound-L.lensHalf*.25,0,bound+L.lensHalf,0);
  shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(.45,sc.veilEdge);shade.addColorStop(1,sc.veil);
  g.fillStyle=shade;g.fillRect(0,-TOP,W,ROWS+TOP);
  if (!lit(mx + 18) && (m.started || m.fill > 0)) { g.globalAlpha = .7; tablet(d, L, m, t); g.globalAlpha = 1; }
  if (m.index !== 1 && lit(L.lampX) && (m.index === 2 || m.p > .8)) { d.glow(L.lampX - 4, 31, 17, 13, m.index === 2 ? 'rgba(255,205,120,.24)' : 'rgba(255,236,180,.16)'); d.r(L.lampX - 5, 20, 11, 1, '#fff3c4'); d.r(L.lampX - 4, 16, 9, 3, m.index === 2 ? '#ffe1a0' : '#fff6dc'); }
  focusOutside(m);
  const rig = r => ({s: world(r.s), e: world(r.e), h: world(r.h)}), hx = P.bx + P.lean - 8, hy = P.by + P.headDy - 43;
  m.pose = {
    phase: m.phase, beat: m.at, walking: P.walkPose, facing: P.face, held: P.held, root: {x: rootX, y: FLOOR}, near: rig(P.nearRig), far: rig(P.farRig), legNear: rig(P.legN), legFar: rig(P.legF),
    mouth: world({x: hx + 9, y: hy + 18}), headTop: FLOOR + hy, cup: {...cupAt, held: m.cupHeld, fill: m.fill}, pf: m.pf, lit: bound, sit: m.sit,
    dog: {x: Math.round(m.dog.x), mode: m.dog.mode, facing: m.dog.dir, intent: m.dog.intent, goal: m.dog.wander},
    tools: {sill: {y: 38}, tamperGrip: {x: gx, y: 38}, pfGrip: {x: mx + PF_AT.x + 2, y: DE1_TOP + PF_AT.y + .5}, tabletTap: {x: mx + 7, y: DE1_TOP + 6}, cup: {x: mx + CUP_AT.x + 3, y: DE1_TOP + CUP_AT.y}, machine: {left: mx, right: mx + 29, top: DE1_TOP}, pour: L.pour, counterTop: 44}
  };
}


// Optional depth of field: blur the room, then restore untouched pixels inside
// the glass. Clear is the default and avoids this extra composite entirely.
function focusOutside(m){
 if(m.outsideFocus!=='blur')return;
 const copy=m.refraction,g=m.ctx;
 if(copy.width!==m.w||copy.height!==m.h){copy.width=m.w;copy.height=m.h;}
 const source=copy.getContext('2d');source.setTransform(1,0,0,1,0,0);source.clearRect(0,0,m.w,m.h);source.drawImage(m.canvas,0,0);
 // Follow the visible lens exactly: its box and its four corner radii, through touch growth and
 // the reshaping at the bar ends. Parent dialog transforms cancel in the box ratios.
 const lens=m.thumb.getBoundingClientRect(),track=m.track.getBoundingClientRect(),style=getComputedStyle(m.thumb);
 const sx=track.width?m.w/track.width:1/m.pixelSize,sy=track.height?m.h/track.height:1/m.pixelSize;
 const corner=name=>{const [x,y=x]=style[name].split(' ').map(parseFloat);return {x:(x||0)*sx,y:(y||0)*sy};};
 g.save();g.setTransform(1,0,0,1,0,0);g.filter='blur(1px)';g.drawImage(copy,0,0);g.filter='none';
 g.beginPath();g.roundRect((lens.left-track.left)*sx,(lens.top-track.top)*sy,lens.width*sx,lens.height*sy,['borderTopLeftRadius','borderTopRightRadius','borderBottomRightRadius','borderBottomLeftRadius'].map(corner));
 g.clip();g.clearRect(0,0,m.w,m.h);g.imageSmoothingEnabled=false;g.drawImage(copy,0,0);g.restore();
}

// Rendering only: the host's existing range remains the sole owner of yield values.
function create(track,thumb,canvas,index=0){
 const m={index,track,thumb,canvas,outsideFocus:'clear',p:.585,rawP:.5,anchor:.5,x:null,v:0,dir:1,stride:0,walking:false,at:null,atT:0,cameWithPF:false,pf:'grinder',fill:0,sit:0,hands:null,cupHeld:false,time:0,pose:null,w:0,h:0,L:null,dog:{x:null,v:0,dir:1,mode:'sit',t:0,hold:6,stride:0,wander:null,follow:0,intent:'idle',pace:.5,n:Math.floor(Math.random()*1000000)},dc:Object.assign(document.createElement('canvas'),{width:DW,height:DH}),cc:Object.assign(document.createElement('canvas'),{width:CW,height:CH}),bg:document.createElement('canvas'),refraction:document.createElement('canvas')};
 return {
  set(p,anchor=.5){anchor=Number.isFinite(anchor)&&anchor>0&&anchor<1?anchor:.5;if(Math.abs(anchor-m.anchor)>.00001){m.anchor=anchor;m.L=null;m.x=null;m.hands=null;m.dog.x=null;}m.rawP=clamp(Number.isFinite(p)?p:0);m.p=m.rawP<=anchor?m.rawP/anchor*.585:.585+(m.rawP-anchor)/(1-anchor)*.415;m.phase=phaseAt(m.p)},
  resize(width,height){m.sizeHint={width,height};},
  setOutsideFocus(value){m.outsideFocus=value==='blur'?'blur':'clear'},
  scene(index){if(index===m.index)return;m.index=clamp(index,0,2);m.L=null;m.x=null;m.hands=null;m.dog.x=null;},
  render(dt=0,time=0){size(m);step(m,dt);paint(m,reduce.matches?STILL_T:time,dt)},
  getState(){return {outsideFocus:m.outsideFocus,scene:m.index,progress:m.rawP,storyProgress:m.p,anchor:m.anchor,lensCentre:m.L?.lens(m.rawP),brewCentre:m.L?m.L.centre:null,phase:m.phase,pose:m.pose,pixelSize:m.pixelSize??PX,width:m.w,height:m.h}}
 };
}
window.decaidPixelYieldRenderer={create};
})();
