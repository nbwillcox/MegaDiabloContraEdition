// ============================================================
// MEGA DIABLO: CONTRA EDITION MAX
// Level 1 — Highlander Fields
// ============================================================
(() => {
const { Sprites, TILES, TILE } = SpriteKit;
const SFX = AudioSys.SFX;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
canvas.style.cursor = 'none';
const VW = 640, VH = 360;

function resize() {
  const s = Math.max(1, Math.floor(Math.min(innerWidth / VW, innerHeight / VH)));
  canvas.style.width = (VW * s) + 'px';
  canvas.style.height = (VH * s) + 'px';
}
addEventListener('resize', resize);
resize();

// ============================================================
// BITMAP FONT (3x5)
// ============================================================
const FONT = {
  A:[2,5,7,5,5],B:[6,5,6,5,6],C:[3,4,4,4,3],D:[6,5,5,5,6],E:[7,4,6,4,7],
  F:[7,4,6,4,4],G:[3,4,5,5,3],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,2],
  K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[6,5,5,5,5],O:[2,5,5,5,2],
  P:[6,5,6,4,4],Q:[2,5,5,6,3],R:[6,5,6,6,5],S:[3,4,2,1,6],T:[7,2,2,2,2],
  U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],
  Z:[7,1,2,4,7],
  '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[6,1,2,4,7],'3':[6,1,2,1,6],
  '4':[5,5,7,1,1],'5':[7,4,6,1,6],'6':[3,4,6,5,2],'7':[7,1,2,2,2],
  '8':[7,5,7,5,7],'9':[2,5,3,1,6],
  '.':[0,0,0,0,2],':':[0,2,0,2,0],'!':[2,2,2,0,2],'-':[0,0,7,0,0],
  '/':[1,1,2,4,4],"'":[2,2,0,0,0],',':[0,0,0,2,4],'?':[6,1,2,0,2],
  '>':[4,2,1,2,4],'<':[1,2,4,2,1],'+':[0,2,7,2,0],'%':[5,1,2,4,5],' ':[0,0,0,0,0],
  '★':[2,7,7,2,5],
};
function drawText(s, x, y, color, scale, align) {
  scale = scale || 1;
  const w = s.length * 4 * scale - scale;
  if (align === 'center') x -= Math.floor(w / 2);
  else if (align === 'right') x -= w;
  ctx.fillStyle = color;
  for (const chRaw of s) {
    const g = FONT[chRaw.toUpperCase()];
    if (g) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (g[r] & (4 >> c)) ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
        }
      }
    }
    x += 4 * scale;
  }
}
function drawTextShadow(s, x, y, color, scale, align) {
  drawText(s, x + scale, y + scale, '#000000', scale, align);
  drawText(s, x, y, color, scale, align);
}
function textW(s, scale) { return s.length * 4 * (scale || 1) - (scale || 1); }

// ============================================================
// SETTINGS / SAVE
// ============================================================
const DIFFS = [
  { name: 'EASY',   hp: 0.7,  dmg: 0.6, drop: 1.5, score: 0.8, lives: 4 },
  { name: 'NORMAL', hp: 1,    dmg: 1,   drop: 1,   score: 1,   lives: 3 },
  { name: 'HARD',   hp: 1.35, dmg: 1.5, drop: 0.7, score: 1.5, lives: 2 },
];
const SAVE_KEY = 'mdcem_v1';
let settings = { music: 7, sfx: 8, shake: 1, diff: 1, hiscore: 0 };
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s) settings = { ...settings, ...s };
  } catch (e) { /* fresh save */ }
  // Sanitize: a corrupt or out-of-version save must never crash the game.
  // (e.g. diff out of range -> D() returns undefined -> every frame throws.)
  const clampInt = (v, lo, hi, def) => {
    v = Math.round(Number(v));
    return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def;
  };
  settings.music = clampInt(settings.music, 0, 10, 7);
  settings.sfx = clampInt(settings.sfx, 0, 10, 8);
  settings.shake = clampInt(settings.shake, 0, 1, 1);
  settings.diff = clampInt(settings.diff, 0, DIFFS.length - 1, 1);
  settings.hiscore = Number.isFinite(Number(settings.hiscore)) ? Math.max(0, Math.floor(Number(settings.hiscore))) : 0;
}
function saveSettings() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(settings)); } catch (e) { /* private mode */ }
}
function applyVolumes() { AudioSys.setVolumes(settings.music / 10, settings.sfx / 10); }
loadSettings();
applyVolumes();
function D() { return DIFFS[settings.diff]; }

// ============================================================
// INPUT
// ============================================================
const keys = {};
let mouseX = VW / 2, mouseY = VH / 2, mouseDown = false;
let musicStarted = false;

function ensureAudio() {
  AudioSys.init();
  applyVolumes();
  if (!musicStarted) {
    musicStarted = true;
    if (FRONT_STATES.includes(state)) AudioSys.playSong('title');
  }
}

addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
  keys[k] = true;
  ensureAudio();
  if (!e.repeat) keyPressed(k);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  mouseX = (e.clientX - r.left) * (VW / r.width);
  mouseY = (e.clientY - r.top) * (VH / r.height);
  if (activeMenu) menuHover();
});
canvas.addEventListener('mousedown', e => {
  e.preventDefault();
  ensureAudio();
  if (e.button === 0) { mouseDown = true; mousePressed(); }
  else if (e.button === 2 && state === 'play' && !paused) tryDash();
});
addEventListener('mouseup', e => { if (e.button === 0) mouseDown = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ============================================================
// RNG + MAP
// ============================================================
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const MAPW = 170, MAPH = 44;          // field dimensions (widened east for the 2nd crossing)
const T_GRASS = 0, T_TALL = 1, T_THISTLE = 2, T_HEATHER = 3, T_DIRT = 4,
      T_ROCK = 5, T_WATER = 6, T_BRIDGE = 7,
      T_DFLOOR = 8, T_DDECOR = 9, T_DWALL = 10, T_DLIQ = 11;
const TILE_KEY = ['grass', 'tallgrass', 'thistle', 'heather', 'dirt', 'rock', 'water0', 'bridge'];
let map = [];       // map[y][x] of the active zone
let pathY = [];     // field path centerline per column (the LOW road)
let highY = [];     // the HIGH road centerline, only defined for cols FORK_X..MERGE_X
const FORK_X = 44, MERGE_X = 63; // the high road forks/merges before the force-field gate (70) & river (76)
let mapDirty = true;
let mapW = MAPW, mapH = MAPH;         // active zone dimensions
let zones = {};     // field + dungeons; the active one is mirrored into globals
let zone = null;
let portals = [];
const ARENA_X = 156;
const STREAM_X = 76;
const STREAM_X2 = 148; // second water crossing (Siege Crawler)

function genMap() {
  const rnd = mulberry32(0xC0FFEE);
  map = [];
  for (let y = 0; y < MAPH; y++) {
    const row = [];
    for (let x = 0; x < MAPW; x++) {
      const r = rnd();
      if (r < 0.06) row.push(T_TALL);
      else if (r < 0.10) row.push(T_THISTLE);
      else if (r < 0.14) row.push(T_HEATHER);
      else row.push(T_GRASS);
    }
    map.push(row);
  }
  pathY = [];
  let py = Math.floor(MAPH / 2);
  for (let x = 0; x < MAPW; x++) {
    if (x > 4 && x < MAPW - 6 && rnd() < 0.35) {
      py += rnd() < 0.5 ? -1 : 1;
      py = Math.max(8, Math.min(MAPH - 9, py));
    }
    if ((x >= STREAM_X - 4 && x <= STREAM_X + 6) || (x >= STREAM_X2 - 4 && x <= STREAM_X2 + 6)) py = pathY[x - 1];
    pathY.push(py);
    for (let dy = -1; dy <= 1; dy++) map[py + dy][x] = T_DIRT;
  }
  for (let i = 0; i < 90; i++) {
    const cx = 8 + Math.floor(rnd() * (MAPW - 16));
    const cy = 4 + Math.floor(rnd() * (MAPH - 8));
    if (Math.abs(cy - pathY[cx]) < 4) continue;
    if (cx >= STREAM_X - 2 && cx <= STREAM_X + 4) continue;
    if (cx >= STREAM_X2 - 2 && cx <= STREAM_X2 + 4) continue;
    if (cx >= ARENA_X - 3) continue;
    const n = 1 + Math.floor(rnd() * 4);
    for (let j = 0; j < n; j++) {
      const x = cx + Math.floor(rnd() * 3) - 1, y = cy + Math.floor(rnd() * 3) - 1;
      if (x > 1 && x < MAPW - 2 && y > 1 && y < MAPH - 2 && Math.abs(y - pathY[x]) > 2) {
        map[y][x] = T_ROCK;
      }
    }
  }
  for (let y = 0; y < MAPH; y++) {
    for (let x = STREAM_X; x < STREAM_X + 3; x++) map[y][x] = T_WATER;
    for (let x = STREAM_X2; x < STREAM_X2 + 3; x++) map[y][x] = T_WATER;
  }
  const by = pathY[STREAM_X];
  for (let y = by - 1; y <= by + 1; y++) {
    for (let x = STREAM_X - 1; x < STREAM_X + 4; x++) map[y][x] = T_BRIDGE;
  }
  const by2 = pathY[STREAM_X2];
  for (let y = by2 - 1; y <= by2 + 1; y++) {
    for (let x = STREAM_X2 - 1; x < STREAM_X2 + 4; x++) map[y][x] = T_BRIDGE;
  }
  // ---- Branching path: a high road (north, rocky/narrow) forks off the low road ----
  highY = [];
  const hPeak = Math.max(5, pathY[FORK_X] - 11), span = MERGE_X - FORK_X;
  for (let x = FORK_X; x <= MERGE_X; x++) {
    const t = (x - FORK_X) / span;
    let hy;
    if (t < 0.34) hy = Math.round(pathY[FORK_X] + (hPeak - pathY[FORK_X]) * (t / 0.34));      // ramp up off the path
    else if (t > 0.66) hy = Math.round(hPeak + (pathY[MERGE_X] - hPeak) * ((t - 0.66) / 0.34)); // ramp back down
    else hy = hPeak;                                                                            // northern plateau
    highY[x] = Math.max(4, Math.min(MAPH - 5, hy));
  }
  for (let x = FORK_X; x <= MERGE_X; x++) {
    const hy = highY[x], hyP = highY[Math.max(FORK_X, x - 1)], hyN = highY[Math.min(MERGE_X, x + 1)];
    const lo = Math.min(hy, hyP, hyN) - 1, hi = Math.max(hy, hyP, hyN) + 1; // span bridges the step to both neighbours (no diagonal gaps)
    for (let yy = lo; yy <= hi; yy++) if (yy > 1 && yy < MAPH - 2) map[yy][x] = T_DIRT;
    for (let yy = lo - 1; yy <= hi + 1; yy++) if (yy > 1 && yy < MAPH - 2 && map[yy][x] === T_ROCK) map[yy][x] = T_GRASS; // walkable margin; rock further out stays (narrow/rocky feel)
  }
  // boss arena: clear interior, 4-tile rock ring around it
  const ay = pathY[ARENA_X];
  const ix0 = ARENA_X + 1, ix1 = MAPW - 4, iy0 = ay - 8, iy1 = ay + 8;
  for (let y = 2; y < MAPH - 2; y++) {
    for (let x = ARENA_X - 2; x < MAPW - 2; x++) {
      const inside = x >= ix0 && x <= ix1 && y >= iy0 && y <= iy1;
      const inRing = x >= ix0 - 4 && y >= iy0 - 4 && y <= iy1 + 4;
      if (inside) {
        map[y][x] = (rnd() < 0.12) ? T_HEATHER : (rnd() < 0.5 ? T_GRASS : T_DIRT);
      } else if (inRing) {
        map[y][x] = T_ROCK;
      }
    }
  }
  carveEntrance();
  for (let x = 0; x < MAPW; x++) { map[0][x] = T_ROCK; map[1][x] = T_ROCK; map[MAPH - 1][x] = T_ROCK; map[MAPH - 2][x] = T_ROCK; }
  for (let y = 0; y < MAPH; y++) { map[y][0] = T_ROCK; map[y][1] = T_ROCK; map[y][MAPW - 1] = T_ROCK; map[y][MAPW - 2] = T_ROCK; }
  mapDirty = true;
}

function carveEntrance() {
  const ay = pathY[ARENA_X];
  for (let y = ay - 2; y <= ay + 2; y++) {
    map[y][ARENA_X] = T_DIRT; map[y][ARENA_X - 1] = T_DIRT; map[y][ARENA_X - 2] = T_DIRT;
  }
  mapDirty = true;
}
function sealEntrance() {
  const ay = pathY[ARENA_X];
  for (let y = ay - 3; y <= ay + 3; y++) {
    if (y >= 0 && y < MAPH) { map[y][ARENA_X - 1] = T_ROCK; map[y][ARENA_X - 2] = T_ROCK; }
  }
  mapDirty = true;
}

function tileAt(px, pyy) {
  const tx = Math.floor(px / TILE), ty = Math.floor(pyy / TILE);
  if (tx < 0 || ty < 0 || tx >= mapW || ty >= mapH) return T_ROCK;
  return map[ty][tx];
}
function isSolid(px, pyy) {
  const t = tileAt(px, pyy);
  if (t === T_ROCK || t === T_WATER || t === T_DWALL || t === T_DLIQ) return true;
  if (zone && zone.id === 'field') {
    for (const s of structures) if (px >= s.x0 && px <= s.x1 && pyy >= s.y0 && pyy <= s.y1) return true;
    for (const c of cover) if (!c.dead && Math.abs(px - c.x) < 9 && Math.abs(pyy - c.y) < 7) return true;
  }
  return false;
}
function isWall(px, pyy) {
  const t = tileAt(px, pyy);
  if (t === T_ROCK || t === T_DWALL) return true;
  if (structures.length && zone && zone.id === 'field') {
    for (const s of structures) if (s.wall && px >= s.x0 && px <= s.x1 && pyy >= s.y0 && pyy <= s.y1) return true;
  }
  return false;
}

function moveBody(b, dx, dy, ignoreTiles) {
  if (ignoreTiles) { b.x += dx; b.y += dy; return; }
  const r = b.r;
  if (dx !== 0) {
    const nx = b.x + dx, sx = nx + Math.sign(dx) * r;
    if (!isSolid(sx, b.y - r * 0.6) && !isSolid(sx, b.y + r * 0.6)) b.x = nx;
  }
  if (dy !== 0) {
    const ny = b.y + dy, sy = ny + Math.sign(dy) * r;
    if (!isSolid(b.x - r * 0.6, sy) && !isSolid(b.x + r * 0.6, sy)) b.y = ny;
  }
}

// ============================================================
// MINIMAP
// ============================================================
const miniCanvas = document.createElement('canvas');
miniCanvas.width = MAPW; miniCanvas.height = MAPH;
const MINI_COLS = ['#3f6b2e', '#46752f', '#4d6b3a', '#5e5a44', '#9b7b4f', '#565d64', '#2b5d8f', '#7d5a36'];
const MINI_THEME = {
  electric: { 8: '#23262e', 9: '#2a2e38', 10: '#0d0f16', 11: '#54e0ff' },
  fire:     { 8: '#3a2018', 9: '#46261c', 10: '#1c0c06', 11: '#d85a18' },
  water:    { 8: '#2a4a52', 9: '#315a62', 10: '#122832', 11: '#2468a0' },
  ice:      { 8: '#c8dce8', 9: '#d4e6f0', 10: '#6a92b0', 11: '#a8d8f4' },
  earth:    { 8: '#4a3a22', 9: '#564430', 10: '#241a0c', 11: '#786840' },
};
function buildMinimap() {
  miniCanvas.width = mapW; miniCanvas.height = mapH;
  const g = miniCanvas.getContext('2d');
  for (let y = 0; y < mapH; y++) {
    for (let x = 0; x < mapW; x++) {
      const t = map[y][x];
      g.fillStyle = t >= T_DFLOOR ? zone.miniCols[t] : MINI_COLS[t];
      g.fillRect(x, y, 1, 1);
    }
  }
  mapDirty = false;
}

// ============================================================
// WEAPONS
// ============================================================
const WEAPONS = [
  { id: 'buster', name: 'M-BUSTER',        color: '#ffe34a', colorD: '#b89a14', rate: 0.13, ammoMax: Infinity },
  { id: 'spread', name: 'SPREAD GUN',      color: '#ff8a2a', colorD: '#a8500e', rate: 0.26, ammoMax: 40 },
  { id: 'laser',  name: 'PULSE LASER',     color: '#4ae0ff', colorD: '#1583a0', rate: 0.32, ammoMax: 24 },
  { id: 'homing', name: 'SEEKER MISSILES', color: '#ff5ad2', colorD: '#a31a7e', rate: 0.45, ammoMax: 28 },
  { id: 'wave',   name: 'WAVE CANNON',     color: '#52ff7a', colorD: '#1a9c3f', rate: 0.30, ammoMax: 32 },
];
const podSprites = {
  spread: Sprites.makePod('#ff8a2a', '#ffc285'),
  laser:  Sprites.makePod('#4ae0ff', '#b7f3ff'),
  homing: Sprites.makePod('#ff5ad2', '#ffb3ec'),
  wave:   Sprites.makePod('#52ff7a', '#b0ffc5'),
};

// ============================================================
// GAME STATE
// ============================================================
const FRONT_STATES = ['title', 'options', 'howto', 'brief', 'soundtest'];
let state = 'title';
let paused = false;
let optionsFrom = 'title';
let player, enemies, pBullets, eBullets, beams, particles, pickups, pods, floats, banners;
let flags, decals, birds, clouds, ghosts;
let structures = [], foundryTotal = 0; // foundry collision boxes + count (field-only facilities)
let gates = []; // force-field gates (energy walls powered by pylons)
let camX = 0, camY = 0, shake = 0, freezeT = 0, hurtFlash = 0;
let score = 0, kills = 0, deaths = 0, totalEnemies = 0, playTime = 0;
let lives = 3, continues = 3;
let comboN = 0, comboT = 0;
let respawnPt = null;
let boss = null, warden = null, bossTriggered = false, bossDying = 0, winTimer = 0;
let ironGate = null, emplacement = null; // Iron Gate fortress + Gun Emplacement mini-boss
let convoy = null, convoyTriggered = false; // the moving Convoy set-piece
let gunship = null, gunshipTriggered = false; // the Airstrike Gunship mini-boss
let crawler = null; // the Siege Crawler (second crossing) mini-boss
let finale = null, finaleArmed = false, omega = null, trueEnding = false; // the SECRET FINALE: Omega Prime, the World-Breaker
let shockwaves = [], convoyDestroyed = false; // Omega's ground-pound rings + a 100%-completion gate signal
let mines = [], fences = []; // environmental hazards (proximity mines + laser fences)
let cover = []; // destructible cover (sandbags/crates that block shots + movement)
let fires = new Map(), scorched = new Set(), fireCrackleT = 0; // spreading grass fire (field-only)
let weather = null; // dynamic field weather (clear→overcast→rain→storm, escalating east toward the boss)
let outposts = [], secretsRevealed = false; // friendly NPC survivor outposts + the intel-boon minimap reveal
let forkSignSeen = false; // one-shot fork announcement banner
let gameT = 0, titleT = 0, guideBlink = 0, lowHpT = 0;
let banner2 = null;
let showMap = true;
// briefing
let briefChars = 0, briefBlip = 0;
// continue screen
let contCount = 9, contT = 0;
// win screens
let winPhase = 'tally', tallyT = 0, creditsY = 0, newHiscore = false;

const BRIEF_LINES = [
  'YEAR 199X.',
  '',
  'THE MACHINE LEGION HAS SEIZED THE',
  'HIGHLAND FIELDS. EVERY ARMORED DIVISION',
  'SENT AGAINST THEM... DESTROYED.',
  '',
  'YOU ARE SGT. MAC LEOD, THISTLE BRIGADE.',
  'LAST SOLDIER STANDING.',
  '',
  'YOUR MISSION:',
  'CROSS THE FIELDS. BREAK THE LEGION.',
  'DESTROY HIGHLANDER PRIME.',
  '',
  'GOOD LUCK, SOLDIER.',
];
const CREDIT_LINES = [
  'MEGA DIABLO: CONTRA EDITION MAX',
  '',
  '- A CLAUDE GAMES PRODUCTION -',
  '',
  'GAME DESIGN', 'FABLE 5', '',
  'PIXEL ART', 'FABLE 5', '',
  'CHIPTUNE AUDIO', 'FABLE 5', '',
  'ENGINE PROGRAMMING', 'FABLE 5', '',
  'QA TESTING', 'SGT. MAC LEOD', '',
  'SPECIAL THANKS', 'NICHOLAS', '',
  '',
  'THE HIGHLANDS REMEMBER YOU.',
  '',
  'THANK YOU FOR PLAYING!',
];

// ============================================================
// MENUS
// ============================================================
let activeMenu = null; // { items, sel, onBack, x, y, lineH, rects }
function setMenu(items, onBack, x, y, lineH) {
  activeMenu = { items, sel: 0, onBack, x: x || VW / 2, y: y || 170, lineH: lineH || 18, rects: [] };
}
function menuMoveSel(dir) {
  if (!activeMenu) return;
  activeMenu.sel = (activeMenu.sel + activeMenu.items.length + dir) % activeMenu.items.length;
  SFX.menuMove();
}
function menuActivate() {
  const it = activeMenu.items[activeMenu.sel];
  if (it.act) { SFX.menuSelect(); it.act(); }
  else if (it.adj) { it.adj(1); SFX.menuMove(); }
}
function menuAdjust(dir) {
  const it = activeMenu.items[activeMenu.sel];
  if (it.adj) { it.adj(dir); SFX.menuMove(); }
}
function menuHover() {
  if (!activeMenu) return;
  for (const r of activeMenu.rects) {
    if (mouseX >= r.x && mouseX <= r.x + r.w && mouseY >= r.y && mouseY <= r.y + r.h) {
      if (activeMenu.sel !== r.i) { activeMenu.sel = r.i; SFX.menuMove(); }
      return;
    }
  }
}
function menuClick() {
  if (!activeMenu) return false;
  for (const r of activeMenu.rects) {
    if (mouseX >= r.x && mouseX <= r.x + r.w && mouseY >= r.y && mouseY <= r.y + r.h) {
      activeMenu.sel = r.i;
      const it = activeMenu.items[r.i];
      if (it.slider && r.barX !== undefined) {
        const v = Math.round(((mouseX - r.barX) / r.barW) * 10);
        it.slider.set(Math.max(0, Math.min(10, v)));
        SFX.menuMove();
      } else menuActivate();
      return true;
    }
  }
  return false;
}

function openTitleMenu() {
  setMenu([
    { label: () => 'START MISSION', act: startBriefing },
    { label: () => 'DIFFICULTY: ' + D().name, adj: d => { settings.diff = (settings.diff + DIFFS.length + d) % DIFFS.length; saveSettings(); } },
    { label: () => 'OPTIONS', act: () => openOptions('title') },
    { label: () => 'SOUND TEST', act: openSoundTest },
    { label: () => 'HOW TO PLAY', act: () => { state = 'howto'; activeMenu = null; } },
  ], null, VW / 2, 156, 15);
}

// ---------- SOUND TEST ----------
const TRACKS = [
  { id: 'title', name: 'HIGHLAND ANTHEM',  desc: 'TITLE THEME' },
  { id: 'field', name: 'HIGHLANDER MARCH', desc: 'STAGE 1: HIGHLANDER FIELDS' },
  { id: 'boss',  name: 'PRIME DIRECTIVE',  desc: 'BOSS: HIGHLANDER PRIME' },
  { id: 'd1',    name: 'VOLTAGE RAVE',     desc: 'THE VOLT WORKS' },
  { id: 'd2',    name: 'SLAG ANTHEM',      desc: 'MAGMA FOUNDRY' },
  { id: 'd3',    name: 'STILL WATERS',     desc: 'TIDAL GROTTO' },
  { id: 'd4',    name: 'BELOW ZERO',       desc: 'GLACIAL DEPTHS' },
  { id: 'd5',    name: 'BARROW HOEDOWN',   desc: 'THE IRON BARROW' },
  { id: 'victory',  name: 'VICTORY FANFARE',  desc: 'MISSION COMPLETE JINGLE', jingle: () => SFX.victory() },
  { id: 'gameover', name: 'LAST TRANSMISSION', desc: 'GAME OVER STING', jingle: () => { AudioSys.stopMusic(); SFX.gameOverSting(); } },
];
let nowPlayingId = 'title';

function openSoundTest() {
  state = 'soundtest';
  nowPlayingId = 'title';
  const items = TRACKS.map((t, i) => ({
    label: () => String(i + 1).padStart(2, '0') + ' ' + t.name + (nowPlayingId === t.id ? '  <' : ''),
    act: () => {
      nowPlayingId = t.id;
      if (t.jingle) t.jingle();
      else AudioSys.playSong(t.id);
    },
  }));
  items.push({ label: () => 'BACK', act: closeSoundTest });
  setMenu(items, closeSoundTest, VW / 2, 64, 16);
}
function closeSoundTest() {
  SFX.menuBack();
  AudioSys.playSong('title');
  state = 'title';
  openTitleMenu();
}
function openOptions(from) {
  optionsFrom = from;
  state = from === 'pause' ? 'play' : 'options';
  if (from === 'pause') optionsOverlay = true; else optionsOverlay = false;
  setMenu([
    { label: () => 'MUSIC VOLUME', slider: { get: () => settings.music, set: v => { settings.music = v; applyVolumes(); saveSettings(); } },
      adj: d => { settings.music = Math.max(0, Math.min(10, settings.music + d)); applyVolumes(); saveSettings(); } },
    { label: () => 'SFX VOLUME', slider: { get: () => settings.sfx, set: v => { settings.sfx = v; applyVolumes(); saveSettings(); } },
      adj: d => { settings.sfx = Math.max(0, Math.min(10, settings.sfx + d)); applyVolumes(); saveSettings(); } },
    { label: () => 'SCREEN SHAKE: ' + (settings.shake ? 'ON' : 'OFF'), adj: () => { settings.shake = settings.shake ? 0 : 1; saveSettings(); } },
    { label: () => 'RESET HIGH SCORE', act: () => { settings.hiscore = 0; saveSettings(); } },
    { label: () => 'BACK', act: closeOptions },
  ], closeOptions, VW / 2, 150, 20);
}
let optionsOverlay = false;
function closeOptions() {
  SFX.menuBack();
  if (optionsFrom === 'pause') { optionsOverlay = false; openPauseMenu(); }
  else { state = 'title'; openTitleMenu(); }
}
function openPauseMenu() {
  setMenu([
    { label: () => 'RESUME', act: () => { paused = false; activeMenu = null; } },
    { label: () => 'OPTIONS', act: () => openOptions('pause') },
    { label: () => 'RETRY CHECKPOINT', act: () => { respawn(); paused = false; activeMenu = null; } },
    { label: () => 'QUIT TO TITLE', act: quitToTitle },
  ], () => { paused = false; activeMenu = null; }, VW / 2, 150, 20);
}
function quitToTitle() {
  saveHiscore();
  paused = false; optionsOverlay = false;
  state = 'title';
  AudioSys.playSong('title');
  openTitleMenu();
}
function saveHiscore() {
  if (score > settings.hiscore) { settings.hiscore = score; newHiscore = true; saveSettings(); }
}

// ============================================================
// FLOW
// ============================================================
function startBriefing() {
  state = 'brief';
  activeMenu = null;
  briefChars = 0;
}
function briefTotalChars() { return BRIEF_LINES.reduce((a, l) => a + l.length, 0); }

function newGame() {
  genMap();
  const sx = 6 * TILE, sy = pathY[6] * TILE + TILE / 2;
  player = {
    x: sx, y: sy, r: 6, hp: 28, hpMax: 28,
    speed: 132, face: 'down', animT: 0, moving: false,
    weapons: [{ ...WEAPONS[0], ammo: Infinity }],
    cur: 0, cooldown: 0, invuln: 0, flashT: 0, dead: false, deathT: 0,
    chargeT: 0, prevCharge: 0, dashT: 0, dashCD: 0, dashDX: 1, dashDY: 0,
    vx: 0, vy: 0, portalCD: 0, upgrades: {},
  };
  enemies = []; pBullets = []; eBullets = []; beams = [];
  particles = []; pickups = []; pods = []; floats = []; banners = [];
  flags = []; decals = []; birds = []; ghosts = [];
  clouds = []; structures = []; foundryTotal = 0; gates = [];
  const crnd = mulberry32(0xC10D);
  for (let i = 0; i < 6; i++) {
    clouds.push({ x: crnd() * MAPW * TILE, y: crnd() * MAPH * TILE, vx: 5 + crnd() * 8, s: 40 + crnd() * 60 });
  }
  weather = { intensity: 0, flash: 0, flashCD: 5 + Math.random() * 4, hissT: 0, douseT: 0, rain: [] };
  for (let i = 0; i < 160; i++) weather.rain.push({ x: Math.random() * (VW + 60) - 30, y: Math.random() * VH, spd: 520 + Math.random() * 260, len: 7 + Math.random() * 7 });
  score = 0; kills = 0; deaths = 0; playTime = 0;
  comboN = 0; comboT = 0;
  lives = D().lives; continues = 3;
  newHiscore = false;
  boss = null; warden = null; bossTriggered = false; bossDying = 0; winTimer = 0;
  ironGate = null; emplacement = null;
  convoy = null; convoyTriggered = false;
  gunship = null; gunshipTriggered = false;
  crawler = null;
  finale = null; finaleArmed = false; omega = null; trueEnding = false; shockwaves = []; convoyDestroyed = false;
  mines = []; fences = []; cover = [];
  outposts = []; secretsRevealed = false; forkSignSeen = false;
  freezeT = 0; hurtFlash = 0;
  respawnPt = { x: sx, y: sy };
  spawnLevel();
  // assemble zones: the field plus five themed dungeons behind black-hole portals
  zones = {
    field: {
      id: 'field', title: 'HIGHLANDER FIELDS', map, w: MAPW, h: MAPH,
      enemies, pickups, pods, decals, birds, clouds, portals: [], music: 'field', spawn: { x: sx, y: sy },
    },
  };
  totalEnemies = enemies.length;
  for (let i = 0; i < DUNGEON_DEFS.length; i++) {
    const def = DUNGEON_DEFS[i];
    const hole = placePortalSite(def);
    const ret = { x: hole.x, y: hole.y + (def.side < 0 ? 2 : -2) * TILE };
    const z = genDungeon(def, ret, i);
    zones[def.id] = z;
    zones.field.portals.push({ x: hole.x, y: hole.y, dest: { zone: def.id, x: z.spawn.x, y: z.spawn.y }, color: def.color });
    totalEnemies += z.enemies.length;
  }
  clearFoundryYards(); // portals may have dropped rock into a bay yard — clear it now
  switchZone('field');
  camX = player.x - VW / 2; camY = player.y - VH / 2;
  banner('HIGHLANDER FIELDS', '#cdebb0', 2.6);
  banner2 = { text: 'DESTROY THE ROBOT LEGION  >  GO EAST', t: 2.6 };
  state = 'play';
  paused = false; activeMenu = null;
  AudioSys.playSong('field');
}

function respawn() {
  if (zone && zone.id !== 'field') switchZone('field');
  player.x = respawnPt.x; player.y = respawnPt.y;
  player.hp = player.hpMax;
  player.dead = false; player.deathT = 0;
  player.invuln = 2.5;
  player.chargeT = 0; player.dashT = 0; player.dashCD = 0;
  pBullets = []; eBullets = []; beams = []; ghosts = [];
  comboN = 0; comboT = 0;
  // reset an interrupted boss fight
  if (bossTriggered) {
    if (boss) { boss.hp = 0; enemies = enemies.filter(e => e !== boss); boss = null; }
    bossTriggered = false; bossDying = 0;
    carveEntrance();
    AudioSys.playSong('field');
  }
  camX = player.x - VW / 2; camY = player.y - VH / 2;
}

function banner(text, color, dur) {
  banners.push({ text, color: color || '#ffffff', t: dur || 2.2, max: dur || 2.2 });
}

// ============================================================
// LEVEL POPULATION
// ============================================================
function addEnemy(type, x, y, mods) {
  const base = { type, x, y, awake: false, hitFlash: 0, animT: Math.random() * 2, shootT: 1 + Math.random() * 2 };
  if (type === 'grunt')  Object.assign(base, { hp: 4,  r: 7,  speed: 46, touch: 3 });
  if (type === 'drone')  Object.assign(base, { hp: 3,  r: 7,  speed: 78, touch: 2, orbitA: Math.random() * 6.28, fly: true });
  if (type === 'buzzer') Object.assign(base, { hp: 2,  r: 7,  speed: 90, touch: 0, fly: true, beepT: 0, wob: Math.random() * 6.28 });
  if (type === 'tank')   Object.assign(base, { hp: 16, r: 11, speed: 22, touch: 5, bodyA: Math.PI, turretA: Math.PI });
  if (type === 'tripod') Object.assign(base, { hp: 9,  r: 9,  speed: 34, touch: 3, lstate: 'idle', lT: 0, lA: 0 });
  if (type === 'mortar') Object.assign(base, { hp: 12, r: 10, speed: 16, touch: 4 });
  if (type === 'shield') Object.assign(base, { hp: 10, r: 8, speed: 30, touch: 3, facing: Math.PI, shieldArc: 1.22, shieldFlash: 0, bashState: 'ready', bashT: 0 });
  if (type === 'medic')  Object.assign(base, { hp: 5,  r: 7,  speed: 70, touch: 0, fly: true, healT: Math.random() * 0.6, target: null, orbitA: Math.random() * 6.28 });
  if (type === 'hound')  Object.assign(base, { hp: 3,  r: 6,  speed: 105, touch: 3, lstate: 'chase', lT: 0, lungeCD: Math.random() * 0.8, lungeA: 0, spreadA: (Math.random() - 0.5) * 1.0, lvx: 0, lvy: 0 });
  if (type === 'burrower') Object.assign(base, { hp: 8, r: 8, touch: 4, speed: 60, bstate: 'buried', bT: 1.5 + Math.random() * 1.5 });
  if (type === 'foundry') Object.assign(base, { hp: 40, r: 20, speed: 0, touch: 0, spawnT: 2 + Math.random() * 1.5, doorT: 0, clankT: Math.random() * 1.6, wakeR: 340 });
  if (type === 'pylon')  Object.assign(base, { hp: 12, r: 8, speed: 0, touch: 0, wakeR: 0 });
  if (type === 'depot')  Object.assign(base, { hp: 10, r: 12, speed: 0, touch: 0, wakeR: 220 });
  if (type === 'commtower') Object.assign(base, { hp: 18, r: 14, speed: 0, touch: 0, wakeR: 320, influence: 250, pingT: 0 });
  if (type === 'emplacement') Object.assign(base, { hp: 90, r: 16, speed: 0, touch: 0, wakeR: 360, atkT: 1.5, atkN: -1, muzzle: 0 });
  if (type === 'hauler') Object.assign(base, { hp: 50, r: 16, speed: 0, touch: 4, bodyA: 0 });
  if (type === 'gunship') Object.assign(base, { hp: 60, r: 16, speed: 0, touch: 0, atkT: 1.6, atkN: -1, moveT: 0, rotorT: 0, phase2: false, tx: 0, ty: 0 });
  if (type === 'crawler') Object.assign(base, { hp: 100, r: 20, speed: 0, touch: 5, atkT: 1.6, atkN: -1, charge: 0, chargeA: 0, muzzle: 0, limitX: 0 });
  if (type === 'turret') Object.assign(base, { hp: 8,  r: 8,  speed: 0,  touch: 0, hidden: true, phase: 'down', phT: 0, volleys: 0 });
  if (type === 'tesla')  Object.assign(base, { hp: 6,  r: 7,  speed: 0,  touch: 2 });
  if (type === 'warden') Object.assign(base, { hp: 70, r: 13, speed: 22, touch: 5, atkT: 2 });
  if (mods) Object.assign(base, mods);
  if (base.elite) { // veteran: tankier, a touch faster (faster fire handled in updateEnemy)
    base.hp = Math.round(base.hp * 1.6);
    base.speed = Math.round((base.speed || 0) * 1.18);
  }
  base.hp = Math.max(1, Math.round(base.hp * D().hp));
  base.hpMax = base.hp;
  enemies.push(base);
  return base;
}

// drop a pack of riot hounds around a tile, hidden in the grass until the player closes in
function addPack(tx, n) {
  const cy = pathY[tx];
  for (let i = 0; i < n; i++) {
    let x, y, tries = 0;
    do {
      x = (tx + Math.random() * 6 - 3) * TILE;
      y = (cy + Math.random() * 8 - 4) * TILE;
      tries++;
    } while (isSolid(x, y) && tries < 20);
    if (tries < 20) addEnemy('hound', x, y, { wakeR: 260 });
  }
}

// place an armored foundry off the path and register its solid footprint
function addFoundry(tx, side) {
  const ty = pathY[tx] + side * 4;
  const fx = tx * TILE + TILE / 2, fy = ty * TILE;
  const f = addEnemy('foundry', fx, fy);
  structures.push({ owner: f, x0: fx - 17, y0: fy - 19, x1: fx + 17, y1: fy + 3 });
  foundryTotal++;
  return f;
}

// clear a rock-free spawn yard in front of each foundry's bay (run AFTER all terrain,
// incl. dungeon-portal rock rings, is placed) so children never spawn stuck in rock
function clearFoundryYards() {
  for (const f of enemies) {
    if (f.type !== 'foundry') continue;
    const tx = Math.floor(f.x / TILE), ty = Math.round(f.y / TILE);
    for (let ry = ty; ry <= ty + 2; ry++)
      for (let rx = tx - 1; rx <= tx + 1; rx++)
        if (rx > 0 && rx < MAPW && ry > 0 && ry < MAPH && map[ry][rx] === T_ROCK) map[ry][rx] = T_GRASS;
  }
}

// a destructible supply depot off the path (armory = bigger guaranteed payload)
function addDepot(tx, dy, armory) {
  const ty = Math.max(2, Math.min(MAPH - 3, pathY[tx] + dy));
  map[ty][tx] = T_GRASS; // footing
  const dx = tx * TILE + 12, dyy = ty * TILE + 12;
  const d = addEnemy('depot', dx, dyy, armory ? { armory: true } : undefined);
  structures.push({ owner: d, x0: dx - 11, y0: dyy - 12, x1: dx + 11, y1: dyy + 3 });
  return d;
}

// a comm/jammer tower overlooking a camp (solid base; influence handled in updateEnemy)
function addCommTower(tx, side) {
  const ty = pathY[tx] + side * 5;
  const cx = tx * TILE + TILE / 2, cy = ty * TILE;
  map[ty][tx] = T_GRASS;
  const t = addEnemy('commtower', cx, cy);
  structures.push({ owner: t, x0: cx - 7, y0: cy - 8, x1: cx + 7, y1: cy + 3 }); // solid base only
  return t;
}

// the Iron Gate: a fortress wall + sealed blast door spanning the path, guarded by a
// Gun Emplacement mini-boss. Killing the emplacement opens the door.
function addIronGate(tx) {
  const wx = tx * TILE, w = 18, cy = pathY[tx];
  const doorY0 = (cy - 2) * TILE, doorY1 = (cy + 3) * TILE; // 5-tile blast door
  const g = { wx, w, doorY0, doorY1, open: false, breachT: 0 };
  // full-height fortress wall (solid + bullet-blocking) with a separate door box
  structures.push({ gate: g, x0: wx, y0: 0, x1: wx + w, y1: doorY0, wall: true });
  structures.push({ gate: g, x0: wx, y0: doorY1, x1: wx + w, y1: MAPH * TILE, wall: true });
  structures.push({ gate: g, x0: wx, y0: doorY0, x1: wx + w, y1: doorY1, wall: true, door: true });
  ironGate = g;
  // clear an approach apron in front of the wall (the kill-box) of any rock
  for (let ry = cy - 6; ry <= cy + 6; ry++)
    for (let rx = tx - 4; rx < tx; rx++)
      if (rx > 0 && ry > 0 && ry < MAPH && map[ry][rx] === T_ROCK) map[ry][rx] = T_GRASS;
  emplacement = addEnemy('emplacement', wx - 8, (cy + 0.5) * TILE, { gate: g });
  return g;
}

// the Siege Crawler blocking the second water crossing at column sx2
function addCrossing(sx2) {
  const by = pathY[sx2];
  crawler = addEnemy('crawler', (sx2 + 2) * TILE, by * TILE, { wakeR: 380 });
  crawler.limitX = (sx2 - 1) * TILE + 12; // creeps west to the bridge's near edge
  // a block box gating the whole bridge until the crawler dies (water gates the rest)
  structures.push({ owner: crawler, x0: (sx2 - 1) * TILE, y0: (by - 2) * TILE, x1: (sx2 + 4) * TILE, y1: (by + 3) * TILE });
  return crawler;
}

// ----- Environmental hazards: proximity mines + laser fences -----
function addMinefield(cx, cy, n) {
  for (let i = 0; i < n; i++) {
    let x, y, tries = 0;
    do { x = (cx + Math.random() * 9 - 4.5) * TILE; y = (cy + Math.random() * 9 - 4.5) * TILE; tries++; }
    while (isSolid(x, y) && tries < 12);
    if (tries < 12) mines.push({ x, y, state: 'idle', fuseT: 0, beepT: 0, dead: false });
  }
}
function addFence(tx, phase, cyT) {
  const cy = cyT != null ? cyT : pathY[tx], x = tx * TILE + 12;
  fences.push({ x1: x, y1: (cy - 4) * TILE, x2: x, y2: (cy + 4) * TILE, t: (phase || 0) * 2.8, period: 2.8, onDur: 1.0, warnDur: 0.4, on: false, warn: false });
}
function mineExplode(m) {
  explosion(m.x, m.y, false);
  SFX.explode(); addShake(2);
  if (!player.dead && player.invuln <= 0 && Math.hypot(player.x - m.x, player.y - m.y) < 30) hurtPlayer(5);
  m.dead = true;
}
function segDist(px, py, x1, y1, x2, y2) {
  const lx = x2 - x1, ly = y2 - y1, len2 = lx * lx + ly * ly || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * lx + (py - y1) * ly) / len2));
  return Math.hypot(px - (x1 + lx * t), py - (y1 + ly * t));
}
function updateMines(dt) {
  for (const m of mines) {
    if (m.dead) continue;
    const dist = Math.hypot(player.x - m.x, player.y - m.y);
    if (m.state === 'idle' && dist < 42 && !player.dead) { m.state = 'armed'; m.fuseT = 0.85; m.beepT = 0; }
    if (m.state === 'armed') {
      m.fuseT -= dt; m.beepT -= dt;
      if (m.beepT <= 0) { SFX.mineBeep(); m.beepT = 0.1 + Math.max(0, m.fuseT) * 0.25; }
      if (m.fuseT <= 0) { mineExplode(m); continue; }
    }
    // shootable: a player bullet clears it (safe at range) for a tiny score
    for (const b of pBullets) {
      if (b.life > 0 && Math.hypot(b.x - m.x, b.y - m.y) < 8) {
        score += 20; addFloat(m.x, m.y - 8, '+20', '#ffe34a'); mineExplode(m); b.life = 0; break;
      }
    }
  }
  mines = mines.filter(m => !m.dead);
}
function updateFences(dt) {
  for (const f of fences) {
    const wasOn = f.on;
    f.t += dt; if (f.t >= f.period) f.t -= f.period;
    const onStart = f.period - f.onDur, warnStart = onStart - f.warnDur;
    f.on = f.t >= onStart;
    f.warn = f.t >= warnStart && f.t < onStart;
    if (f.on && !wasOn) SFX.fenceZap();
    if (f.on && !player.dead && player.invuln <= 0 && segDist(player.x, player.y - 6, f.x1, f.y1, f.x2, f.y2) < 7) hurtPlayer(4);
  }
}
function drawMine(m) {
  ctx.strokeStyle = '#5c6873'; ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(m.x + Math.cos(a) * 4, m.y + Math.sin(a) * 4); ctx.lineTo(m.x + Math.cos(a) * 7, m.y + Math.sin(a) * 7); ctx.stroke(); }
  ctx.fillStyle = '#343e46'; ctx.beginPath(); ctx.arc(m.x, m.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c2329'; ctx.beginPath(); ctx.arc(m.x, m.y, 3, 0, Math.PI * 2); ctx.fill();
  const fast = m.state === 'armed';
  const on = Math.floor(gameT * (fast ? 12 : 3)) % 2 === 0;
  ctx.fillStyle = on ? (fast ? '#ff3434' : '#ffd23e') : '#5a1010';
  ctx.fillRect(Math.round(m.x) - 1, Math.round(m.y) - 1, 2, 2);
}
function drawFence(f) {
  for (const p of [[f.x1, f.y1], [f.x2, f.y2]]) {
    ctx.fillStyle = '#5c6873'; ctx.fillRect(Math.round(p[0]) - 2, Math.round(p[1]) - 3, 4, 6);
    ctx.fillStyle = '#343e46'; ctx.fillRect(Math.round(p[0]) - 2, Math.round(p[1]) - 3, 4, 2);
    ctx.fillStyle = f.on ? '#ff4a2a' : (f.warn ? '#ffd23e' : '#3a4147');
    ctx.fillRect(Math.round(p[0]) - 1, Math.round(p[1]) - 1, 2, 2);
  }
  if (f.on) {
    ctx.strokeStyle = '#ff4a2a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
    ctx.strokeStyle = '#ffd2c0'; ctx.lineWidth = 1; ctx.stroke();
  } else if (f.warn) {
    ctx.globalAlpha = 0.4 + Math.sin(gameT * 30) * 0.3; ctx.strokeStyle = '#ff4a2a'; ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  } else {
    ctx.globalAlpha = 0.16; ctx.strokeStyle = '#ff4a2a'; ctx.lineWidth = 1;
    ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
}

// ----- Destructible cover -----
function addCoverCluster(tx, dy, n, kind, hides) {
  const cyT = pathY[tx] + dy;
  for (let i = 0; i < n; i++) {
    const x = tx * TILE + 12 + (i - (n - 1) / 2) * 21;
    const y = cyT * TILE + 12 + (Math.random() * 12 - 6);
    if (!isSolid(x, y)) cover.push({ x, y, hp: 10, hpMax: 10, hitFlash: 0, kind, hides: (i === 0 ? hides : null) || null, dead: false });
  }
}
// a bullet at (bx,by): if it hits intact cover, damage it and report a block
function coverBlock(bx, by, dmg) {
  if (!cover.length || !zone || zone.id !== 'field') return false;
  for (const c of cover) {
    if (!c.dead && Math.abs(bx - c.x) < 10 && Math.abs(by - c.y) < 8) { coverHit(c, dmg); return true; }
  }
  return false;
}
function coverHit(c, dmg) {
  c.hp -= dmg; c.hitFlash = 0.07;
  SFX.coverThud();
  spark(c.x, c.y, c.kind === 'crate' ? '#9a6a3a' : '#a08858', 2, 40);
  if (c.hp <= 0) coverBreak(c);
}
function coverBreak(c) {
  c.dead = true;
  SFX.coverBreak(); score += 25;
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 70;
    particles.push({ x: c.x, y: c.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: 0.4 + Math.random() * 0.3, max: 0.7, color: ['#a08858', '#6e5a36', '#5c6873'][Math.floor(Math.random() * 3)], size: 1 + Math.floor(Math.random() * 2), fric: 0.9 });
  }
  if (c.hides === 'pickup') pickups.push({ x: c.x, y: c.y, kind: Math.random() < 0.5 ? 'health' : 'energy', t: 0, life: 20 });
  else if (c.hides === 'mine') mines.push({ x: c.x, y: c.y, state: 'idle', fuseT: 0, beepT: 0, dead: false });
}
function drawCover(c) {
  const set = c.kind === 'crate' ? Sprites.coverCrate : Sprites.coverSandbag;
  const spr = c.hitFlash > 0 ? set.white : set.frame;
  ctx.drawImage(spr, Math.round(c.x - spr.width / 2), Math.round(c.y - spr.height / 2));
  // battle damage at low HP
  if (c.hp < c.hpMax * 0.5) {
    ctx.fillStyle = '#1c140a';
    ctx.fillRect(Math.round(c.x - 4), Math.round(c.y - 2), 2, 4);
    ctx.fillRect(Math.round(c.x + 2), Math.round(c.y - 4), 2, 3);
  }
}

// ----- Burning fields (spreading grass fire) -----
// grass/tall-grass/scrub catch from explosions and spread across the field; dirt,
// rock, water and bridge act as firebreaks. Two-sided damage — light a camp's grass.
const FIRE_FLAM = { [T_TALL]: 1.0, [T_THISTLE]: 0.7, [T_HEATHER]: 0.7, [T_GRASS]: 0.35 };
const MAX_FIRES = 130; // bounded for perf
function igniteTile(tx, ty) {
  if (tx < 2 || ty < 2 || tx >= MAPW - 2 || ty >= MAPH - 2) return false;
  const idx = ty * MAPW + tx;
  if (fires.has(idx) || scorched.has(idx) || fires.size >= MAX_FIRES) return false;
  const flam = FIRE_FLAM[map[ty][tx]] || 0;
  if (flam <= 0) return false;
  const tall = map[ty][tx] === T_TALL;
  fires.set(idx, {
    tx, ty, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2,
    t: 0, dur: (tall ? 3.2 : 2.0) + Math.random() * 0.9,
    spreadT: 0.45 + Math.random() * 0.45, seed: Math.random() * 6.28, tall,
  });
  return true;
}
// any field explosion can set nearby flammable tiles alight (the universal ignition source)
function igniteBlast(x, y, big) {
  if (!zone || zone.id !== 'field') return;
  const wet = (weather && weather.intensity > 0.32) ? (1 - weather.intensity * 0.8) : 1; // rain smothers ignition
  const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE), rad = big ? 2 : 1;
  let any = false;
  for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > rad) continue;
      const cx = tx + dx, cy = ty + dy;
      const flam = (cx >= 0 && cy >= 0 && cx < MAPW && cy < MAPH) ? (FIRE_FLAM[map[cy][cx]] || 0) : 0;
      if (flam <= 0) continue;
      const p = ((dx === 0 && dy === 0) ? flam * (big ? 1 : 0.7) : flam * 0.4) * wet;
      if (Math.random() < p && igniteTile(cx, cy)) any = true;
    }
  }
  if (any) SFX.fireWhoosh();
}
function updateFires(dt) {
  if (!fires.size) return;
  fireCrackleT -= dt;
  if (fireCrackleT <= 0) { SFX.fireCrackle(); fireCrackleT = 0.16 + Math.random() * 0.12; }
  const toIgnite = [], toBurn = [];
  for (const f of fires.values()) {
    f.t += dt;
    if (f.t >= f.dur) { toBurn.push(f); continue; }
    // spread to a neighbour (gently wind-biased to the east)
    f.spreadT -= dt;
    if (f.spreadT <= 0 && fires.size + toIgnite.length < MAX_FIRES) {
      f.spreadT = 0.4 + Math.random() * 0.4;
      const r = Math.random();
      let nx = f.tx, ny = f.ty;
      if (r < 0.4) nx++; else if (r < 0.55) nx--; else if (r < 0.775) ny++; else ny--;
      const flam = (nx >= 0 && ny >= 0 && nx < MAPW && ny < MAPH) ? (FIRE_FLAM[map[ny][nx]] || 0) : 0;
      const nidx = ny * MAPW + nx;
      if (flam > 0 && !fires.has(nidx) && !scorched.has(nidx) && Math.random() < flam * 0.55) toIgnite.push([nx, ny]);
    }
    // rising embers
    if (Math.random() < 0.05 && particles.length < 240) {
      particles.push({ x: f.x + Math.random() * 8 - 4, y: f.y + Math.random() * 4 - 2, vx: Math.random() * 10 - 5, vy: -24 - Math.random() * 20, life: 0.4 + Math.random() * 0.4, max: 0.8, color: Math.random() < 0.5 ? '#ffd23e' : '#ff8a2a', size: 1, fric: 0.96 });
    }
  }
  for (const [nx, ny] of toIgnite) igniteTile(nx, ny);
  for (const f of toBurn) {
    fires.delete(f.ty * MAPW + f.tx);
    scorched.add(f.ty * MAPW + f.tx); // charred ground = firebreak + permanent scorch
    if (particles.length < 240) particles.push({ x: f.x, y: f.y, vx: Math.random() * 8 - 4, vy: -10 - Math.random() * 8, life: 0.5 + Math.random() * 0.4, max: 0.9, color: '#3a4147', size: 2, smoke: true });
  }
  // ----- two-sided damage: anything standing in fire burns -----
  if (!player.dead && player.invuln <= 0 && fires.has(Math.floor(player.y / TILE) * MAPW + Math.floor(player.x / TILE))) hurtPlayer(4);
  for (const e of enemies) {
    if (e.hp <= 0 || e.fly || e.speed === 0) continue; // flyers + dug-in structures don't burn
    if (e.type === 'burrower' && e.bstate !== 'exposed') continue; // buried = underground
    if (fires.has(Math.floor(e.y / TILE) * MAPW + Math.floor(e.x / TILE))) {
      e.burnT = (e.burnT || 0) - dt;
      if (e.burnT <= 0) { e.burnT = 0.4; e.hp -= 2; e.hitFlash = 0.06; e.awake = true; if (e.hp <= 0) killEnemy(e); }
    }
  }
  // destructible cover catches fire and burns down
  for (const c of cover) {
    if (c.dead) continue;
    if (fires.has(Math.floor(c.y / TILE) * MAPW + Math.floor(c.x / TILE))) {
      c.burnT = (c.burnT || 0) - dt;
      if (c.burnT <= 0) { c.burnT = 0.5; coverHit(c, 2); }
    }
  }
}
function drawFire(f) {
  const fl = Math.sin(gameT * 13 + f.seed) * 0.5 + 0.5;
  const fade = f.t > f.dur - 0.6 ? Math.max(0.25, (f.dur - f.t) / 0.6) : 1; // dim as it dies
  const baseY = f.y + 5;
  const h = (f.tall ? 17 : 12) * (0.7 + fl * 0.5) * fade;
  const wob = Math.sin(gameT * 19 + f.seed * 2) * 2;
  ctx.globalAlpha = (0.16 + fl * 0.1) * fade; // ground glow
  ctx.fillStyle = '#ff8a2a';
  ctx.beginPath(); ctx.ellipse(f.x, baseY - 1, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  const flame = (col, w, hh) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(f.x - w, baseY);
    ctx.quadraticCurveTo(f.x - w * 0.4 + wob, baseY - hh * 0.55, f.x + wob, baseY - hh);
    ctx.quadraticCurveTo(f.x + w * 0.4 + wob, baseY - hh * 0.55, f.x + w, baseY);
    ctx.closePath(); ctx.fill();
  };
  flame('#ff4a2a', f.tall ? 7 : 5.5, h);
  flame('#ff8a2a', f.tall ? 5 : 4, h * 0.78);
  flame('#ffd23e', 2.6, h * 0.5);
}

// ----- Dynamic weather (rain / storm) -----
// escalates west→east: clear at the start, full storm by the boss arena.
function updateWeather(dt) {
  if (!weather) return;
  const prog = Math.max(0, Math.min(1, (player.x / TILE - 30) / (ARENA_X - 30)));
  weather.intensity += (prog - weather.intensity) * Math.min(1, dt * 0.4); // slow drift toward target
  const I = weather.intensity, raining = I > 0.32, storming = I > 0.66;
  if (raining) {
    for (const d of weather.rain) { // screen-space drops, diagonal fall + wrap
      d.y += d.spd * dt; d.x += d.spd * 0.32 * dt;
      if (d.y > VH) { d.y = -10; d.x = Math.random() * (VW + 60) - 30; }
      else if (d.x > VW + 30) d.x -= VW + 60;
    }
    weather.hissT -= dt;
    if (weather.hissT <= 0) { SFX.rainHiss(I); weather.hissT = 0.18; }
  }
  weather.flash = Math.max(0, weather.flash - dt * 5); // lightning decay
  if (storming) {
    weather.flashCD -= dt;
    if (weather.flashCD <= 0) {
      weather.flash = 1;
      weather.flashCD = 3.5 + Math.random() * 5;
      setTimeout(() => { if (state === 'play') SFX.thunder(); }, 180 + Math.random() * 320); // sound trails the flash
    }
  }
  // rain douses active grass fires (systemic tie-in with item 17)
  if (raining && fires.size) {
    weather.douseT -= dt;
    if (weather.douseT <= 0) {
      weather.douseT = 0.4;
      const doused = [];
      for (const f of fires.values()) if (Math.random() < 0.12 + I * 0.25) doused.push(f);
      for (const f of doused) {
        fires.delete(f.ty * MAPW + f.tx);
        if (particles.length < 240) particles.push({ x: f.x, y: f.y, vx: Math.random() * 8 - 4, vy: -14 - Math.random() * 8, life: 0.5 + Math.random() * 0.3, max: 0.8, color: '#c8d0d4', size: 2, smoke: true });
      }
    }
  }
}
function drawWeather() {
  if (!weather || weather.intensity <= 0.02) return;
  const I = weather.intensity;
  ctx.globalAlpha = Math.min(0.34, I * 0.34); // overcast dim (capped — keep threats readable)
  ctx.fillStyle = '#10141c';
  ctx.fillRect(0, 0, VW, VH);
  ctx.globalAlpha = 1;
  if (I > 0.32) { // rain: one batched stroke for the whole sheet
    const count = Math.floor(weather.rain.length * Math.min(1, (I - 0.32) / 0.5));
    ctx.strokeStyle = '#9fb2c8';
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const d = weather.rain[i];
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * 0.32, d.y - d.len);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (weather.flash > 0) { // lightning flash
    ctx.globalAlpha = weather.flash * 0.5;
    ctx.fillStyle = '#dbe6ff';
    ctx.fillRect(0, 0, VW, VH);
    ctx.globalAlpha = 1;
  }
}

// ----- NPC Survivor Outpost (safe pocket: a friendly soldier, dialogue, a boon, optional ally turret) -----
const OP_SPEED = 30; // typewriter chars/sec
function addOutpost(tx, dy, boon, lines, turret) {
  const cyT = pathY[tx] + dy;
  for (let y = cyT - 2; y <= cyT + 2; y++) // carve a rock-free safe clearing
    for (let x = tx - 2; x <= tx + 2; x++)
      if (x > 1 && x < MAPW - 2 && y > 1 && y < MAPH - 2 && map[y][x] === T_ROCK) map[y][x] = T_GRASS;
  const x = tx * TILE + TILE / 2, y = cyT * TILE + TILE / 2;
  const o = {
    x, y, npcX: x - 12, npcY: y + 4, lines, boon, met: false, talkT: 0, done: false,
    idleT: Math.random() * 2, turret: !!turret, turX: x + 15, turY: y - 5, aim: dy < 0 ? Math.PI / 2 : -Math.PI / 2, fireT: 0,
  };
  outposts.push(o);
  return o;
}
function nearOutpost(px, py) {
  for (const o of outposts) if (Math.hypot(px - o.x, py - o.y) < 78) return true;
  return false;
}
function outpostChars(o) { return o.lines.reduce((s, l) => s + l.length, 0); }
function grantBoon(o) {
  if (o.boon === 'heal') {
    player.hp = player.hpMax;
    for (const w of player.weapons) if (w.ammo !== Infinity) w.ammo = w.ammoMax;
    banner('SUPPLIES RECEIVED -- FULL RESTORE', '#52ff7a', 2.4);
  } else if (o.boon === 'reveal') {
    secretsRevealed = true;
    player.hp = Math.min(player.hpMax, player.hp + 10);
    banner('INTEL RECEIVED -- SECRETS MARKED', '#54e0ff', 2.4);
  }
  addFloat(o.npcX, o.npcY - 22, 'BOON!', '#ffe34a');
  SFX.checkpoint();
}
function updateOutposts(dt) {
  for (const o of outposts) {
    o.idleT += dt;
    if (!o.met && !player.dead && Math.hypot(player.x - o.npcX, player.y - o.npcY) < 64) {
      o.met = true; o.talkT = 0; SFX.menuSelect();
    }
    if (o.met) {
      const prev = Math.floor(o.talkT * OP_SPEED);
      o.talkT += dt;
      const now = Math.floor(o.talkT * OP_SPEED), total = outpostChars(o);
      if (now > prev && now <= total && now % 2 === 0) SFX.type();
      if (!o.done && now >= total) { grantBoon(o); o.done = true; }
    }
    // friendly auto-turret — covers the approach with modest plinking fire (an allied
    // moment). Gated on player proximity so it can't remotely whittle down a distant
    // boss (e.g. the Bridge Warden, which sits in this same safe pocket) from across
    // the map while the player is still back at the start of the level.
    if (o.turret && !player.dead && Math.hypot(player.x - o.turX, player.y - o.turY) < 300) {
      o.fireT -= dt;
      let best = null, bd = 250 * 250;
      for (const e of enemies) {
        if (e.hp <= 0 || e.type === 'depot') continue;
        const dx = e.x - o.turX, dy = e.y - o.turY, d2 = dx * dx + dy * dy;
        if (d2 < bd) { bd = d2; best = e; }
      }
      if (best) {
        o.aim = Math.atan2((best.y - (best.fly ? 12 : 0)) - o.turY, best.x - o.turX); // aim at the collision point (flyers sit 12px high)
        if (o.fireT <= 0) {
          pBullets.push({ kind: 'pellet', x: o.turX, y: o.turY, vx: Math.cos(o.aim) * 430, vy: Math.sin(o.aim) * 430, dmg: 2, r: 3, life: 0.9 });
          SFX.shoot(); o.fireT = 0.5;
        }
      }
    }
  }
}
function drawOutpost(o) {
  const b = Sprites.outpost.bunker;
  ctx.drawImage(b, Math.round(o.x - b.width / 2), Math.round(o.y - b.height + 6));
  if (o.turret) { // sandbag emplacement + a barrel tracking its target
    ctx.drawImage(Sprites.coverSandbag.frame, Math.round(o.turX - 9), Math.round(o.turY - 2));
    ctx.save();
    ctx.translate(o.turX, o.turY - 3);
    ctx.rotate(o.aim);
    ctx.fillStyle = '#4a5159'; ctx.fillRect(0, -2, 11, 4);
    ctx.fillStyle = '#7a828c'; ctx.fillRect(0, -1, 9, 2);
    ctx.restore();
  }
  const sv = Sprites.outpost.survivor[Math.floor(o.idleT * 2) % 2];
  const bob = Math.sin(o.idleT * 3) * 0.5;
  ctx.drawImage(sv, Math.round(o.npcX - sv.width / 2), Math.round(o.npcY - sv.height + 4 + bob));
}
function drawOutpostBoxes() { // typewriter speech bubbles, on top of the world
  for (const o of outposts) {
    if (!o.met || o.talkT > outpostChars(o) / OP_SPEED + 3.2) continue;
    const lines = o.lines;
    const bw = Math.max(...lines.map(l => l.length)) * 4 + 10, bh = lines.length * 7 + 7;
    const bx = Math.round(o.npcX - bw / 2), by = Math.round(o.npcY - 30 - bh);
    ctx.fillStyle = 'rgba(8,12,18,0.86)'; ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#76914c'; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
    ctx.fillStyle = 'rgba(8,12,18,0.86)';
    ctx.beginPath(); ctx.moveTo(o.npcX - 3, by + bh); ctx.lineTo(o.npcX + 3, by + bh); ctx.lineTo(o.npcX, by + bh + 4); ctx.fill();
    let budget = Math.floor(o.talkT * OP_SPEED), used = 0;
    for (let i = 0; i < lines.length; i++) {
      const show = Math.max(0, Math.min(lines[i].length, budget - used));
      drawText(lines[i].slice(0, show), bx + 5, by + 5 + i * 7, '#cdebb0', 1);
      used += lines[i].length;
    }
  }
}

// a weathered fork signpost: one board points up the high road, one along the low road
function drawSignpost() {
  const sx = FORK_X * TILE + 8, sy = pathY[FORK_X] * TILE - 1;
  ctx.fillStyle = '#5c4a2c'; ctx.fillRect(sx, sy - 18, 2, 19);           // post
  // upper board → high road (up): board + arrowhead
  ctx.fillStyle = '#caa15a'; ctx.fillRect(sx - 9, sy - 18, 15, 5);
  ctx.fillStyle = '#3a2a14';
  ctx.beginPath(); ctx.moveTo(sx - 9, sy - 16); ctx.lineTo(sx - 13, sy - 16); ctx.lineTo(sx - 9, sy - 19); ctx.fill();
  // lower board → low road (right)
  ctx.fillStyle = '#b8915a'; ctx.fillRect(sx - 4, sy - 10, 15, 5);
  ctx.fillStyle = '#3a2a14';
  ctx.beginPath(); ctx.moveTo(sx + 11, sy - 10); ctx.lineTo(sx + 15, sy - 7.5); ctx.lineTo(sx + 11, sy - 5); ctx.fill();
}

// ----- The Convoy (moving column set-piece) -----
function spawnConvoy() {
  const startX = 94 * TILE;
  const h = addEnemy('hauler', startX, pathY[94] * TILE, { wakeR: 9999 });
  h.awake = true; h.bodyA = 0;
  const slots = [
    { dx: 62, dy: 0, t: 0, tank: null },   // point escort
    { dx: -6, dy: -46, t: 0, tank: null },  // flank (north)
    { dx: -6, dy: 46, t: 0, tank: null },   // flank (south)
  ];
  convoy = { active: true, hauler: h, slots, speed: 32, escapeX: 124 * TILE, engineT: 0 };
  for (const s of slots) spawnEscort(s);
  banner('CONVOY SPOTTED — STOP THE HAULER', '#ffd23e', 2.8);
  SFX.bossAlarm();
}
function spawnEscort(slot) {
  const h = convoy.hauler;
  const t = addEnemy('tank', h.x + slot.dx, h.y + slot.dy, { wakeR: 9999 });
  t.awake = true; t.convoyEscort = true; t.bodyA = 0;
  slot.tank = t; slot.t = 0;
}
function updateConvoy(dt) {
  if (!convoy || !convoy.active) return;
  const h = convoy.hauler;
  if (!h || h.hp <= 0) return; // success handled in killEnemy
  h.x += convoy.speed * dt;
  h.y = pathY[Math.max(0, Math.min(MAPW - 1, Math.floor(h.x / TILE)))] * TILE;
  h.bodyA = 0;
  convoy.engineT -= dt;
  if (convoy.engineT <= 0) { SFX.engineRumble(); convoy.engineT = 0.45; }
  if (h.x > convoy.escapeX) { convoyEscaped(); return; }
  for (const s of convoy.slots) {
    if (s.tank && s.tank.hp > 0) {
      const etx = Math.max(0, Math.min(MAPW - 1, Math.floor((h.x + s.dx) / TILE)));
      s.tank.x = h.x + s.dx;
      s.tank.y = pathY[etx] * TILE + s.dy;
      s.tank.bodyA = 0;
    } else { // respawn pressure
      s.tank = null; s.t += dt;
      if (s.t > 3.5) spawnEscort(s);
    }
  }
}
function convoyEscaped() {
  banner('CONVOY ESCAPED', '#9aa6b2', 2.2);
  if (convoy.hauler) convoy.hauler.hp = -1;          // drive off (no reward, no killEnemy)
  for (const s of convoy.slots) if (s.tank) s.tank.hp = -1;
  convoy = null;
}

// ----- The Airstrike Gunship (flying mini-boss) -----
function spawnGunship() {
  gunship = addEnemy('gunship', player.x + 50, player.y - 80, { wakeR: 9999 });
  gunship.awake = true;
  gunship.tx = gunship.x; gunship.ty = gunship.y;
  banner('WARNING — AIRSTRIKE GUNSHIP', '#ff4a2a', 2.6);
  SFX.bossAlarm();
}

// a force-field gate at column tx, powered by pylons at [tile, dy-from-path] offsets
function addGate(tx, pylonOffsets) {
  const fx = tx * TILE + TILE / 2;
  // walkable vertical band (for drawing the curtain), from the tiles only
  let yTop = MAPH, yBot = 0;
  for (let ty = 1; ty < MAPH - 1; ty++) {
    const t = map[ty][tx];
    if (t !== T_ROCK && t !== T_WATER) { yTop = Math.min(yTop, ty); yBot = Math.max(yBot, ty + 1); }
  }
  const g = { x: fx, fieldX: fx, yTop: yTop * TILE, yBot: yBot * TILE, pylons: [], open: false, power: 1, collapseT: 0 };
  // the field: a full-height thin box that blocks movement (isSolid) AND bullets (wall)
  structures.push({ gate: g, x0: fx - 4, y0: 0, x1: fx + 4, y1: MAPH * TILE, wall: true });
  for (const [ptx, pdy] of pylonOffsets) {
    const pty = Math.max(2, Math.min(MAPH - 3, pathY[ptx] + pdy));
    map[pty][ptx] = T_GRASS; // clear a footing
    const p = addEnemy('pylon', ptx * TILE + 12, pty * TILE + 12, { gate: g });
    g.pylons.push(p);
  }
  gates.push(g);
  return g;
}

function spawnLevel() {
  fires.clear(); scorched.clear(); // fresh field, no leftover fire/char
  const rnd = mulberry32(0xBEEF);
  const camps = [
    [20, ['grunt', 'grunt', 'grunt']],
    [28, ['drone', 'grunt']],
    [32, ['grunt', 'grunt', 'drone']],
    [40, ['tank']],
    [46, ['grunt', 'grunt', 'grunt', 'grunt']],
    [52, ['drone', 'drone', 'buzzer', 'buzzer']],
    [58, ['tripod']],
    [64, ['tank', 'grunt', 'grunt', 'mortar', 'shield']],
    [72, ['drone', 'drone', 'tripod']],
    [86, ['grunt', 'grunt', 'grunt', 'drone']],
    [90, ['tank', 'tank', 'medic']],
    [96, ['tripod', 'buzzer', 'buzzer', 'drone', 'shield']],
    [102, ['tank', 'tripod']],
    [108, ['grunt', 'grunt', 'grunt', 'grunt', 'drone', 'mortar', 'shield']],
    [114, ['tripod', 'tripod']],
    [120, ['tank', 'grunt', 'grunt', 'tripod', 'mortar', 'shield', 'medic']],
    [126, ['drone', 'drone', 'buzzer', 'buzzer']],
    [130, ['tank', 'tripod', 'grunt', 'grunt']],
  ];
  const ELITE_TYPES = new Set(['grunt', 'tank', 'tripod', 'drone', 'mortar', 'shield']);
  // friendly survivor outposts — safe breather pockets (placed before camps so enemies skip their clearing)
  addOutpost(80, 6, 'heal', ['HELP! OVER HERE!', 'A WARDEN HOLDS THE', 'EAST BANK. PATCH UP', 'AND HIT IT HARD!'], true);
  addOutpost(122, -6, 'reveal', ['THE IRON GATE LIES', 'AHEAD- A FORTRESS.', 'TAKE THIS INTEL-', 'CACHES ARE MARKED.'], false);
  for (const [tx, list] of camps) {
    let elitePicked = false;
    for (const type of list) {
      let x, y, tries = 0;
      do {
        x = (tx + rnd() * 6 - 3) * TILE;
        y = (pathY[tx] + rnd() * 10 - 5) * TILE;
        tries++;
      } while ((isSolid(x, y) || nearOutpost(x, y)) && tries < 20);
      if (tries >= 20 || nearOutpost(x, y)) continue; // keep the outpost clearing safe
      // one veteran per camp east of the river ramps difficulty without new art
      let mods;
      if (!elitePicked && tx >= 80 && ELITE_TYPES.has(type)) { mods = { elite: true }; elitePicked = true; }
      addEnemy(type, x, y, mods);
    }
  }
  // riot-hound packs that burst from the tall grass
  addPack(46, 4);
  addPack(108, 4);
  // burrowers lurking in the dirt path itself
  for (const tx of [58, 100]) addEnemy('burrower', tx * TILE, pathY[tx] * TILE, { wakeR: 300 });
  // hazards: a laser-fence chokepoint + minefields salted into the grass
  addFence(54, 0); addFence(60, 0.5);
  addMinefield(46, pathY[46] - 4, 6);
  addMinefield(112, pathY[112] + 5, 5);
  // destructible cover clusters near camps (positional firefights; some hide loot/mines)
  addCoverCluster(40, 0, 3, 'sandbag', null);
  addCoverCluster(64, -3, 3, 'crate', 'pickup');
  addCoverCluster(96, 3, 4, 'sandbag', null);
  addCoverCluster(108, 0, 3, 'crate', 'mine');
  addCoverCluster(120, -3, 3, 'sandbag', 'pickup');
  // robot foundries (capped spawner buildings) looming just north of the path
  addFoundry(50, -1);
  addFoundry(92, -1);
  addFoundry(118, -1);
  // comm tower overlooking the foundry-92 cluster — coordinates that whole camp
  addCommTower(94, -1);
  // the Iron Gate fortress guarding the approach to the boss arena
  addIronGate(128);
  // the Siege Crawler holding the second water crossing before the arena
  addCrossing(STREAM_X2);
  // supply depots — fixed off-path loot caches (the armory is the far prize)
  addDepot(34, 6);
  addDepot(64, 6);
  addDepot(110, 6, true);
  // force-field gate before the river — 3 generator pylons off the path power it
  addGate(70, [[67, -6], [69, -6], [68, 6]]);
  // pylon guards (must leave the lane under fire to reach them)
  addEnemy('grunt', 67 * TILE, (pathY[67] - 4) * TILE);
  addEnemy('grunt', 69 * TILE, (pathY[69] - 4) * TILE);
  addEnemy('grunt', 68 * TILE, (pathY[68] + 4) * TILE);
  // sentry turrets dug in beside the path
  for (const [tx, side] of [[36, -3], [68, 3], [95, -3], [124, 3]]) {
    const ty = pathY[tx] + side;
    map[ty][tx] = T_GRASS;
    addEnemy('turret', tx * TILE + 12, ty * TILE + 16);
  }
  // the Bridge Warden guards the east bank
  warden = addEnemy('warden', 84 * TILE, pathY[84] * TILE);
  // weapon pods (PULSE LASER is the warden's to give)
  const podDefs = [[30, 'spread'], [100, 'homing'], [120, 'wave']];
  for (const [tx, id] of podDefs) {
    const x = tx * TILE + TILE / 2, y = (pathY[tx] - 3) * TILE;
    const ty = Math.floor(y / TILE);
    map[ty][tx] = T_GRASS; map[ty][tx - 1] = T_GRASS; map[ty][tx + 1] = T_GRASS;
    pods.push({ x, y, id, t: Math.random() * 6 });
  }
  // checkpoints (ry = respawn row, so branch-specific flags respawn on their own road)
  for (const tx of [40, 80, 120]) {
    const ty = pathY[tx] - 2;
    map[ty][tx] = T_GRASS;
    flags.push({ x: tx * TILE + 8, y: ty * TILE + 20, on: false, tx, ry: pathY[tx] });
  }
  // ---- High-road content: sparse foes + a mine/laser gauntlet leading to a hidden 1UP ----
  addEnemy('grunt', 46 * TILE, highY[46] * TILE);
  addEnemy('grunt', 58 * TILE, highY[58] * TILE);
  addEnemy('turret', 59 * TILE + 12, highY[59] * TILE + 16);
  addMinefield(50, highY[50], 4);
  addFence(52, 0, highY[52]); addFence(56, 0.5, highY[56]);
  pickups.push({ x: 54 * TILE + 12, y: highY[54] * TILE + 12, kind: 'life', t: 0, life: Infinity }); // the high-road prize
  flags.push({ x: 54 * TILE + 8, y: highY[54] * TILE + 4, on: false, tx: 54, ry: highY[54] }); // high-road checkpoint
  // secret stashes
  const s1y = pathY[44] - 6;
  map[s1y][44] = T_GRASS;
  pickups.push({ x: 44 * TILE + 12, y: s1y * TILE + 12, kind: 'life', t: 0, life: Infinity });
  const s2y = pathY[104] + 6;
  map[s2y][104] = T_GRASS;
  pickups.push({ x: 104 * TILE + 12, y: s2y * TILE + 12, kind: 'etank', t: 0, life: Infinity });
  // ambient birds
  for (let i = 0; i < 12; i++) {
    let bx, byy, tries = 0;
    do { bx = (10 + rnd() * (MAPW - 30)) * TILE; byy = (4 + rnd() * (MAPH - 8)) * TILE; tries++; }
    while ((isSolid(bx, byy) || Math.abs(byy / TILE - pathY[Math.floor(bx / TILE)]) < 3) && tries < 20);
    if (tries < 20) birds.push({ x: bx, y: byy, state: 'idle', t: rnd() * 2, vx: 0, vy: 0 });
  }
}

// ============================================================
// SUB-DUNGEONS
// ============================================================
const UPGRADES = {
  beam:     { name: 'CHARGE BEAM',     weapon: 'buster', color: '#ffe34a' },
  spread2:  { name: 'TWIN SPREAD',     weapon: 'spread', color: '#ff8a2a' },
  wave2:    { name: 'QUAD WAVE',       weapon: 'wave',   color: '#52ff7a' },
  laser3:   { name: 'TRIPLE LASER',    weapon: 'laser',  color: '#4ae0ff' },
  missile2: { name: 'MISSILE BARRAGE', weapon: 'homing', color: '#ff5ad2' },
};
const UPG_BY_WEAPON = { buster: 'beam', spread: 'spread2', laser: 'laser3', homing: 'missile2', wave: 'wave2' };
const upgradePods = {};
for (const id in UPGRADES) upgradePods[id] = Sprites.makePod(UPGRADES[id].color, '#ffffff');

const DUNGEON_DEFS = [
  { id: 'd1', title: 'THE VOLT WORKS',  theme: 'electric', music: 'd1', upgrade: 'beam',     portalTx: 26,  side: -7, color: '#54e0ff', tint: 'rgba(60,120,200,0.07)' },
  { id: 'd2', title: 'MAGMA FOUNDRY',   theme: 'fire',     music: 'd2', upgrade: 'spread2',  portalTx: 44,  side: 7,  color: '#ff8a2a', tint: 'rgba(255,70,0,0.07)' },
  { id: 'd3', title: 'TIDAL GROTTO',    theme: 'water',    music: 'd3', upgrade: 'wave2',    portalTx: 66,  side: -7, color: '#54a0ff', tint: 'rgba(0,90,180,0.10)' },
  { id: 'd4', title: 'GLACIAL DEPTHS',  theme: 'ice',      music: 'd4', upgrade: 'laser3',   portalTx: 98,  side: 7,  color: '#b7f3ff', tint: 'rgba(160,220,255,0.08)' },
  { id: 'd5', title: 'THE IRON BARROW', theme: 'earth',    music: 'd5', upgrade: 'missile2', portalTx: 116, side: -7, color: '#c4a05a', tint: 'rgba(130,90,30,0.08)' },
];
const DUNGEON_FOES = {
  electric: [
    ['grunt', 'voltGrunt', { bullet: '#54e0ff', speed: 58 }],
    ['drone', 'sparkOrb', { bullet: '#ffe34a' }],
    ['tesla', 'tesla', {}],
  ],
  fire: [
    ['grunt', 'emberGrunt', { bullet: '#ff8a2a' }],
    ['drone', 'magmaOrb', { bullet: '#ff4a2a' }],
    ['tripod', 'flameStalker', { beamColor: '#ff8a2a' }],
  ],
  water: [
    ['grunt', 'tideGrunt', { bullet: '#54e0ff' }],
    ['drone', 'bubbleOrb', { bullet: '#b7f3ff', bulletSpd: 130, bulletR: 4 }],
    ['tripod', 'hydroStalker', { beamColor: '#54e0ff' }],
  ],
  ice: [
    ['grunt', 'frostGrunt', { bullet: '#b7f3ff' }],
    ['drone', 'cryoOrb', { bullet: '#ffffff' }],
    ['tripod', 'cryoStalker', { beamColor: '#b7f3ff' }],
  ],
  earth: [
    ['grunt', 'stoneGrunt', { bullet: '#c4a05a', hp: 6 }],
    ['drone', 'gravelOrb', { bullet: '#c4a05a' }],
    ['tripod', 'quakeStalker', { beamColor: '#c4a05a', hp: 12 }],
  ],
};

// horseshoe of rocks + black hole on the field; returns the hole position
function placePortalSite(def) {
  const tx = def.portalTx;
  const cy = Math.max(5, Math.min(MAPH - 6, pathY[tx] + def.side));
  const open = def.side < 0 ? 1 : -1; // opening faces the path
  for (let yy = cy - 2; yy <= cy + 2; yy++) {
    for (let xx = tx - 2; xx <= tx + 2; xx++) map[yy][xx] = T_GRASS;
  }
  for (let yy = cy - 2; yy <= cy + 2; yy++) {
    for (let xx = tx - 2; xx <= tx + 2; xx++) {
      const edge = yy === cy - 2 || yy === cy + 2 || xx === tx - 2 || xx === tx + 2;
      if (!edge) continue;
      if (yy === cy + open * 2 && Math.abs(xx - tx) <= 1) continue;
      map[yy][xx] = T_ROCK;
    }
  }
  // clear an approach lane through the opening
  for (let i = 2; i <= 4; i++) {
    const yy = cy + open * i;
    if (yy > 1 && yy < MAPH - 2) {
      for (let xx = tx - 1; xx <= tx + 1; xx++) {
        if (map[yy][xx] === T_ROCK && !(i === 2 && Math.abs(xx - tx) > 1)) map[yy][xx] = T_GRASS;
      }
    }
  }
  return { x: tx * TILE + 12, y: cy * TILE + 12 };
}

const DW = 60, DH = 26;
function genDungeon(def, fieldReturn, idx) {
  const rnd = mulberry32(0xD000 + idx * 7919);
  const m = [];
  for (let y = 0; y < DH; y++) {
    const row = [];
    for (let x = 0; x < DW; x++) row.push(T_DWALL);
    m.push(row);
  }
  // winding corridor west -> east
  const dpy = [];
  let py = Math.floor(DH / 2);
  for (let x = 2; x < DW - 2; x++) {
    if (x > 4 && x < DW - 7 && rnd() < 0.4) {
      py += rnd() < 0.5 ? -1 : 1;
      py = Math.max(5, Math.min(DH - 6, py));
    }
    dpy[x] = py;
    for (let dy = -2; dy <= 2; dy++) {
      const yy = py + dy;
      if (yy > 1 && yy < DH - 2) m[yy][x] = T_DFLOOR;
    }
  }
  // room bulges
  for (let i = 0; i < 8; i++) {
    const cx = 7 + Math.floor(rnd() * (DW - 15));
    const cyy = dpy[cx];
    const r = 3 + Math.floor(rnd() * 2);
    for (let yy = cyy - r; yy <= cyy + r; yy++) {
      for (let xx = cx - r; xx <= cx + r; xx++) {
        if (xx > 1 && xx < DW - 2 && yy > 1 && yy < DH - 2 &&
            (xx - cx) * (xx - cx) + (yy - cyy) * (yy - cyy) <= r * r) m[yy][xx] = T_DFLOOR;
      }
    }
  }
  // hazard pools off the corridor line
  for (let i = 0; i < 10; i++) {
    const cx = 8 + Math.floor(rnd() * (DW - 16));
    const cyy = 3 + Math.floor(rnd() * (DH - 6));
    if (Math.abs(cyy - dpy[cx]) < 3) continue;
    for (let yy = cyy - 1; yy <= cyy + 1; yy++) {
      for (let xx = cx - 1; xx <= cx + 1; xx++) {
        if (xx > 1 && xx < DW - 2 && yy > 1 && yy < DH - 2 && m[yy][xx] === T_DFLOOR && rnd() < 0.8) m[yy][xx] = T_DLIQ;
      }
    }
  }
  // decor
  for (let y = 0; y < DH; y++) {
    for (let x = 0; x < DW; x++) {
      if (m[y][x] === T_DFLOOR && rnd() < 0.12) m[y][x] = T_DDECOR;
    }
  }
  // clear spawn + exit chambers
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const sy = dpy[5] + dy, sx = 5 + dx;
      if (sy > 1 && sy < DH - 2 && sx > 1) m[sy][sx] = T_DFLOOR;
      const ey = dpy[DW - 6] + dy, ex = DW - 6 + dx;
      if (ey > 1 && ey < DH - 2 && ex < DW - 2) m[ey][ex] = T_DFLOOR;
    }
  }
  const spawn = { x: 5 * TILE + 12, y: dpy[5] * TILE + 12 };
  const zportals = [
    { x: 3 * TILE + 12, y: dpy[5] * TILE + 12, dest: { zone: 'field', x: fieldReturn.x, y: fieldReturn.y }, color: def.color },
    { x: (DW - 4) * TILE + 12, y: dpy[DW - 6] * TILE + 12, dest: { zone: 'field', x: fieldReturn.x, y: fieldReturn.y }, color: def.color },
  ];
  m[Math.floor(zportals[1].y / TILE)][DW - 4] = T_DFLOOR;
  m[Math.floor(zportals[1].y / TILE)][DW - 5] = T_DFLOOR;
  // populate
  const savedEnemies = enemies;
  enemies = [];
  const roster = DUNGEON_FOES[def.theme];
  for (let tx = 10; tx < DW - 9; tx += 5) {
    const n = 1 + (rnd() < 0.55 ? 1 : 0);
    for (let j = 0; j < n; j++) {
      const [bt, skin, fmods] = roster[Math.floor(rnd() * roster.length)];
      let ex, ey, tries = 0;
      do {
        ex = tx + Math.floor(rnd() * 4) - 2;
        ey = dpy[tx] + Math.floor(rnd() * 5) - 2;
        tries++;
      } while ((ey < 2 || ey > DH - 3 || (m[ey][ex] !== T_DFLOOR && m[ey][ex] !== T_DDECOR)) && tries < 12);
      if (tries < 12) addEnemy(bt, ex * TILE + 12, ey * TILE + 12, { skin, wakeR: 250, ...fmods });
    }
  }
  // upgrade guards
  for (let j = 0; j < 3; j++) {
    const [bt, skin, fmods] = roster[j % roster.length];
    addEnemy(bt, (DW - 9 + (j % 2)) * TILE, (dpy[DW - 8] + j - 1) * TILE + 12, { skin, wakeR: 250, ...fmods });
  }
  const zenemies = enemies;
  enemies = savedEnemies;
  const zpickups = [{ x: (DW - 7) * TILE + 12, y: dpy[DW - 7] * TILE + 12, kind: 'upgrade', up: def.upgrade, t: 0, life: Infinity }];
  return {
    id: def.id, title: def.title, map: m, w: DW, h: DH,
    enemies: zenemies, pickups: zpickups, pods: [], decals: [], birds: [], clouds: [],
    portals: zportals, music: def.music, tileset: SpriteKit.dungeonTiles(def.theme),
    miniCols: MINI_THEME[def.theme], tint: def.tint, spawn,
  };
}

function switchZone(id) {
  zone = zones[id];
  map = zone.map; mapW = zone.w; mapH = zone.h;
  enemies = zone.enemies; pickups = zone.pickups; pods = zone.pods;
  decals = zone.decals; birds = zone.birds; clouds = zone.clouds; portals = zone.portals;
  pBullets = []; eBullets = []; beams = []; ghosts = []; particles = [];
  mapDirty = true;
  AudioSys.playSong(zone.music);
}

function teleport(p) {
  SFX.portal();
  spark(player.x, player.y - 6, p.color, 14, 90);
  switchZone(p.dest.zone);
  player.x = p.dest.x; player.y = p.dest.y;
  player.portalCD = 1.3;
  player.invuln = Math.max(player.invuln, 1);
  player.chargeT = 0;
  camX = Math.max(0, Math.min(mapW * TILE - VW, player.x - VW / 2));
  camY = Math.max(0, Math.min(mapH * TILE - VH, player.y - VH / 2));
  spark(player.x, player.y - 6, p.color, 14, 90);
  banner(zone.title || 'HIGHLANDER FIELDS', zone.id === 'field' ? '#cdebb0' : p.color, 2.0);
}

// ============================================================
// EFFECTS
// ============================================================
function spark(x, y, color, n, spd) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = (0.3 + Math.random()) * (spd || 70);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.25 + Math.random() * 0.2, max: 0.4, color, size: 1 + (Math.random() < 0.3 ? 1 : 0) });
  }
}
function explosion(x, y, big) {
  const n = big ? 26 : 14;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = (0.2 + Math.random()) * (big ? 160 : 100);
    const colors = ['#ffd23e', '#ff8a2a', '#ff4a2a', '#ffffff', '#5c6873'];
    particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.35 + Math.random() * 0.4, max: 0.7,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 1 + Math.floor(Math.random() * (big ? 3 : 2)), fric: 0.9,
    });
  }
  for (let i = 0; i < (big ? 8 : 4); i++) {
    particles.push({
      x: x + Math.random() * 20 - 10, y: y + Math.random() * 20 - 10,
      vx: Math.random() * 16 - 8, vy: -22 - Math.random() * 16,
      life: 0.5 + Math.random() * 0.5, max: 1.0, color: '#3a4147',
      size: 2 + Math.floor(Math.random() * 2), smoke: true,
    });
  }
  particles.push({ x, y, vx: 0, vy: 0, life: 0.14, max: 0.14, color: '#ffffff', size: big ? 14 : 8, flash: true });
  decals.push({ x, y, r: big ? 11 : 7, t: 9, max: 9 });
  if (decals.length > 50) decals.shift();
  addShake(big ? 6 : 2.5);
  igniteBlast(x, y, big); // explosions can set flammable grass alight (field-only)
  // startle nearby birds
  for (const b of birds) {
    if (b.state === 'idle' && Math.hypot(b.x - x, b.y - y) < 160) scareBird(b);
  }
}
function addShake(n) { if (settings.shake) shake = Math.min(8, shake + n); }
function addFloat(x, y, text, color) {
  floats.push({ x, y, text, color, life: 0.9 });
}
function scareBird(b) {
  b.state = 'fly';
  b.vx = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 30);
  b.vy = -30 - Math.random() * 20;
  b.t = 0;
}

// ============================================================
// SHOOTING
// ============================================================
function muzzleOf() {
  const px = player.x, py = player.y - 6;
  const a = Math.atan2(mouseY + camY - py, mouseX + camX - px);
  return { x: px + Math.cos(a) * 11, y: py + Math.sin(a) * 11, a };
}

function fireWeapon() {
  const w = player.weapons[player.cur];
  if (player.cooldown > 0) return;
  if (w.ammo <= 0) { SFX.clink(); player.cooldown = 0.25; return; }
  const m = muzzleOf();
  player.cooldown = w.rate;
  player.flashT = 0.06;
  if (w.id !== 'buster') w.ammo--;

  if (w.id === 'buster') {
    pBullets.push({ kind: 'pellet', x: m.x, y: m.y, vx: Math.cos(m.a) * 390, vy: Math.sin(m.a) * 390, dmg: 1, r: 3, life: 1.1 });
    SFX.shoot();
  } else if (w.id === 'spread') {
    const volleys = player.upgrades.spread2 ? [310, 240] : [310];
    for (const spd of volleys) {
      for (let i = -2; i <= 2; i++) {
        const a = m.a + i * 0.21;
        pBullets.push({ kind: 'spread', x: m.x, y: m.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, dmg: 1, r: 3, life: 0.55 });
      }
    }
    SFX.spread();
  } else if (w.id === 'laser') {
    const angles = player.upgrades.laser3 ? [-0.13, 0, 0.13] : [0];
    for (const off of angles) {
      const a = m.a + off;
      pBullets.push({ kind: 'laser', x: m.x, y: m.y, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: 3, r: 4, life: 0.9, pierce: true, hit: new Set() });
    }
    SFX.laser();
  } else if (w.id === 'homing') {
    const offs = player.upgrades.missile2 ? [-0.9, -0.45, 0.45, 0.9] : [-0.45, 0.45];
    for (const off of offs) {
      const a = m.a + off;
      pBullets.push({ kind: 'missile', x: m.x, y: m.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, dmg: 2, r: 4, life: 2.2, a });
    }
    SFX.missile();
  } else if (w.id === 'wave') {
    const phases = player.upgrades.wave2 ? [0, Math.PI / 2, Math.PI, Math.PI * 1.5] : [0, Math.PI];
    for (const ph of phases) {
      pBullets.push({
        kind: 'wave', x: m.x, y: m.y, dmg: 2, r: 5, life: 1.4, ignoreTiles: true,
        bx: m.x, by: m.y, dx: Math.cos(m.a), dy: Math.sin(m.a), dist: 0, phase: ph,
      });
    }
    SFX.wave();
  }
}

function chargeLevel(t) { return t >= 1.15 ? 2 : t >= 0.55 ? 1 : 0; }
function releaseCharge() {
  const lvl = chargeLevel(player.chargeT);
  player.chargeT = 0; player.prevCharge = 0;
  if (lvl === 0 || player.dead) return;
  const w = player.weapons[player.cur];
  if (w.id !== 'buster') return;
  const m = muzzleOf();
  if (player.upgrades.beam) {
    // CHARGE BEAM: the charge erupts as a piercing energy lance
    pBullets.push({
      kind: 'pbeam', x: m.x, y: m.y, a: m.a, len: 0, maxLen: lvl === 2 ? 360 : 260,
      life: 0.3, dmg: lvl === 2 ? 8 : 4, hit: new Set(), lvl,
    });
    SFX.chargeShot();
    SFX.laser();
    player.flashT = 0.12;
    addShake(lvl === 2 ? 3 : 1.5);
    return;
  }
  pBullets.push({
    kind: 'charge', x: m.x, y: m.y,
    vx: Math.cos(m.a) * 470, vy: Math.sin(m.a) * 470,
    dmg: lvl === 2 ? 6 : 3, r: lvl === 2 ? 7 : 5, life: 1.2,
    pierce: lvl === 2, hit: lvl === 2 ? new Set() : null, lvl,
  });
  SFX.chargeShot();
  player.flashT = 0.1;
  addShake(lvl === 2 ? 2 : 1);
}

function tryDash() {
  if (state !== 'play' || paused || !player || player.dead) return;
  if (player.dashCD > 0 || player.dashT > 0) return;
  let mx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
  let my = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
  if (!mx && !my) {
    mx = player.face === 'right' ? 1 : player.face === 'left' ? -1 : 0;
    my = player.face === 'down' ? 1 : player.face === 'up' ? -1 : 0;
  }
  const len = Math.hypot(mx, my) || 1;
  player.dashDX = mx / len; player.dashDY = my / len;
  player.dashT = 0.18;
  player.dashCD = 0.6;
  player.invuln = Math.max(player.invuln, 0.26);
  SFX.dash();
  for (let i = 0; i < 5; i++) {
    particles.push({ x: player.x + Math.random() * 8 - 4, y: player.y + Math.random() * 4, vx: -player.dashDX * 30, vy: -8 - Math.random() * 10, life: 0.3, max: 0.3, color: '#b9c9a5', size: 1 });
  }
}

function giveWeapon(id) {
  const def = WEAPONS.find(w => w.id === id);
  player.weapons.push({ ...def, ammo: def.ammoMax });
  player.cur = player.weapons.length - 1;
  banner(def.name + ' ACQUIRED!', def.color, 2.4);
  SFX.weaponGet();
}

// ============================================================
// ENEMY AI
// ============================================================
function enemyShoot(e, speed, dmg, color, r) {
  const a = Math.atan2(player.y - e.y, player.x - e.x);
  eBullets.push({ x: e.x, y: e.y - (e.fly ? 12 : 4), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, dmg, r: r || 2, color, life: 3 });
  SFX.enemyShoot();
  return a;
}

function fireBeam(x, y, a, opts) {
  beams.push({
    x, y, a, len: (opts && opts.len) || 280,
    delay: (opts && opts.delay) || 0,
    warn: (opts && opts.warn) || 0,
    fire: (opts && opts.fire) || 0.35,
    dmg: (opts && opts.dmg) || 6,
    color: (opts && opts.color) || '#ff4a2a',
  });
}

function updateEnemy(e, dt) {
  const dx = player.x - e.x, dy = player.y - e.y;
  const dist = Math.hypot(dx, dy);
  if (e.dormant > 0) { // comm-tower kill stuns the camp for a few seconds
    e.dormant -= dt;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    return;
  }
  if (!e.awake) {
    const base = e.wakeR || (e.type === 'warden' ? 300 : 380);
    if (dist < base * (e.alerted ? 1.5 : 1)) { // a comm tower keeps the camp jumpy
      e.awake = true;
      if (e.type === 'warden') { banner('WARNING! BRIDGE WARDEN', '#ff8a2a', 2); SFX.bossAlarm(); }
      if (e.type === 'emplacement') { banner('THE IRON GATE', '#ff4a2a', 2.2); SFX.bossAlarm(); }
      if (e.type === 'crawler') { banner('WARNING! SIEGE CRAWLER', '#ff8a2a', 2.2); SFX.bossAlarm(); }
    } else return;
  }
  e.animT += dt;
  e.hitFlash = Math.max(0, e.hitFlash - dt);
  e.shootT -= dt * (e.elite ? 1.35 : 1) * (e.alerted ? 1.2 : 1); // elite / alerted = faster fire

  if (e.type === 'grunt') {
    if (dist > 30) moveBody(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt);
    if (e.shootT <= 0 && dist < 260) {
      e.burst = 3; e.burstT = 0; e.shootT = 1.7 + Math.random();
    }
    if (e.burst > 0) {
      e.burstT -= dt;
      if (e.burstT <= 0) { enemyShoot(e, 170, 2, e.bullet || '#ffd23e'); e.burst--; e.burstT = 0.14; }
    }
  } else if (e.type === 'drone') {
    e.orbitA += dt * 0.9;
    const tx = player.x + Math.cos(e.orbitA) * 120, ty = player.y + Math.sin(e.orbitA) * 120;
    const ddx = tx - e.x, ddy = ty - e.y, dd = Math.hypot(ddx, ddy) || 1;
    moveBody(e, (ddx / dd) * e.speed * dt, (ddy / dd) * e.speed * dt, true);
    if (e.shootT <= 0 && dist < 300) { enemyShoot(e, e.bulletSpd || 215, 2, e.bullet || '#54e0ff', e.bulletR); e.shootT = 1.5 + Math.random() * 0.6; }
  } else if (e.type === 'tesla') {
    if (e.shootT <= 0 && dist < 250) {
      fireBeam(e.x, e.y - 12, Math.atan2(dy, dx), { warn: 0.5, fire: 0.22, dmg: 5, len: 240, color: '#54e0ff' });
      SFX.laser();
      spark(e.x, e.y - 14, '#54e0ff', 6, 60);
      e.shootT = 2.3 + Math.random();
    }
    if (Math.random() < dt * 3) spark(e.x, e.y - 14, '#b7f3ff', 1, 40);
  } else if (e.type === 'buzzer') {
    e.wob += dt * 7;
    e.speed = Math.min(210, e.speed + 70 * dt);
    const a = Math.atan2(dy, dx);
    const px = -Math.sin(a), py = Math.cos(a);
    const wobble = Math.sin(e.wob) * 26;
    moveBody(e, (Math.cos(a) * e.speed + px * wobble) * dt, (Math.sin(a) * e.speed + py * wobble) * dt, true);
    e.beepT -= dt;
    if (e.beepT <= 0 && dist < 280) { SFX.buzzerBeep(); e.beepT = Math.max(0.12, dist / 600); }
    if (dist < 16 && !player.dead) {
      explosion(e.x, e.y - 8, false);
      SFX.explode();
      if (player.invuln <= 0) hurtPlayer(5);
      e.hp = -999; // self-destruct: no score
    }
    return; // no touch logic
  } else if (e.type === 'tank') {
    const want = Math.atan2(dy, dx);
    let da = want - e.turretA;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    e.turretA += Math.max(-1.6 * dt, Math.min(1.6 * dt, da));
    if (!e.convoyEscort && dist > 170) { // convoy escorts hold formation (positioned by updateConvoy)
      e.bodyA = want;
      moveBody(e, Math.cos(want) * e.speed * dt, Math.sin(want) * e.speed * dt);
    }
    if (e.shootT <= 0 && dist < 320 && Math.abs(da) < 0.25) {
      eBullets.push({
        x: e.x + Math.cos(e.turretA) * 16, y: e.y + Math.sin(e.turretA) * 16,
        vx: Math.cos(e.turretA) * 155, vy: Math.sin(e.turretA) * 155,
        dmg: 5, r: 4, color: '#ff8a2a', life: 3.5, shell: true,
      });
      SFX.explode();
      spark(e.x + Math.cos(e.turretA) * 18, e.y + Math.sin(e.turretA) * 18, '#ffd23e', 5, 50);
      e.shootT = 2.6 + Math.random() * 0.6;
    }
  } else if (e.type === 'tripod') {
    e.lT -= dt;
    if (e.lstate === 'idle') {
      if (dist > 240) moveBody(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt);
      else if (dist < 160) moveBody(e, -(dx / dist) * e.speed * dt, -(dy / dist) * e.speed * dt);
      if (e.shootT <= 0 && dist < 300) { e.lstate = 'aim'; e.lT = 0.75; e.lA = Math.atan2(dy, dx); SFX.clink(); }
    } else if (e.lstate === 'aim') {
      const want = Math.atan2(dy, dx);
      let da = want - e.lA;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      e.lA += Math.max(-0.8 * dt, Math.min(0.8 * dt, da));
      if (e.lT <= 0) {
        e.lstate = 'fire'; e.lT = 0.35;
        fireBeam(e.x, e.y - 16, e.lA, { fire: 0.35, dmg: 6, color: e.beamColor });
        SFX.laser();
      }
    } else if (e.lstate === 'fire') {
      if (e.lT <= 0) { e.lstate = 'idle'; e.shootT = 2.2 + Math.random(); }
    }
  } else if (e.type === 'mortar') {
    // slow artillery: hold medium range, lob telegraphed arcing shells
    if (dist > 250) moveBody(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt);
    else if (dist < 130) moveBody(e, -(dx / dist) * e.speed * dt, -(dy / dist) * e.speed * dt);
    if (e.shootT <= 0 && dist < 380) {
      const lead = 0.3;
      const tx = player.x + (player.vx || 0) * lead;
      const ty = player.y + (player.vy || 0) * lead;
      const dd = Math.hypot(tx - e.x, ty - e.y);
      const dur = Math.max(0.9, Math.min(1.5, dd / 220));
      eBullets.push({
        mortar: true, sx: e.x, sy: e.y - 8, x: e.x, y: e.y - 8,
        tx, ty, mt: 0, dur, arc: 36 + dd * 0.06, z: 0,
        dmg: 4, aoe: 26, r: 4, color: '#ff8a2a', life: dur + 0.6,
      });
      SFX.mortarThunk();
      spark(e.x, e.y - 14, '#ffd23e', 4, 40);
      e.shootT = 2.6 + Math.random() * 0.5;
    }
  } else if (e.type === 'shield') {
    e.shieldFlash = Math.max(0, e.shieldFlash - dt);
    e.bashT -= dt;
    const bashing = e.bashState === 'wind' || e.bashState === 'strike';
    // track + advance unless mid-bash (it braces during the wind-up/strike)
    if (!bashing) {
      const want = Math.atan2(dy, dx);
      let da = want - e.facing;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      const cap = 1.4 * dt; // capped so fast movement / dashing out-flanks it
      e.facing += Math.max(-cap, Math.min(cap, da));
      if (dist > 28) moveBody(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt);
    }
    // shield-bash melee: telegraphed wind-up -> forward thrust -> cooldown
    if (e.bashState === 'wind') {
      if (e.bashT <= 0) {
        e.bashState = 'strike'; e.bashT = 0.22;
        moveBody(e, Math.cos(e.facing) * 26, Math.sin(e.facing) * 26); // lunge into the bash
        if (dist < e.r + player.r + 16 && player.invuln <= 0 && !player.dead) {
          hurtPlayer(9);
          addShake(4);
          SFX.shieldBash();
          spark(player.x, player.y - 6, '#9adcff', 10, 120);
        }
      }
    } else if (e.bashState === 'strike') {
      if (e.bashT <= 0) { e.bashState = 'cool'; e.bashT = 1.3; }
    } else if (e.bashState === 'cool') {
      if (e.bashT <= 0) e.bashState = 'ready';
    } else if (dist < 30) { // ready + adjacent: charge up a bash
      e.bashState = 'wind'; e.bashT = 0.35; e.shieldFlash = 0.4;
      SFX.clink();
    }
  } else if (e.type === 'medic') {
    e.healT -= dt;
    // find the most-damaged living non-medic ally in range
    let best = null, bestFrac = 1;
    for (const o of enemies) {
      if (o === e || o.type === 'medic' || o.hp <= 0 || !o.hpMax) continue;
      if (o.hp < o.hpMax && Math.hypot(o.x - e.x, o.y - e.y) < 130) {
        const frac = o.hp / o.hpMax;
        if (frac < bestFrac) { bestFrac = frac; best = o; }
      }
    }
    e.target = best;
    const safe = dist || 1;
    if (e.target) {
      // orbit the patient, biased away from the player
      e.orbitA += dt * 1.6;
      let mvx = (e.target.x + Math.cos(e.orbitA) * 38) - e.x;
      let mvy = (e.target.y + Math.sin(e.orbitA) * 38) - e.y;
      if (dist < 120) { mvx -= (dx / safe) * 50; mvy -= (dy / safe) * 50; }
      const mm = Math.hypot(mvx, mvy) || 1;
      moveBody(e, (mvx / mm) * e.speed * dt, (mvy / mm) * e.speed * dt, true);
      if (e.healT <= 0) {
        e.target.hp = Math.min(e.target.hpMax, e.target.hp + 2);
        e.healT = 0.6;
        spark(e.target.x, e.target.y - 4, '#52ff7a', 4, 50);
        SFX.medicHeal();
      }
    } else if (dist < 220) {
      // no patient: keep its distance from the player
      moveBody(e, -(dx / safe) * e.speed * dt, -(dy / safe) * e.speed * dt, true);
    } else {
      e.orbitA += dt;
      moveBody(e, Math.cos(e.orbitA) * 24 * dt, Math.sin(e.orbitA) * 24 * dt, true);
    }
    return; // flyer, no touch damage
  } else if (e.type === 'hound') {
    e.lungeCD -= dt;
    const baseA = Math.atan2(dy, dx);
    if (e.lstate === 'crouch') {
      e.lT -= dt; // brace (crouch frame is the tell)
      if (e.lT <= 0) {
        e.lstate = 'lunge'; e.lT = 0.28;
        e.lvx = Math.cos(e.lungeA) * 290; e.lvy = Math.sin(e.lungeA) * 290;
        SFX.houndLunge();
        spark(e.x, e.y - 4, '#ff3434', 3, 60);
      }
    } else if (e.lstate === 'lunge') {
      e.lT -= dt;
      moveBody(e, e.lvx * dt, e.lvy * dt);
      if (e.lT <= 0) { e.lstate = 'rest'; e.lT = 0.45; }
    } else if (e.lstate === 'rest') {
      e.lT -= dt;
      moveBody(e, Math.cos(baseA) * e.speed * 0.4 * dt, Math.sin(baseA) * e.speed * 0.4 * dt);
      if (e.lT <= 0) e.lstate = 'chase';
    } else {
      // chase with a per-hound angular offset so the pack flanks instead of stacking
      const a = baseA + e.spreadA;
      moveBody(e, Math.cos(a) * e.speed * dt, Math.sin(a) * e.speed * dt);
      if (dist < 50 && e.lungeCD <= 0) {
        e.lstate = 'crouch'; e.lT = 0.24; e.lungeA = baseA; e.lungeCD = 1.6;
      }
    }
  } else if (e.type === 'burrower') {
    e.bT -= dt;
    if (e.bstate === 'buried') {
      // track the player underground (fast); collision keeps it off rock/water
      if (dist > 2) moveBody(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt);
      if (Math.random() < dt * 9) particles.push({ x: e.x + Math.random() * 12 - 6, y: e.y + Math.random() * 6 - 2, vx: 0, vy: -16 - Math.random() * 14, life: 0.4, max: 0.5, color: '#7a5a2e', size: 1 + (Math.random() < 0.3 ? 1 : 0) });
      if (Math.random() < dt * 2.5) SFX.burrowRumble();
      if (e.bT <= 0) {
        if (dist < 130 && !isSolid(e.x, e.y)) {
          e.bstate = 'surfacing'; e.bT = 0.4;
          explosion(e.x, e.y, false); // ground-burst puff
          SFX.burrowSurface();
          addShake(2);
        } else e.bT = 0.4; // keep closing / wait for valid ground
      }
      return; // immune, no touch
    } else if (e.bstate === 'surfacing') {
      if (e.bT <= 0) {
        e.bstate = 'exposed'; e.bT = 1.5;
        const base = Math.atan2(dy, dx); // dirt-shrapnel burst
        for (let i = -1; i <= 1; i++) {
          const a = base + i * 0.3;
          eBullets.push({ x: e.x, y: e.y - 6, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, dmg: 3, r: 3, color: '#b9853f', life: 2.4 });
        }
        SFX.enemyShoot();
      }
      return; // still emerging, immune
    } else if (e.bstate === 'exposed') {
      if (dist > 40) moveBody(e, (dx / dist) * e.speed * 0.5 * dt, (dy / dist) * e.speed * 0.5 * dt);
      if (e.bT <= 0) { e.bstate = 'submerging'; e.bT = 0.4; SFX.burrowSurface(); spark(e.x, e.y - 4, '#7a5a2e', 8, 70); }
      // falls through to the touch check below (vulnerable + can claw you)
    } else if (e.bstate === 'submerging') {
      if (e.bT <= 0) { e.bstate = 'buried'; e.bT = 2.2 + Math.random() * 0.9; }
      return; // back under, immune
    }
  } else if (e.type === 'foundry') {
    const wrecked = e.hp < e.hpMax * 0.4;
    // smoke from the stack (heavier when damaged)
    if (Math.random() < dt * (wrecked ? 12 : 6)) {
      particles.push({ x: e.x + 10 + Math.random() * 4, y: e.y - 19, vx: Math.random() * 8 - 4, vy: -22 - Math.random() * 14, life: 0.7 + Math.random() * 0.5, max: 1.2, color: wrecked ? '#1c2329' : '#3a4147', size: 2 + (Math.random() < 0.4 ? 1 : 0), smoke: true });
    }
    if (wrecked && Math.random() < dt * 4) spark(e.x + Math.random() * 24 - 12, e.y - 8 - Math.random() * 8, '#ff8a2a', 1, 40);
    // rhythmic industrial clank while operating
    e.clankT -= dt;
    if (e.clankT <= 0) { SFX.foundryClank(); e.clankT = 1.6; }
    if (e.doorT > 0) e.doorT -= dt;
    // manufacture capped waves
    e.spawnT -= dt;
    if (e.spawnT <= 0) {
      const cap = wrecked ? 5 : 4; // panic surge runs the line a touch hotter
      const alive = enemies.filter(o => o.spawnedBy === e && o.hp > 0).length;
      if (alive < cap) {
        // find a clear spot in front of the bay — never spawn a robot stuck in rock/water
        let sxp = null, syp = null;
        for (let tryN = 0; tryN < 8; tryN++) {
          const cx = e.x + (Math.random() * 28 - 14);
          const cy = e.y + 12 + Math.random() * 18;
          if (!isSolid(cx, cy)) { sxp = cx; syp = cy; break; }
        }
        if (sxp !== null) {
          e.doorT = 0.6;
          const t = ['grunt', 'hound', 'drone'][Math.floor(Math.random() * 3)];
          const child = addEnemy(t, sxp, syp, { wakeR: 9999 });
          child.spawnedBy = e; child.awake = true;
          spark(e.x, e.y, '#ff8a2a', 5, 70);
        }
      }
      e.spawnT = (wrecked ? 2.4 : 3.5) * (e.alerted ? 0.7 : 1); // alerted line runs hotter
    }
    return; // static structure: no movement, no touch
  } else if (e.type === 'commtower') {
    // periodic radar ping
    e.pingT -= dt;
    if (e.pingT <= 0) { SFX.radarPing(); e.pingT = 2.0; }
    // coordinate the legion: alert every enemy in the influence radius
    for (const o of enemies) {
      if (o === e || o.type === 'commtower') continue;
      if (Math.hypot(o.x - e.x, o.y - e.y) < e.influence) o.alerted = true;
    }
    return; // static structure
  } else if (e.type === 'emplacement') {
    if (e.muzzle > 0) e.muzzle -= dt;
    e.atkT -= dt;
    if (e.atkT <= 0 && dist < 470) {
      e.atkN = (e.atkN + 1) % 3;
      const baseA = Math.atan2(dy, dx);
      if (e.atkN === 0) {
        // sweeping spread (7-shot fan)
        for (let i = -3; i <= 3; i++) {
          const a = baseA + i * 0.15;
          eBullets.push({ x: e.x - 16, y: e.y, vx: Math.cos(a) * 185, vy: Math.sin(a) * 185, dmg: 3, r: 3, color: '#ff8a2a', life: 3 });
        }
        SFX.spread(); e.muzzle = 0.15; e.atkT = 2.4;
      } else if (e.atkN === 1) {
        // raking laser (telegraphed)
        fireBeam(e.x - 16, e.y, baseA, { warn: 0.7, fire: 0.5, dmg: 6, len: 380, color: '#ff4a2a' });
        SFX.clink(); e.atkT = 2.9;
      } else {
        // call in reinforcements from murder-holes (into the kill-box)
        for (let k = 0; k < 2; k++) {
          let sx, sy, t = 0;
          do { sx = e.x - 50 - Math.random() * 50; sy = e.y + Math.random() * 90 - 45; t++; } while (isSolid(sx, sy) && t < 8);
          if (t < 8) { const c = addEnemy(Math.random() < 0.5 ? 'grunt' : 'hound', sx, sy, { wakeR: 9999 }); c.awake = true; }
        }
        SFX.turretPop(); e.atkT = 3.4;
      }
    }
    return; // static mini-boss, no touch
  } else if (e.type === 'gunship') {
    e.rotorT -= dt;
    if (e.rotorT <= 0) { SFX.rotorThrum(); e.rotorT = 0.32; }
    // hover/relocate: drift toward a target spot above the player, then pick a new one
    e.moveT -= dt;
    if (e.moveT <= 0) {
      // hover near the player but stay east of the Iron Gate wall (so ordnance isn't blocked by it)
      const minX = ironGate ? ironGate.wx + 40 : 60;
      e.tx = Math.max(minX, player.x + (Math.random() * 2 - 1) * 110);
      e.ty = player.y - 70 - Math.random() * 40;
      e.moveT = 2.2 + Math.random();
    }
    e.x += (e.tx - e.x) * 1.6 * dt;
    e.y += (e.ty - e.y) * 1.6 * dt;
    // attacks
    e.atkT -= dt;
    if (e.atkT <= 0 && dist < 480) {
      e.atkN = (e.atkN + 1) % 3;
      if (e.atkN === 0) {
        // bomb run: a marching carpet of telegraphed (mortar-shadow) bombs
        const dir = Math.sign(player.x - e.x) || 1;
        for (let i = 0; i < 5; i++) {
          const tx = e.x + dir * (i * 32 + 24);
          eBullets.push({ mortar: true, sx: e.x, sy: e.y, x: e.x, y: e.y, tx, ty: player.y, mt: 0, dur: 0.8 + i * 0.12, arc: 30, z: 0, dmg: 4, aoe: 24, r: 4, color: '#ff8a2a', life: 3 });
        }
        SFX.mortarThunk(); e.atkT = 3.0;
      } else if (e.atkN === 1) {
        // homing rocket salvo
        const baseA = Math.atan2(player.y - e.y, player.x - e.x);
        for (let i = -1; i <= 1; i++) {
          const a = baseA + i * 0.25;
          eBullets.push({ x: e.x, y: e.y + 6, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, dmg: 4, r: 3, color: '#ffd23e', life: 3, seek: 1.6 });
        }
        SFX.rocketWhoosh(); e.atkT = 2.8;
      } else {
        // minigun strafe (telegraphed rake)
        fireBeam(e.x, e.y + 6, Math.atan2(player.y - e.y, player.x - e.x), { warn: 0.6, fire: 0.5, dmg: 5, len: 440, color: '#ffd23e' });
        SFX.clink(); e.atkT = 2.6;
      }
    }
    // phase 2 (once, below half HP): drop a troop pack
    if (!e.phase2 && e.hp < e.hpMax * 0.5) {
      e.phase2 = true;
      banner('GUNSHIP — TROOP DROP!', '#ff8a2a', 1.6);
      for (let i = 0; i < 3; i++) {
        const c = addEnemy(Math.random() < 0.5 ? 'grunt' : 'hound', e.x + Math.random() * 60 - 30, player.y + Math.random() * 50 - 25, { wakeR: 9999 });
        c.awake = true;
      }
    }
    return; // flies overhead, no touch
  } else if (e.type === 'crawler') {
    // slowly grind west onto the bridge (advance pressure), capped at the near edge
    if (e.x > e.limitX) e.x -= 11 * dt;
    if (e.muzzle > 0) e.muzzle -= dt;
    // cannon charge -> heavy shell
    if (e.charge > 0) {
      e.charge -= dt;
      if (e.charge <= 0) {
        eBullets.push({ x: e.x - 22, y: e.y, vx: Math.cos(e.chargeA) * 120, vy: Math.sin(e.chargeA) * 120, dmg: 8, r: 6, color: '#ffd23e', life: 3.5, shell: true });
        SFX.cannonBoom(); e.muzzle = 0.2; e.atkT = 2.8;
      }
    } else {
      e.atkT -= dt;
      if (e.atkT <= 0 && dist < 540) {
        e.atkN = (e.atkN + 1) % 3;
        if (e.atkN === 0) { // wind up a heavy cannon shell (telegraphed)
          e.charge = 0.7; e.chargeA = Math.atan2(dy, dx); e.atkT = 99;
        } else if (e.atkN === 1) { // flak burst (radial)
          for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; eBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, dmg: 3, r: 3, color: '#ff8a2a', life: 2.8 }); }
          SFX.spread(); e.atkT = 2.6;
        } else { // drop tread-mines in front (deny the player's footing)
          for (let i = -1; i <= 1; i++) eBullets.push({ x: e.x - 36 - Math.random() * 40, y: e.y + i * 26, vx: 0, vy: 0, dmg: 4, r: 5, color: '#ff4a2a', life: 5, mine: true });
          SFX.clink(); e.atkT = 3.2;
        }
      }
    }
    if (e.touch > 0 && dist < e.r + player.r && player.invuln <= 0 && !player.dead) hurtPlayer(e.touch);
    return; // tracked vehicle, handled here
  } else if (e.type === 'turret') {
    e.phT -= dt;
    if (e.phase === 'down') {
      if (dist < (e.alerted ? 330 : 250) && e.phT <= 0) { e.phase = 'rising'; e.phT = 0.35; e.hidden = false; SFX.turretPop(); }
    } else if (e.phase === 'rising') {
      if (e.phT <= 0) { e.phase = 'up'; e.phT = 1.7; e.volleys = 0; e.volT = 0.3; }
    } else if (e.phase === 'up') {
      e.volT -= dt;
      if (e.volT <= 0 && e.volleys < 2 && dist < 300) {
        const base = Math.atan2(dy, dx);
        for (let i = -2; i <= 2; i++) {
          const a = base + i * 0.22;
          eBullets.push({ x: e.x, y: e.y - 6, vx: Math.cos(a) * 175, vy: Math.sin(a) * 175, dmg: 2, r: 2, color: '#ff8a2a', life: 2.6 });
        }
        SFX.enemyShoot();
        e.volleys++; e.volT = 0.55;
      }
      if (e.phT <= 0) { e.phase = 'down'; e.phT = 1.5; e.hidden = true; SFX.turretPop(); }
    }
    return; // immobile, no touch
  } else if (e.type === 'warden') {
    e.atkT -= dt;
    if (dist > 230) moveBody(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt);
    else if (dist < 140) moveBody(e, -(dx / dist) * e.speed * dt, -(dy / dist) * e.speed * dt);
    if (e.atkT <= 0) {
      if (dist < 120) {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          eBullets.push({ x: e.x, y: e.y - 10, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, dmg: 3, r: 3, color: '#ff8a2a', life: 2.8 });
        }
        SFX.spread();
        e.atkT = 2.2;
      } else if (dist < 320) {
        const a = Math.atan2(dy, dx);
        fireBeam(e.x, e.y - 22, a - 0.13, { warn: 0.55, fire: 0.3, dmg: 5, len: 300 });
        fireBeam(e.x, e.y - 22, a + 0.13, { warn: 0.55, fire: 0.3, dmg: 5, len: 300 });
        SFX.clink();
        e.atkT = 2.7;
      } else e.atkT = 0.5;
    }
  }

  if (e.touch > 0 && dist < e.r + player.r && player.invuln <= 0 && !player.dead) hurtPlayer(e.touch);
}

// ============================================================
// BOSS — HIGHLANDER PRIME
// ============================================================
function spawnBoss() {
  boss = {
    type: 'boss', x: (MAPW - 9) * TILE, y: pathY[ARENA_X] * TILE, r: 18,
    hp: Math.round(260 * D().hp), hpMax: Math.round(260 * D().hp),
    awake: true, hitFlash: 0, animT: 0,
    attackT: 2.2, attack: null, aT: 0, aStep: 0, touch: 8, speed: 26, phase2: false,
  };
  enemies.push(boss);
  bossTriggered = true;
  sealEntrance();
  banner('WARNING!', '#ff4a2a', 1.6);
  setTimeout(() => { if (state === 'play' && bossTriggered) banner('HIGHLANDER PRIME', '#ff4a2a', 2.0); }, 900);
  SFX.bossAlarm();
  AudioSys.playSong('boss');
  addShake(6);
}

function bossRing(n, spd, off) {
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2;
    eBullets.push({ x: boss.x, y: boss.y - 8, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, dmg: 3, r: 3, color: '#ff5a2a', life: 3.2 });
  }
  SFX.spread();
}

function updateBoss(e, dt) {
  e.animT += dt * (e.phase2 ? 1.6 : 1);
  e.hitFlash = Math.max(0, e.hitFlash - dt);
  const dx = player.x - e.x, dy = player.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;

  if (!e.phase2 && e.hp <= e.hpMax * 0.55) {
    e.phase2 = true;
    e.speed *= 1.4;
    banner('CORE EXPOSED!', '#ffd23e', 1.8);
    SFX.bossAlarm();
    explosion(e.x, e.y - 10, false);
  }
  if (e.phase2 && Math.random() < 0.12) {
    particles.push({ x: e.x + Math.random() * 30 - 15, y: e.y - 20 + Math.random() * 10, vx: Math.random() * 10 - 5, vy: -20, life: 0.6, max: 0.8, color: '#3a4147', size: 2, smoke: true });
  }

  if (!e.attack || e.attack === 'missiles') {
    if (dist > 70) moveBody(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt);
  }

  if (!e.attack) {
    e.attackT -= dt;
    if (e.attackT <= 0) {
      const opts = e.phase2 ? ['ring', 'burst', 'missiles', 'sweep', 'ring', 'summon'] : ['ring', 'burst', 'missiles'];
      const minions = enemies.filter(x => x !== boss && x.hp > 0 && (x.type === 'drone' || x.type === 'buzzer')).length;
      let pick = opts[Math.floor(Math.random() * opts.length)];
      if (pick === 'summon' && minions >= 3) pick = 'burst';
      e.attack = pick; e.aT = 0; e.aStep = 0;
    }
  } else if (e.attack === 'ring') {
    e.aT -= dt;
    if (e.aT <= 0) {
      bossRing(14 + (e.phase2 ? 4 : 0), 120, e.aStep * 0.35);
      e.aStep++; e.aT = 0.55;
      if (e.aStep >= 3) { e.attack = null; e.attackT = e.phase2 ? 1.5 : 2.4; }
    }
  } else if (e.attack === 'burst') {
    e.aT -= dt;
    if (e.aT <= 0) {
      const a = Math.atan2(dy, dx);
      for (let i = -1; i <= 1; i++) {
        eBullets.push({ x: e.x, y: e.y - 8, vx: Math.cos(a + i * 0.18) * 190, vy: Math.sin(a + i * 0.18) * 190, dmg: 3, r: 3, color: '#ffd23e', life: 3 });
      }
      SFX.enemyShoot();
      e.aStep++; e.aT = 0.3;
      if (e.aStep >= (e.phase2 ? 6 : 4)) { e.attack = null; e.attackT = 1.8; }
    }
  } else if (e.attack === 'missiles') {
    e.aT -= dt;
    if (e.aT <= 0) {
      const a = Math.random() * Math.PI * 2;
      eBullets.push({ x: e.x, y: e.y - 14, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, dmg: 3, r: 3, color: '#ff5ad2', life: 2.6, seek: 1.4 });
      SFX.missile();
      e.aStep++; e.aT = 0.22;
      if (e.aStep >= 6) { e.attack = null; e.attackT = 2.2; }
    }
  } else if (e.attack === 'sweep') {
    if (e.aStep === 0) {
      const base = Math.atan2(dy, dx);
      for (let i = 0; i < 5; i++) {
        fireBeam(e.x, e.y - 8, base + (i - 2) * 0.3, { delay: i * 0.2, warn: 0.4, fire: 0.25, dmg: 6, len: 320 });
      }
      SFX.laser();
      e.aStep = 1; e.aT = 2.0;
    }
    e.aT -= dt;
    if (e.aT <= 0) { e.attack = null; e.attackT = 1.8; }
  } else if (e.attack === 'summon') {
    const kind = e.phase2 ? 'buzzer' : 'drone';
    const a1 = addEnemy(kind, e.x - 30, e.y - 20);
    const a2 = addEnemy(kind, e.x + 30, e.y - 20);
    a1.awake = true; a2.awake = true;
    spark(e.x, e.y - 10, '#54e0ff', 16, 90);
    e.attack = null; e.attackT = 3;
  }

  if (dist < e.r + player.r && player.invuln <= 0 && !player.dead) hurtPlayer(e.touch);
}

// ============================================================
// SECRET FINALE — Omega Prime, the World-Breaker (100% true ending)
// ============================================================
// Breakdown of the 100% checklist — single source of truth for both the unlock gate
// and the on-screen tracker. Evaluated the instant Highlander Prime dies (and live in HUD).
function omegaStatus() {
  const facTotal = foundryTotal;
  const facLeft = enemies.filter(e => e.type === 'foundry' && e.hp > 0).length;
  const legionLeft = enemies.filter(e => e !== boss && e.hp > 0).length; // all non-boss foes/spawners
  const wpn = player ? player.weapons.length : 0;
  let upg = 0; for (const k in UPGRADES) if (player && player.upgrades[k]) upg++;
  let stash = pickups ? pickups.filter(p => p.life === Infinity).length : 0; // fixed field stashes left
  for (const id in zones) if (id !== (zone && zone.id) && zones[id].pickups) stash += zones[id].pickups.filter(p => p.life === Infinity).length;
  const complete = !!zone && zone.id === 'field' && facTotal > 0 && facLeft === 0 &&
    legionLeft === 0 && wpn >= 5 && upg === Object.keys(UPGRADES).length && convoyDestroyed && stash === 0;
  return { facTotal, facDone: facTotal - facLeft, legionLeft, wpn, upg, stash, convoy: convoyDestroyed, complete };
}
function isHundredPercent() { return omegaStatus().complete; }

function startFinale() {
  finale = { phase: 'alert', t: 0, step: 0, lockPlayer: true, front: 2, redPulse: 0 };
  player.invuln = 99999;                 // invulnerable through the cutscene
  player.hp = player.hpMax;              // earned a full restore for the climax
  for (const w of player.weapons) if (w.ammo !== Infinity) w.ammo = w.ammoMax;
  pBullets = []; eBullets = []; beams = [];
  AudioSys.stopMusic();
  SFX.omegaKlaxon();
  addShake(5);
}

function cataclysmStep(dt) {
  const f = finale;
  const next = Math.min(MAPW - 2, f.front + (MAPW / 3.2) * dt); // sweep the full width in ~3.2s
  for (let x = Math.floor(f.front); x < Math.floor(next); x++) {
    if (x < 2) continue;
    let det = 0;
    for (let y = 2; y < MAPH - 2; y++) {
      if (map[y][x] === T_ROCK && det < 2 && Math.random() < 0.55) { explosion(x * TILE + 12, y * TILE + 12, Math.random() < 0.3); det++; }
      map[y][x] = T_DIRT;            // flatten grass/water/bridge/rock → scorched ground
      scorched.add(y * MAPW + x);
    }
    if (det) SFX.bigExplode();
  }
  f.front = next;
  mapDirty = true;
}

function updateFinale(dt) {
  if (!finale) return;
  const f = finale; f.t += dt;
  if (f.phase === 'alert') {
    f.redPulse = 0.5 + 0.5 * Math.sin(f.t * 9);
    addShake(Math.min(7, 0.5 + f.t));
    if (Math.floor(f.t) > Math.floor(f.t - dt)) SFX.omegaKlaxon();
    const lines = [
      [0.3, '...ALL OBJECTIVES TERMINATED.', '#ff8a2a'],
      [1.4, 'YOU HAVE LEFT NOTHING ALIVE.', '#ff8a2a'],
      [2.6, '!!  WARNING  !!', '#ff3434'],
      [3.8, 'YOU HAVE AWAKENED ITS WRATH.', '#ff3434'],
      [5.0, 'OMEGA PRIME ONLINE.', '#ff5ad2'],
    ];
    if (f.step < lines.length && f.t >= lines[f.step][0]) { banner(lines[f.step][1], lines[f.step][2], 1.5); SFX.bossAlarm(); f.step++; }
    if (f.t >= 6.4) {
      f.phase = 'cataclysm'; f.t = 0; f.front = 2;
      structures = []; gates = []; mines = []; fences = []; cover = []; fires.clear(); outposts = []; pods = []; decals = [];
    }
  } else if (f.phase === 'cataclysm') {
    cataclysmStep(dt);
    addShake(6);
    const tx = Math.floor(MAPW / 2) * TILE + 12, ty = (Math.floor(MAPH / 2) + 6) * TILE; // ease the player to dead-center
    player.x += (tx - player.x) * Math.min(1, dt * 1.8);
    player.y += (ty - player.y) * Math.min(1, dt * 1.8);
    camX += ((player.x - VW / 2) - camX) * Math.min(1, dt * 2.4);
    camY += ((player.y - VH / 2) - camY) * Math.min(1, dt * 2.4);
    if (f.front >= MAPW - 2) {
      player.x = tx; player.y = ty;
      buildMinimap();
      spawnOmega();
      f.phase = 'fight'; f.lockPlayer = false; f.redPulse = 0;
      player.invuln = 1.6;
    }
  } else if (f.phase === 'death') {
    if (omega && Math.random() < 0.55) { explosion(omega.x + Math.random() * 130 - 65, (omega.y - 20) + Math.random() * 80 - 40, Math.random() < 0.5); SFX.explode(); }
    addShake(5);
    if (f.t >= 3.2) {
      if (omega) { enemies = enemies.filter(e => e !== omega); omega = null; }
      settings.cleared100 = true; saveSettings();
      saveHiscore();
      trueEnding = true; state = 'win'; winPhase = 'tally'; tallyT = 0;
      finale = null;
      SFX.victory();
    }
  }
  updateShockwaves(dt);
}

function spawnOmega() {
  const cx = Math.floor(MAPW / 2) * TILE + 12, cy = Math.floor(MAPH / 2) * TILE;
  omega = {
    type: 'omega', x: cx, y: cy, r: 34,
    hp: Math.round(3000 * D().hp), hpMax: Math.round(3000 * D().hp),
    awake: true, hitFlash: 0, animT: 0, phase: 1,
    attackT: 1.8, attack: null, aT: 0, aStep: 0, touch: 10, speed: 13, rageFlash: 1.2, dying: false,
  };
  enemies.push(omega);
  banner('OMEGA PRIME', '#ff5ad2', 2.6);
  setTimeout(() => { if (omega) banner('THE WORLD-BREAKER', '#ff5ad2', 2.2); }, 900);
  SFX.omegaRoar();
  AudioSys.playSong('omega');
  addShake(8);
}

function omegaRing(n, spd, off, col) {
  for (let i = 0; i < n; i++) { const a = off + (i / n) * Math.PI * 2; eBullets.push({ x: omega.x, y: omega.y - 8, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, dmg: 4, r: 3, color: col, life: 3.6 }); }
  SFX.spread();
}

function omegaAttack(e, dt, dx, dy) {
  const ph = e.phase;
  e.aT -= dt;
  if (e.attack === 'pound') {
    if (e.aStep === 0) { addShake(7); SFX.omegaRoar(); shockwaves.push({ x: e.x, y: e.y + 12, r: 22, maxR: 380, dmg: 6 }); e.aStep = 1; e.aT = 1.0; }
    else if (e.aT <= 0) { if (ph >= 4) shockwaves.push({ x: e.x, y: e.y + 12, r: 22, maxR: 380, dmg: 6 }); e.attack = null; e.attackT = 1.6; }
  } else if (e.attack === 'rings') {
    if (e.aT <= 0) { omegaRing(18 + ph * 2, 130, e.aStep * 0.3, '#ff5a2a'); e.aStep++; e.aT = 0.5; if (e.aStep >= 2 + ph) { e.attack = null; e.attackT = 1.4; } }
  } else if (e.attack === 'beams') {
    if (e.aStep === 0) { const base = Math.atan2(dy, dx); for (let i = 0; i < 6; i++) fireBeam(e.x, e.y - 6, base + (i - 2.5) * 0.26, { delay: i * 0.12, warn: 0.5, fire: 0.3, dmg: 7, len: 460, color: '#54e0ff' }); SFX.laser(); e.aStep = 1; e.aT = 1.9; }
    else if (e.aT <= 0) { e.attack = null; e.attackT = 1.4; }
  } else if (e.attack === 'magma') {
    if (e.aT <= 0) {
      const tx = player.x + (Math.random() * 170 - 85), ty = (player.y - 6) + (Math.random() * 130 - 65);
      eBullets.push({ mortar: true, mt: 0, dur: 1.1, sx: e.x, sy: e.y - 24, tx, ty, x: e.x, y: e.y - 24, z: 0, arc: 95, aoe: 26, dmg: 6, r: 5, color: '#ff8a2a', life: 2 });
      SFX.mortarThunk(); e.aStep++; e.aT = 0.28; if (e.aStep >= 5 + ph) { e.attack = null; e.attackT = 1.6; }
    }
  } else if (e.attack === 'homing') {
    if (e.aT <= 0) { const a = Math.random() * Math.PI * 2; eBullets.push({ x: e.x, y: e.y - 10, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80, dmg: 5, r: 4, color: '#ff5ad2', life: 3, seek: 1.7 }); SFX.missile(); e.aStep++; e.aT = 0.16; if (e.aStep >= 9) { e.attack = null; e.attackT = 1.8; } }
  } else if (e.attack === 'ice') {
    if (e.aT <= 0) { const base = Math.atan2(dy, dx); for (let i = -3; i <= 3; i++) eBullets.push({ x: e.x, y: e.y - 8, vx: Math.cos(base + i * 0.14) * 150, vy: Math.sin(base + i * 0.14) * 150, dmg: 5, r: 4, color: '#b7f3ff', life: 3.2 }); SFX.spread(); e.aStep++; e.aT = 0.4; if (e.aStep >= 4) { e.attack = null; e.attackT = 1.4; } }
  } else if (e.attack === 'desperation') {
    if (e.aT <= 0) { omegaRing(26, 110 + e.aStep * 14, e.aStep * 0.22, e.aStep % 2 ? '#ff5ad2' : '#54e0ff'); e.aStep++; e.aT = 0.3; if (e.aStep >= 9) { e.attack = null; e.attackT = 1.6; } }
  } else if (e.attack === 'summon') {
    const a1 = addEnemy('buzzer', e.x - 44, e.y - 10), a2 = addEnemy('buzzer', e.x + 44, e.y - 10);
    a1.awake = a2.awake = true; spark(e.x, e.y, '#54e0ff', 18, 110); e.attack = null; e.attackT = 2.6;
  }
}

function updateOmega(e, dt) {
  e.animT += dt;
  e.hitFlash = Math.max(0, e.hitFlash - dt);
  if (e.rageFlash > 0) e.rageFlash -= dt;
  if (e.dying) return; // crumbling — no AI
  const dx = player.x - e.x, dy = player.y - e.y, dist = Math.hypot(dx, dy) || 1;
  const frac = e.hp / e.hpMax;
  const want = frac > 0.75 ? 1 : frac > 0.5 ? 2 : frac > 0.25 ? 3 : 4;
  if (want > e.phase) {
    e.phase = want; e.rageFlash = 1.0; e.attack = null; e.attackT = 0.8;
    banner(['', 'VOLT + MAGMA PROTOCOLS', 'TIDE + CRYO PROTOCOLS', 'TOTAL ANNIHILATION'][e.phase - 1] || 'ENRAGED', '#ffd23e', 2.0);
    SFX.omegaRoar(); addShake(7);
    for (let i = 0; i < 24; i++) spark(e.x, e.y - 10, '#ff5ad2', 1, 160);
  }
  if (!e.attack && dist > 90) moveBody(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt, true); // slow lumber
  if (frac < 0.35 && Math.random() < 0.18) particles.push({ x: e.x + Math.random() * 64 - 32, y: e.y - 34 + Math.random() * 16, vx: Math.random() * 12 - 6, vy: -22, life: 0.7, max: 1, color: '#3a4147', size: 3, smoke: true });
  if (!e.attack) {
    e.attackT -= dt;
    if (e.attackT <= 0) {
      const pools = {
        1: ['pound', 'rings', 'rings'],
        2: ['pound', 'rings', 'beams', 'magma'],
        3: ['rings', 'beams', 'magma', 'homing', 'ice'],
        4: ['pound', 'rings', 'beams', 'magma', 'homing', 'ice', 'desperation', 'summon'],
      };
      const pool = pools[e.phase];
      e.attack = pool[Math.floor(Math.random() * pool.length)]; e.aT = 0; e.aStep = 0;
    }
  } else omegaAttack(e, dt, dx, dy);
  if (dist < e.r + player.r && player.invuln <= 0 && !player.dead) hurtPlayer(e.touch);
}

function startOmegaDeath() {
  if (!finale) finale = { phase: 'death', t: 0, lockPlayer: false };
  finale.phase = 'death'; finale.t = 0;
  if (omega) { omega.dying = true; omega.hp = 1e9; } // keep it in the list to crumble; can't re-trigger
  player.invuln = 99999;
  eBullets = []; beams = []; shockwaves = [];
  AudioSys.stopMusic();
  SFX.omegaRoar(); SFX.bigExplode();
  addShake(8);
  banner('WORLD-BREAKER DOWN', '#52ff7a', 2.8);
}

function updateShockwaves(dt) {
  for (const s of shockwaves) {
    s.r += 240 * dt;
    if (!player.dead && player.invuln <= 0 && Math.abs(Math.hypot(player.x - s.x, (player.y - 6) - s.y) - s.r) < 12) hurtPlayer(s.dmg);
  }
  shockwaves = shockwaves.filter(s => s.r < s.maxR);
}

// ============================================================
// DAMAGE
// ============================================================
function hurtPlayer(dmg) {
  dmg = Math.max(1, Math.round(dmg * D().dmg));
  player.hp -= dmg;
  player.invuln = 1.1;
  hurtFlash = 0.3;
  SFX.hurt();
  spark(player.x, player.y - 6, '#ff4a2a', 8, 90);
  addShake(3);
  if (player.hp <= 0) {
    player.hp = 0; player.dead = true; player.deathT = 1.6;
    deaths++;
    comboN = 0; comboT = 0;
    explosion(player.x, player.y, true);
    SFX.bigExplode();
  }
}

// Shield-Bearer: a hit landing within the shield's frontal arc is deflected.
function hitIsBlocked(e, hx, hy) {
  if (e.type !== 'shield') return false;
  let da = Math.atan2(hy - e.y, hx - e.x) - e.facing;
  while (da > Math.PI) da -= Math.PI * 2;
  while (da < -Math.PI) da += Math.PI * 2;
  return Math.abs(da) < e.shieldArc;
}

function damageEnemy(e, dmg, hx, hy) {
  if (e.type === 'turret' && e.hidden) {
    spark(hx, hy, '#9aa6b2', 3, 50);
    SFX.clink();
    return;
  }
  if (e.type === 'burrower' && e.bstate !== 'exposed') {
    spark(hx, hy, '#b9853f', 3, 50); // armored/buried — shots spark off
    SFX.clink();
    return;
  }
  e.hp -= dmg;
  e.hitFlash = 0.08;
  e.awake = true;
  spark(hx, hy, '#ffffff', 3, 60);
  SFX.hit();
  if (e.hp <= 0) killEnemy(e);
}

const SCORES = { grunt: 100, drone: 150, buzzer: 150, tank: 400, tripod: 300, mortar: 350, shield: 250, medic: 200, hound: 80, burrower: 300, foundry: 800, pylon: 150, depot: 100, commtower: 400, emplacement: 2000, hauler: 1200, gunship: 1800, crawler: 2000, turret: 200, tesla: 200, warden: 1500, boss: 5000, omega: 50000 };
function killEnemy(e) {
  const big = e.type === 'tank' || e.type === 'boss' || e.type === 'omega' || e.type === 'warden' || e.elite || e.type === 'foundry' || e.type === 'commtower' || e.type === 'emplacement' || e.type === 'hauler' || e.type === 'gunship' || e.type === 'crawler';
  explosion(e.x, e.y - 4, big);
  SFX.explode();
  freezeT = Math.max(freezeT, big ? 0.07 : 0.035);
  kills++;
  comboN++; comboT = 2.2;
  const mult = Math.min(8, 1 + Math.floor(comboN / 2));
  const pts = Math.round((SCORES[e.type] || 100) * (e.elite ? 2 : 1) * mult * D().score / 10) * 10;
  score += pts;
  addFloat(e.x, e.y - 14, '+' + pts + (mult > 1 ? ' X' + mult : ''), mult > 1 ? '#ff8a2a' : '#ffe34a');

  if (e.type === 'foundry') {
    // chained multi-burst death + screen shake
    for (let i = 0; i < 5; i++) explosion(e.x + Math.random() * 32 - 16, e.y - 2 - Math.random() * 18, true);
    SFX.bigExplode();
    addShake(6);
    structures = structures.filter(s => s.owner !== e); // wreck is now passable
    decals.push({ x: e.x, y: e.y, r: 16, t: 60, max: 60 }); // smoking rubble scorch
    // guaranteed Tier-2 reward at the wreck — weapon-energy cache + health (no 1UP)
    pickups.push({ x: e.x - 14, y: e.y + 12, kind: 'energy', t: 0, life: 25 });
    pickups.push({ x: e.x, y: e.y + 14, kind: 'energy', t: 0, life: 25 });
    pickups.push({ x: e.x + 14, y: e.y + 12, kind: 'health', t: 0, life: 25 });
    banner('FOUNDRY DESTROYED', '#ffd23e', 1.8);
    if (foundryTotal > 1 && enemies.filter(o => o.type === 'foundry' && o.hp > 0).length === 0) {
      score += 2000;
      setTimeout(() => { if (state === 'play') banner('MANUFACTURING OFFLINE  +2000', '#52ff7a', 2.2); }, 900);
    }
  } else if (e.type === 'crawler') {
    // collapse + open the crossing
    const cy = e.y;
    for (let i = 0; i < 12; i++) explosion(e.x + Math.random() * 44 - 22, cy + Math.random() * 24 - 12, true);
    SFX.bigExplode(); addShake(8);
    structures = structures.filter(s => s.owner !== e); // the bridge is now passable
    banner('CROSSING SECURED', '#52ff7a', 2.4);
    pickups.push({ x: e.x - 34, y: cy, kind: 'etank', t: 0, life: Infinity });
    pickups.push({ x: e.x - 34, y: cy + 18, kind: 'energy', t: 0, life: 30 });
    crawler = null;
  } else if (e.type === 'gunship') {
    // spiraling crash to the ground beneath
    const gy = e.y + 36;
    for (let i = 0; i < 10; i++) particles.push({ x: e.x, y: e.y, vx: Math.random() * 50 - 25, vy: Math.random() * 30, life: 0.6 + Math.random() * 0.5, max: 1.1, color: '#3a4147', size: 2 + Math.floor(Math.random() * 2), smoke: true });
    explosion(e.x, gy, true);
    for (let i = 0; i < 8; i++) explosion(e.x + Math.random() * 40 - 20, gy + Math.random() * 16 - 8, true);
    SFX.bigExplode(); addShake(8);
    banner('GUNSHIP DOWN!', '#ffd23e', 2.4);
    // guaranteed Tier-3 reward at the crash site
    pickups.push({ x: e.x, y: gy, kind: 'etank', t: 0, life: Infinity });
    pickups.push({ x: e.x - 20, y: gy, kind: 'energy', t: 0, life: 30 });
    gunship = null;
  } else if (e.type === 'hauler') {
    // marquee set-piece reward: E-Tank + the rare guaranteed 1UP + huge score
    const ey = e.y;
    for (let i = 0; i < 12; i++) explosion(e.x + Math.random() * 40 - 20, ey + Math.random() * 18 - 9, true);
    SFX.bigExplode(); addShake(8);
    convoyDestroyed = true; // a 100%-completion signal (the Convoy was destroyed, not let escape)
    banner('CONVOY DESTROYED!', '#ffd23e', 2.8);
    pickups.push({ x: e.x, y: ey - 10, kind: 'etank', t: 0, life: Infinity });
    pickups.push({ x: e.x, y: ey + 10, kind: 'life', t: 0, life: Infinity }); // the planned 1UP
    pickups.push({ x: e.x - 22, y: ey, kind: 'energy', t: 0, life: 30 });
    if (convoy) {
      // escorts scatter into regular tanks; end the event
      for (const s of convoy.slots) if (s.tank && s.tank.hp > 0) s.tank.convoyEscort = false;
      convoy = null;
    }
  } else if (e.type === 'emplacement') {
    // breach the gate: drop the blast door, keep the wall
    const g = ironGate;
    if (g) { g.open = true; g.breachT = 1.5; structures = structures.filter(s => !(s.gate === g && s.door)); }
    banner('GATE BREACHED', '#ffd23e', 2.6);
    SFX.bigExplode(); addShake(8);
    // chain explosions across the wall
    const ey = e.y;
    for (let i = 0; i < 9; i++) explosion(e.x + Math.random() * 22 - 4, ey + Math.random() * 220 - 110, true);
    // guaranteed Tier-3 reward in the breach (E-Tank, counts toward 100%)
    pickups.push({ x: e.x - 34, y: ey - 6, kind: 'etank', t: 0, life: Infinity });
    pickups.push({ x: e.x - 34, y: ey + 14, kind: 'energy', t: 0, life: 30 });
    emplacement = null;
  } else if (e.type === 'commtower') {
    SFX.commDown();
    banner('SIGNAL LOST', '#ff8a2a', 2.0);
    addShake(5);
    structures = structures.filter(s => s.owner !== e);
    decals.push({ x: e.x, y: e.y, r: 12, t: 45, max: 45 });
    // a radar ring collapsing inward
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, r = e.influence * 0.5;
      particles.push({ x: e.x + Math.cos(a) * r, y: e.y - 10 + Math.sin(a) * r, vx: -Math.cos(a) * 130, vy: -Math.sin(a) * 130, life: 0.5, max: 0.5, color: '#ff8a2a', size: 2 });
    }
    // the coordinated camp goes dormant for a few seconds
    for (const o of enemies) {
      if (o === e || o.type === 'commtower') continue;
      if (Math.hypot(o.x - e.x, o.y - e.y) < e.influence) {
        o.alerted = false;
        o.dormant = 3;
        if (o.type === 'turret') { o.phase = 'down'; o.hidden = true; o.phT = 3; }
      }
    }
  } else if (e.type === 'depot') {
    SFX.depotCrack();
    addShake(3);
    structures = structures.filter(s => s.owner !== e); // wreck is now passable
    decals.push({ x: e.x, y: e.y, r: 12, t: 40, max: 40 });
    // wood/metal debris
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 90;
      particles.push({ x: e.x, y: e.y - 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.4 + Math.random() * 0.4, max: 0.8, color: ['#9a6a3a', '#3a2a14', '#7a828c'][Math.floor(Math.random() * 3)], size: 1 + Math.floor(Math.random() * 2), fric: 0.9 });
    }
    // scatter the cache (weighted to weapon-energy; NO random 1UP)
    if (e.armory) {
      pickups.push({ x: e.x, y: e.y - 4, kind: 'etank', t: 0, life: Infinity }); // major reward, counts toward 100%
      for (let i = 0; i < 3; i++) pickups.push({ x: e.x + Math.random() * 28 - 14, y: e.y + Math.random() * 20 - 6, kind: 'energy', t: 0, life: 30 });
      for (let i = 0; i < 2; i++) pickups.push({ x: e.x + Math.random() * 28 - 14, y: e.y + Math.random() * 20 - 6, kind: 'health', t: 0, life: 30 });
      banner('ARMORY CRACKED!', '#ffd23e', 1.8);
    } else {
      const n = 3 + Math.floor(Math.random() * 3); // 3-5
      for (let i = 0; i < n; i++) {
        const kind = Math.random() < 0.7 ? 'energy' : 'health';
        pickups.push({ x: e.x + Math.random() * 28 - 14, y: e.y + Math.random() * 20 - 6, kind, t: 0, life: 30 });
      }
    }
  } else if (e.type === 'pylon') {
    SFX.pylonZap();
    spark(e.x, e.y - 12, '#54e0ff', 12, 90);
    const g = e.gate;
    if (g && !g.open) {
      const alive = g.pylons.filter(p => p.hp > 0).length; // e is already hp<=0
      g.power = alive / g.pylons.length;
      if (alive === 0) {
        g.open = true; g.collapseT = 0.6;
        structures = structures.filter(s => s.gate !== g); // drop the field
        SFX.portal(); SFX.bigExplode();
        addShake(6);
        banner('POWER DOWN', '#b7f3ff', 2.0);
      }
    }
  } else if (e.type === 'boss') {
    bossDying = 2.2;
    AudioSys.stopMusic();
    finaleArmed = isHundredPercent(); // 100%? the true finale awakens instead of the normal ending
  } else if (e.type === 'omega') {
    startOmegaDeath();
  } else if (e.type === 'warden') {
    pods.push({ x: e.x, y: e.y, id: 'laser', t: 0 });
    pickups.push({ x: e.x + 20, y: e.y, kind: 'health', t: 0, life: 20 });
    banner('BRIDGE WARDEN DESTROYED!', '#52ff7a', 2.2);
    SFX.bigExplode();
  } else if (e.elite || Math.random() < 0.38 * D().drop) {
    // elites guarantee a minor pickup (per the Reward Economy)
    const kind = Math.random() < 0.42 ? 'health' : 'energy';
    pickups.push({ x: e.x, y: e.y, kind, t: 0, life: 12 });
  }
}

// ============================================================
// INPUT DISPATCH
// ============================================================
function keyPressed(k) {
  if (k === 'm') { AudioSys.toggleMute(); return; }

  // menu navigation
  if (activeMenu) {
    if (k === 'arrowup' || k === 'w') menuMoveSel(-1);
    else if (k === 'arrowdown' || k === 's') menuMoveSel(1);
    else if (k === 'arrowleft' || k === 'a') menuAdjust(-1);
    else if (k === 'arrowright' || k === 'd') menuAdjust(1);
    else if (k === 'enter' || k === ' ') menuActivate();
    else if (k === 'escape' && activeMenu.onBack) activeMenu.onBack();
    else if (k === 'p' && paused && !optionsOverlay) { paused = false; activeMenu = null; }
    return;
  }

  if (state === 'howto') {
    if (k === 'enter' || k === 'escape' || k === ' ') {
      SFX.menuBack();
      state = 'title'; openTitleMenu();
    }
    return;
  }
  if (state === 'brief') {
    if (k === 'enter' || k === ' ') {
      if (briefChars < briefTotalChars()) briefChars = briefTotalChars();
      else { SFX.menuSelect(); newGame(); }
    } else if (k === 'escape') { SFX.menuBack(); state = 'title'; openTitleMenu(); }
    return;
  }
  if (state === 'over') {
    if (k === 'enter' && continues > 0) {
      continues--;
      lives = D().lives;
      respawn();
      state = 'play';
      SFX.menuSelect();
      AudioSys.playSong('field');
    } else if (k === 'escape') quitToTitle();
    return;
  }
  if (state === 'win') {
    if (k === 'enter' || k === ' ') {
      if (winPhase === 'tally') { winPhase = 'credits'; creditsY = VH + 10; AudioSys.playSong('title'); SFX.menuSelect(); }
      else quitToTitle();
    } else if (k === 'escape') quitToTitle();
    return;
  }
  if (state !== 'play') return;

  // gameplay keys
  if (k === 'p' || k === 'escape') {
    paused = true;
    openPauseMenu();
    SFX.menuSelect();
    return;
  }
  if (k === 'shift') { tryDash(); return; }
  if (k === 'tab') { showMap = !showMap; SFX.menuMove(); return; }
  const idx = parseInt(k, 10) - 1;
  if (idx >= 0 && idx < player.weapons.length && idx !== player.cur) {
    player.cur = idx; player.chargeT = 0; SFX.switchWeapon();
  }
  if (k === 'q') { player.cur = (player.cur + player.weapons.length - 1) % player.weapons.length; player.chargeT = 0; SFX.switchWeapon(); }
  if (k === 'e') { player.cur = (player.cur + 1) % player.weapons.length; player.chargeT = 0; SFX.switchWeapon(); }
}

function mousePressed() {
  if (activeMenu) { menuClick(); return; }
  if (state === 'howto') { SFX.menuBack(); state = 'title'; openTitleMenu(); return; }
  if (state === 'brief') {
    if (briefChars < briefTotalChars()) briefChars = briefTotalChars();
    else { SFX.menuSelect(); newGame(); }
    return;
  }
  if (state === 'win') {
    if (winPhase === 'tally') { winPhase = 'credits'; creditsY = VH + 10; AudioSys.playSong('title'); SFX.menuSelect(); }
    else quitToTitle();
    return;
  }
  // play: handled via mouseDown autofire
}

// ============================================================
// UPDATE
// ============================================================
function update(dt) {
  gameT += dt;
  guideBlink += dt;
  if (FRONT_STATES.includes(state)) {
    titleT += dt;
    if (state === 'brief') {
      const total = briefTotalChars();
      if (briefChars < total) {
        briefChars = Math.min(total, briefChars + 32 * dt);
        briefBlip -= dt;
        if (briefBlip <= 0) { SFX.type(); briefBlip = 0.05; }
      }
    }
    return;
  }
  if (state === 'over') {
    contT -= dt;
    if (contT <= 0 && contCount > 0) {
      contCount--;
      contT = 1;
      SFX.continueBeep(contCount === 0);
      if (contCount === 0 && continues <= 0) quitToTitle();
      else if (contCount === 0) quitToTitle();
    }
    return;
  }
  if (state === 'win') {
    tallyT += dt;
    if (winPhase === 'credits') {
      creditsY -= 22 * dt;
      if (creditsY < -CREDIT_LINES.length * 14 - (trueEnding ? 90 : 40)) quitToTitle();
    }
    return;
  }
  if (state !== 'play' || paused) return;
  if (freezeT > 0) { freezeT -= dt; return; }
  playTime += dt;

  // ----- player -----
  if (!player.dead) {
    player.dashCD -= dt;
    let mx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    let my = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
    if (finale && finale.lockPlayer) { mx = 0; my = 0; player.dashT = 0; } // frozen during the finale cutscene
    if (player.dashT > 0) {
      player.dashT -= dt;
      moveBody(player, player.dashDX * 440 * dt, player.dashDY * 440 * dt);
      player.animT += dt * 2;
      player.moving = true;
      player.vx = player.dashDX * player.speed; player.vy = player.dashDY * player.speed;
      ghosts.push({ x: player.x, y: player.y, face: player.face, fi: Math.floor(player.animT * 9) % 4, life: 0.22, max: 0.22 });
    } else {
      if (mx && my) { mx *= 0.7071; my *= 0.7071; }
      player.moving = !!(mx || my);
      if (player.moving) {
        moveBody(player, mx * player.speed * dt, my * player.speed * dt);
        player.animT += dt;
        player.vx = mx * player.speed; player.vy = my * player.speed;
      } else { player.animT = 0; player.vx = 0; player.vy = 0; }
    }

    const adx = mouseX + camX - player.x, ady = mouseY + camY - player.y;
    player.face = Math.abs(adx) > Math.abs(ady) ? (adx > 0 ? 'right' : 'left') : (ady > 0 ? 'down' : 'up');

    player.cooldown -= dt;
    player.invuln -= dt;
    player.flashT -= dt;

    const holding = (mouseDown || keys[' ']) && !(finale && finale.lockPlayer);
    if (holding) fireWeapon();
    // buster charge (builds while firing, releases on letting go)
    const w = player.weapons[player.cur];
    if (holding && w.id === 'buster') {
      player.prevCharge = player.chargeT;
      player.chargeT += dt;
      const pl = chargeLevel(player.prevCharge), nl = chargeLevel(player.chargeT);
      if (nl > pl) { if (nl === 2) SFX.chargeFull(); else SFX.chargeTick(nl); }
      if (chargeLevel(player.chargeT) > 0 && Math.random() < 0.4) {
        const a = Math.random() * Math.PI * 2, d = 14 + Math.random() * 8;
        const m = muzzleOf();
        particles.push({ x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d, vx: -Math.cos(a) * 60, vy: -Math.sin(a) * 60, life: 0.2, max: 0.2, color: chargeLevel(player.chargeT) === 2 ? '#ffffff' : '#ffe34a', size: 1 });
      }
    } else if (player.chargeT > 0) {
      releaseCharge();
    }

    // low HP alarm
    if (player.hp <= 6) {
      lowHpT -= dt;
      if (lowHpT <= 0) { SFX.lowHp(); lowHpT = 1.1; }
    }

    // portals
    player.portalCD = Math.max(0, player.portalCD - dt);
    for (const p of portals) {
      if (Math.random() < dt * 4) {
        const a = Math.random() * Math.PI * 2;
        particles.push({ x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16, vx: -Math.cos(a) * 40, vy: -Math.sin(a) * 40, life: 0.35, max: 0.35, color: p.color, size: 1 });
      }
      if (player.portalCD <= 0 && Math.hypot(player.x - p.x, player.y - p.y) < 10) {
        teleport(p);
        break;
      }
    }

    if (zone.id === 'field') {
      // fork signpost: announce the branch once, as the player approaches it
      if (!forkSignSeen && player.x > (FORK_X - 4) * TILE) {
        forkSignSeen = true;
        banner('THE PATH FORKS', '#ffe34a', 2.2);
        banner2 = { text: 'HIGH ROAD = ROCKY, A PRIZE    LOW ROAD = LOOT, DANGER', t: 3.2 };
      }
      // checkpoints — only the branch you're actually on triggers (ry = its road's row)
      for (const f of flags) {
        if (!f.on && player.x > f.x && Math.abs(player.y - f.ry * TILE) < 7 * TILE) {
          f.on = true;
          respawnPt = { x: f.tx * TILE + 12, y: f.ry * TILE + 12 };
          banner('CHECKPOINT', '#52ff7a', 1.6);
          SFX.checkpoint();
        }
      }
      // boss trigger: must actually be inside the arena
      if (!bossTriggered && player.x > (ARENA_X + 2) * TILE &&
          Math.abs(player.y - pathY[ARENA_X] * TILE) < 8 * TILE) spawnBoss();
    }
  } else {
    player.deathT -= dt;
    if (player.deathT <= 0) {
      lives--;
      if (lives > 0) {
        respawn();
        banner('READY!', '#ffe34a', 1.2);
      } else {
        saveHiscore();
        state = 'over';
        contCount = 9; contT = 1;
        AudioSys.stopMusic();
        SFX.gameOverSting();
      }
    }
  }

  // ----- the Convoy set-piece (trigger + formation movement) -----
  if (zone.id === 'field' && !convoyTriggered && !player.dead &&
      player.x > 86 * TILE && player.x < 92 * TILE) {
    convoyTriggered = true;
    spawnConvoy();
  }
  updateConvoy(dt);
  if (zone.id === 'field') {
    updateMines(dt); updateFences(dt); updateFires(dt); updateWeather(dt); updateOutposts(dt);
    if (cover.length) {
      for (const c of cover) if (c.hitFlash > 0) c.hitFlash -= dt;
      if (cover.some(c => c.dead)) cover = cover.filter(c => !c.dead);
    }
  }

  // ----- the Airstrike Gunship (warm-up mini-boss before the arena) -----
  if (zone.id === 'field' && !gunshipTriggered && !bossTriggered && !player.dead &&
      player.x > 132 * TILE) {
    gunshipTriggered = true;
    spawnGunship();
  }

  // ----- the secret Omega Prime finale (red alert / cataclysm / superboss / death) -----
  if (zone.id === 'field') updateFinale(dt);

  // ----- enemies -----
  for (const e of enemies) {
    if (e.hp <= 0) continue;
    if (e === boss) updateBoss(e, dt);
    else if (e === omega) updateOmega(e, dt);
    else updateEnemy(e, dt);
  }
  enemies = enemies.filter(e => e.hp > 0);

  // ----- boss death sequence -----
  if (bossDying > 0) {
    bossDying -= dt;
    if (Math.random() < 0.3 && boss) {
      explosion(boss.x + Math.random() * 60 - 30, boss.y + Math.random() * 50 - 25, Math.random() < 0.4);
      SFX.explode();
    }
    if (bossDying <= 0) {
      boss = null;
      if (finaleArmed) { startFinale(); }      // 100% — suppress the normal ending, awaken Omega Prime
      else { SFX.victory(); winTimer = 1.6; }
    }
  }
  if (winTimer > 0) {
    winTimer -= dt;
    if (winTimer <= 0) {
      saveHiscore();
      state = 'win';
      winPhase = 'tally'; tallyT = 0;
    }
  }

  // ----- combo decay -----
  comboT -= dt;
  if (comboT <= 0) comboN = 0;

  // ----- player bullets -----
  for (const b of pBullets) {
    b.life -= dt;
    if (b.kind === 'pbeam') {
      // energy lance: extends fast, stops at walls, slices everything on the line
      b.len = Math.min(b.maxLen, b.len + 1700 * dt);
      const tipX = b.x + Math.cos(b.a) * b.len, tipY = b.y + Math.sin(b.a) * b.len;
      if (isWall(tipX, tipY)) b.maxLen = b.len;
      for (const e of enemies) {
        if (e.hp <= 0 || b.hit.has(e)) continue;
        const ex = e.x - b.x, ey = (e.y - (e.fly ? 12 : 0)) - b.y;
        const proj = ex * Math.cos(b.a) + ey * Math.sin(b.a);
        if (proj < 0 || proj > b.len) continue;
        const perp = Math.abs(-Math.sin(b.a) * ex + Math.cos(b.a) * ey);
        if (perp < e.r + 4) {
          damageEnemy(e, b.dmg, e.x, e.y - (e.fly ? 12 : 0));
          b.hit.add(e);
        }
      }
      continue;
    }
    if (b.kind === 'missile') {
      let best = null, bd = 240;
      for (const e of enemies) {
        if (e.hp <= 0 || (e.type === 'turret' && e.hidden)) continue;
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < bd) { bd = d; best = e; }
      }
      let sp = Math.min(340, Math.hypot(b.vx, b.vy) + 420 * dt);
      let a = Math.atan2(b.vy, b.vx);
      if (best) {
        const want = Math.atan2(best.y - b.y, best.x - b.x);
        let da = want - a;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        a += Math.max(-4.2 * dt, Math.min(4.2 * dt, da));
      }
      b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
      if (Math.random() < 0.5) particles.push({ x: b.x, y: b.y, vx: -b.vx * 0.1, vy: -b.vy * 0.1, life: 0.2, max: 0.2, color: '#ffd23e', size: 1 });
      b.x += b.vx * dt; b.y += b.vy * dt;
    } else if (b.kind === 'wave') {
      b.dist += 220 * dt;
      b.phase += 9 * dt;
      const px = -b.dy, py = b.dx;
      const off = Math.sin(b.phase) * 22;
      b.x = b.bx + b.dx * b.dist + px * off;
      b.y = b.by + b.dy * b.dist + py * off;
    } else {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.kind === 'charge' && Math.random() < 0.6) {
        particles.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.15, max: 0.15, color: b.lvl === 2 ? '#fff7b0' : '#ffe34a', size: 1 });
      }
    }
    if (!b.ignoreTiles && b.kind !== 'wave' && isWall(b.x, b.y)) {
      spark(b.x, b.y, '#9aa6b2', 3, 50);
      b.life = 0;
      continue;
    }
    if (coverBlock(b.x, b.y, b.dmg)) { b.life = 0; continue; } // shots stop at intact cover
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      if (b.pierce && b.hit && b.hit.has(e)) continue;
      const dd = Math.hypot(e.x - b.x, (e.y - (e.fly ? 12 : 0)) - b.y);
      if (dd < e.r + b.r) {
        // frontal shield deflects non-piercing pellets (beams + pierce bypass)
        if (!b.pierce && hitIsBlocked(e, b.x, b.y)) {
          spark(b.x, b.y, '#9adcff', 4, 80);
          SFX.clink();
          e.shieldFlash = 0.12;
          e.awake = true;
          b.life = 0;
          break;
        }
        damageEnemy(e, b.dmg, b.x, b.y);
        if (b.kind === 'missile') { explosion(b.x, b.y, false); }
        if (b.pierce) { b.hit.add(e); }
        else { b.life = 0; break; }
      }
    }
  }
  pBullets = pBullets.filter(b => b.life > 0);

  // ----- enemy bullets -----
  for (const b of eBullets) {
    b.life -= dt;
    if (b.mortar) {
      b.mt += dt;
      const p = Math.min(1, b.mt / b.dur);
      b.x = b.sx + (b.tx - b.sx) * p;
      b.y = b.sy + (b.ty - b.sy) * p;
      b.z = Math.sin(p * Math.PI) * b.arc; // rises then falls
      if (p >= 1) {
        explosion(b.tx, b.ty, false);
        SFX.explode();
        addShake(2);
        if (!player.dead && player.invuln <= 0 &&
            Math.hypot(player.x - b.tx, (player.y - 6) - b.ty) < b.aoe) hurtPlayer(b.dmg);
        b.life = 0;
      }
      continue; // arcs over walls; resolves only on landing
    }
    if (b.seek && !player.dead) {
      const want = Math.atan2(player.y - b.y, player.x - b.x);
      let a = Math.atan2(b.vy, b.vx);
      let da = want - a;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      a += Math.max(-b.seek * dt, Math.min(b.seek * dt, da));
      const sp = Math.min(200, Math.hypot(b.vx, b.vy) + 160 * dt);
      b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (isWall(b.x, b.y)) { spark(b.x, b.y, '#9aa6b2', 2, 40); b.life = 0; continue; }
    if (coverBlock(b.x, b.y, b.dmg)) { b.life = 0; continue; } // enemy shots stop at cover too
    if (!player.dead && player.invuln <= 0) {
      if (Math.hypot(player.x - b.x, (player.y - 6) - b.y) < player.r + b.r) {
        hurtPlayer(b.dmg);
        if (b.shell) explosion(b.x, b.y, false);
        b.life = 0;
      }
    }
  }
  eBullets = eBullets.filter(b => b.life > 0);

  // ----- beams -----
  for (const bm of beams) {
    if (bm.delay > 0) { bm.delay -= dt; continue; }
    if (bm.warn > 0) { bm.warn -= dt; continue; }
    bm.fire -= dt;
    if (!player.dead && player.invuln <= 0) {
      const x2 = bm.x + Math.cos(bm.a) * bm.len, y2 = bm.y + Math.sin(bm.a) * bm.len;
      const px = player.x - bm.x, py = (player.y - 6) - bm.y;
      const lx = x2 - bm.x, ly = y2 - bm.y;
      const tt = Math.max(0, Math.min(1, (px * lx + py * ly) / (lx * lx + ly * ly)));
      const ddx = px - lx * tt, ddy = py - ly * tt;
      if (Math.hypot(ddx, ddy) < 7) hurtPlayer(bm.dmg);
    }
  }
  beams = beams.filter(bm => bm.delay > 0 || bm.warn > 0 || bm.fire > 0);

  // ----- pickups & pods -----
  for (const p of pickups) {
    p.t += dt;
    if (p.life !== Infinity) p.life -= dt;
    const d = Math.hypot(player.x - p.x, player.y - p.y);
    if (d < 50 && !player.dead && p.kind !== 'upgrade') { p.x += (player.x - p.x) * 4 * dt; p.y += (player.y - p.y) * 4 * dt; }
    if (d < (p.kind === 'upgrade' ? 14 : 12) && !player.dead) {
      if (p.kind === 'health') {
        player.hp = Math.min(player.hpMax, player.hp + 6);
        addFloat(player.x, player.y - 18, '+HP', '#ff6a6a');
        SFX.pickup();
      } else if (p.kind === 'energy') {
        let w = player.weapons[player.cur];
        if (w.ammo === Infinity) {
          let cand = null;
          for (const ww of player.weapons) {
            if (ww.ammo === Infinity) continue;
            if (!cand || ww.ammo / ww.ammoMax < cand.ammo / cand.ammoMax) cand = ww;
          }
          w = cand;
        }
        if (w) { w.ammo = Math.min(w.ammoMax, w.ammo + 10); addFloat(player.x, player.y - 18, '+ENERGY', '#54e0ff'); }
        else { score += 50; addFloat(player.x, player.y - 18, '+50', '#ffe34a'); }
        SFX.pickup();
      } else if (p.kind === 'life') {
        lives++;
        addFloat(player.x, player.y - 18, '1UP!', '#52ff7a');
        banner('EXTRA LIFE!', '#52ff7a', 1.6);
        SFX.oneUp();
      } else if (p.kind === 'etank') {
        player.hp = player.hpMax;
        for (const ww of player.weapons) { if (ww.ammo !== Infinity) ww.ammo = Math.min(ww.ammoMax, ww.ammo + Math.ceil(ww.ammoMax / 2)); }
        addFloat(player.x, player.y - 18, 'FULL RESTORE!', '#ff6a6a');
        SFX.oneUp();
      } else if (p.kind === 'upgrade') {
        player.upgrades[p.up] = true;
        const ud = UPGRADES[p.up];
        banner(ud.name + ' UPGRADE!', ud.color, 2.6);
        banner2 = { text: 'PERMANENT POWER INSTALLED', t: 2.6 };
        SFX.weaponGet();
        spark(player.x, player.y - 6, ud.color, 22, 120);
        addShake(3);
      }
      p.life = 0;
    }
  }
  pickups = pickups.filter(p => p.life > 0);

  for (const p of pods) {
    p.t += dt;
    if (Math.hypot(player.x - p.x, player.y - p.y) < 14 && !player.dead) {
      giveWeapon(p.id);
      p.got = true;
    }
  }
  pods = pods.filter(p => !p.got);

  // ----- particles, ghosts, floats, decals, banners -----
  for (const p of particles) {
    p.life -= dt;
    if (p.fric) { p.vx *= Math.pow(p.fric, dt * 60); p.vy *= Math.pow(p.fric, dt * 60); }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  particles = particles.filter(p => p.life > 0);
  for (const g of ghosts) g.life -= dt;
  ghosts = ghosts.filter(g => g.life > 0);
  for (const f of floats) { f.life -= dt; f.y -= 24 * dt; }
  floats = floats.filter(f => f.life > 0);
  for (const d of decals) d.t -= dt;
  decals = decals.filter(d => d.t > 0);
  for (const g of gates) if (g.collapseT > 0) g.collapseT -= dt;
  if (ironGate && ironGate.breachT > 0) ironGate.breachT -= dt;
  for (const b of banners) b.t -= dt;
  banners = banners.filter(b => b.t > 0);
  if (banner2) { banner2.t -= dt; if (banner2.t <= 0) banner2 = null; }
  hurtFlash = Math.max(0, hurtFlash - dt);

  // ----- birds -----
  for (const b of birds) {
    b.t += dt;
    if (b.state === 'idle') {
      if (!player.dead && Math.hypot(player.x - b.x, player.y - b.y) < 70) scareBird(b);
    } else {
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.vy -= 6 * dt;
      if (b.t > 2.5) b.gone = true;
    }
  }
  birds = birds.filter(b => !b.gone);

  // ----- clouds -----
  for (const c of clouds) {
    c.x += c.vx * dt;
    if (c.x - c.s > MAPW * TILE) c.x = -c.s;
  }

  // keep the active zone's collections in sync (filters reassign the globals)
  zone.enemies = enemies; zone.pickups = pickups; zone.pods = pods;
  zone.decals = decals; zone.birds = birds;

  // ----- camera -----
  const lerp = 1 - Math.pow(0.001, dt);
  camX += (player.x - VW / 2 - camX) * lerp;
  camY += (player.y - VH / 2 - camY) * lerp;
  camX = Math.max(0, Math.min(mapW * TILE - VW, camX));
  camY = Math.max(0, Math.min(mapH * TILE - VH, camY));
  shake = Math.max(0, shake - 18 * dt);
}

// ============================================================
// WORLD DRAW
// ============================================================
function drawWorld() {
  ctx.save();
  const shx = shake > 0 ? (Math.random() * 2 - 1) * shake : 0;
  const shy = shake > 0 ? (Math.random() * 2 - 1) * shake : 0;
  ctx.translate(Math.round(-camX + shx), Math.round(-camY + shy));

  // tiles
  const waterF = Math.floor(gameT * 2.4) % 2;
  const fieldZone = zone.id === 'field';
  const x0 = Math.max(0, Math.floor(camX / TILE)), x1 = Math.min(mapW - 1, Math.ceil((camX + VW) / TILE));
  const y0 = Math.max(0, Math.floor(camY / TILE)), y1 = Math.min(mapH - 1, Math.ceil((camY + VH) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = map[ty][tx];
      let variants;
      if (t >= T_DFLOOR) {
        const ts = zone.tileset;
        variants = t === T_DFLOOR ? ts.floor : t === T_DDECOR ? ts.decor :
                   t === T_DWALL ? ts.wall : (waterF ? ts.liq1 : ts.liq0);
      } else {
        let key = TILE_KEY[t];
        if (t === T_WATER) key = waterF ? 'water1' : 'water0';
        variants = TILES[key];
      }
      const v = variants[(tx * 7 + ty * 13) % variants.length];
      ctx.drawImage(v, tx * TILE, ty * TILE);
      // charred ground left behind by burnt-out fire
      if (fieldZone && scorched.size && scorched.has(ty * MAPW + tx)) {
        ctx.globalAlpha = 0.42; ctx.fillStyle = '#15110b';
        ctx.fillRect(tx * TILE + 1, ty * TILE + 1, TILE - 2, TILE - 2);
        ctx.globalAlpha = 1;
      }
    }
  }

  // scorch decals
  for (const d of decals) {
    ctx.globalAlpha = Math.min(0.35, (d.t / d.max) * 0.35);
    ctx.fillStyle = '#14110c';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, d.r, d.r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // burning-field flames (ground-level; entities draw on top)
  if (fieldZone && fires.size) {
    for (const f of fires.values()) {
      if (f.x < camX - 12 || f.x > camX + VW + 12 || f.y < camY - 24 || f.y > camY + VH + 12) continue;
      drawFire(f);
    }
  }

  // cloud shadows
  for (const c of clouds) {
    if (c.x + c.s < camX || c.x - c.s > camX + VW) continue;
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = '#06140a';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.s, c.s * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + c.s * 0.5, c.y + c.s * 0.15, c.s * 0.6, c.s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // checkpoint flags
  if (zone.id === 'field') {
    for (const f of flags) {
      const spr = f.on ? Sprites.flag.on[Math.floor(gameT * 4) % 2] : Sprites.flag.off;
      ctx.drawImage(spr, Math.round(f.x - 2), Math.round(f.y - 14));
    }
    drawSignpost();
  }

  // black hole portals
  let pIdx = 0;
  for (const p of portals) {
    pIdx++;
    const pt = gameT * 2.5 + pIdx * 2.1;
    ctx.globalAlpha = 0.18 + Math.sin(pt * 2) * 0.08;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#04040a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + k * 2.5, pt + k * 2.1, pt + k * 2.1 + 1.6);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    const sa = pt * 1.7;
    ctx.fillRect(Math.round(p.x + Math.cos(sa) * 11), Math.round(p.y + Math.sin(sa) * 11), 1, 1);
    ctx.fillRect(Math.round(p.x + Math.cos(sa + 2.5) * 14), Math.round(p.y + Math.sin(sa + 2.5) * 14), 1, 1);
  }

  // pods
  for (const p of pods) {
    const bob = Math.sin(p.t * 3) * 2;
    const spr = podSprites[p.id];
    ctx.drawImage(spr, Math.round(p.x - spr.width / 2), Math.round(p.y - spr.height + 4 + bob * 0.3));
    const def = WEAPONS.find(w => w.id === p.id);
    ctx.globalAlpha = 0.25 + Math.sin(p.t * 4) * 0.15;
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 8 + bob * 0.3, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // pickups
  for (const p of pickups) {
    if (p.life !== Infinity && p.life < 3 && Math.floor(p.life * 8) % 2 === 0) continue;
    if (p.kind === 'upgrade') {
      const ud = UPGRADES[p.up];
      const spr = upgradePods[p.up];
      const bob = Math.sin(p.t * 3) * 2;
      ctx.globalAlpha = 0.3 + Math.sin(p.t * 5) * 0.18;
      ctx.fillStyle = ud.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6, 11 + Math.sin(p.t * 5) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.drawImage(spr, Math.round(p.x - spr.width / 2), Math.round(p.y - spr.height + 6 + bob * 0.4));
      continue;
    }
    let spr;
    if (p.kind === 'health') spr = Sprites.health[0];
    else if (p.kind === 'energy') spr = Sprites.energy[Math.floor(p.t * 6) % 2];
    else if (p.kind === 'life') spr = Sprites.oneup;
    else spr = Sprites.etank;
    ctx.drawImage(spr, Math.round(p.x - spr.width / 2), Math.round(p.y - spr.height / 2 + Math.sin(p.t * 4)));
  }

  // birds
  for (const b of birds) {
    const set = b.state === 'idle' ? Sprites.bird.idle : Sprites.bird.fly;
    const spr = set[Math.floor(b.t * (b.state === 'idle' ? 2 : 10)) % 2];
    if (b.vx < 0) {
      ctx.save();
      ctx.translate(Math.round(b.x), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(spr, -3, Math.round(b.y - 5));
      ctx.restore();
    } else {
      ctx.drawImage(spr, Math.round(b.x - 3), Math.round(b.y - 5));
    }
  }

  // shadows
  for (const e of enemies) {
    if (e.type === 'turret' || e.type === 'foundry' || e.type === 'depot' || e.type === 'commtower' || e.type === 'emplacement' || e.type === 'gunship' || e.type === 'crawler' || e.type === 'omega') continue;
    drawShadow(e.x, e.y, e.r);
  }
  if (!player.dead) drawShadow(player.x, player.y, 6);

  // proximity mines (ground level, under entities)
  if (zone.id === 'field') for (const m of mines) drawMine(m);

  // dash ghosts
  for (const g of ghosts) {
    const frames = Sprites.player[g.face];
    const f = frames[g.fi];
    ctx.globalAlpha = (g.life / g.max) * 0.4;
    ctx.drawImage(f, Math.round(g.x - f.width / 2), Math.round(g.y - f.height + 3));
    ctx.globalAlpha = 1;
  }

  // entities y-sorted
  const drawList = [];
  for (const e of enemies) drawList.push({ y: e.y, fn: () => { drawEnemy(e); if (e.elite) drawEliteMarker(e); } });
  if (zone.id === 'field') for (const c of cover) drawList.push({ y: c.y, fn: () => drawCover(c) });
  if (zone.id === 'field') for (const o of outposts) drawList.push({ y: o.y, fn: () => drawOutpost(o) });
  if (!player.dead) drawList.push({ y: player.y, fn: drawPlayer });
  drawList.sort((a, b) => a.y - b.y);
  for (const d of drawList) d.fn();

  // force-field gates (energy walls) + destroyed-pylon husks
  drawFields();
  // the Iron Gate fortress wall + blast door
  drawIronGate();
  // the Airstrike Gunship (drawn overhead, on top of ground entities)
  drawGunship();
  // laser fences (overlay)
  if (zone.id === 'field') for (const f of fences) drawFence(f);
  // Omega Prime ground-pound shockwaves
  if (zone.id === 'field' && shockwaves.length) drawShockwaves();

  // repair-drone tethers (so you learn to kill the medic first)
  for (const e of enemies) {
    if (e.type === 'medic' && e.target && e.target.hp > 0) {
      ctx.globalAlpha = 0.3 + Math.sin(gameT * 12) * 0.18;
      ctx.strokeStyle = '#52ff7a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - 8);
      ctx.lineTo(e.target.x, e.target.y - 6);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  // tripod aim warnings
  for (const e of enemies) {
    if (e.type === 'tripod' && e.lstate === 'aim') {
      ctx.globalAlpha = 0.3 + Math.sin(gameT * 30) * 0.15;
      ctx.strokeStyle = e.beamColor || '#ff4a2a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - 16);
      ctx.lineTo(e.x + Math.cos(e.lA) * 280, e.y - 16 + Math.sin(e.lA) * 280);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  // beams
  for (const bm of beams) {
    if (bm.delay > 0) continue;
    const x2 = bm.x + Math.cos(bm.a) * bm.len, y2 = bm.y + Math.sin(bm.a) * bm.len;
    if (bm.warn > 0) {
      ctx.globalAlpha = 0.35 + Math.sin(gameT * 30) * 0.15;
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bm.x, bm.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = bm.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bm.x, bm.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // bullets
  for (const b of pBullets) drawPBullet(b);
  for (const b of eBullets) {
    if (b.mortar) {
      const p = Math.min(1, b.mt / b.dur);
      // landing telegraph: a fixed target ring with a fill that closes as the shell drops
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = '#ff4a2a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(b.tx, b.ty, b.aoe, b.aoe * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.18 + p * 0.32;
      ctx.fillStyle = '#ff4a2a';
      ctx.beginPath();
      ctx.ellipse(b.tx, b.ty, b.aoe * p, b.aoe * 0.5 * p, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // the shell itself, lofted by its fake height
      const sy = b.y - b.z;
      ctx.fillStyle = '#5c6873';
      ctx.beginPath();
      ctx.arc(b.x, sy, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, sy, b.r - 1, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x - 1, b.y - 1, 1, 1);
  }

  // particles
  for (const p of particles) {
    if (p.flash) {
      ctx.globalAlpha = p.life / p.max;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - p.life / p.max + 0.4), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.5));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      ctx.globalAlpha = 1;
    }
  }

  // floats
  for (const f of floats) {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    drawText(f.text, Math.round(f.x), Math.round(f.y), f.color, 1, 'center');
    ctx.globalAlpha = 1;
  }

  // survivor outpost speech bubbles (topmost world element, readable)
  if (zone.id === 'field') drawOutpostBoxes();

  ctx.restore();

  // dungeon atmosphere tint
  if (zone.tint) {
    ctx.fillStyle = zone.tint;
    ctx.fillRect(0, 0, VW, VH);
  }

  // dynamic field weather (rain / storm / lightning) — screen-space, under the hurt flash
  if (zone.id === 'field') drawWeather();
  // secret-finale red-alert / cataclysm wash
  drawFinaleOverlay();

  // hurt vignette
  if (hurtFlash > 0) {
    ctx.globalAlpha = hurtFlash * 0.8;
    ctx.strokeStyle = '#c01818';
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 0, VW, VH);
    ctx.globalAlpha = 1;
  }
}

function drawShadow(x, y, r) {
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(x, y + 1, r + 2, (r + 2) * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawPlayer() {
  if (player.dead) return;
  if (player.invuln > 0 && player.dashT <= 0 && Math.floor(gameT * 16) % 2 === 0) return;
  const frames = Sprites.player[player.face];
  const f = player.moving ? frames[Math.floor(player.animT * 9) % 4] : frames[0];
  ctx.drawImage(f, Math.round(player.x - f.width / 2), Math.round(player.y - f.height + 3));

  const m = muzzleOf();
  const w = player.weapons[player.cur];
  ctx.save();
  ctx.translate(player.x, player.y - 6);
  ctx.rotate(m.a);
  ctx.fillStyle = '#2c3338';
  ctx.fillRect(2, -1, 9, 3);
  ctx.fillStyle = '#5c6873';
  ctx.fillRect(2, -1, 9, 1);
  ctx.fillStyle = w.color;
  ctx.fillRect(9, -1, 2, 3);
  ctx.restore();

  // charge glow
  const cl = chargeLevel(player.chargeT);
  if (cl > 0) {
    const pulse = 3 + Math.sin(gameT * 18) * 1.5 + cl * 2;
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = cl === 2 ? '#ffffff' : '#ffe34a';
    ctx.beginPath();
    ctx.arc(m.x, m.y, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (player.flashT > 0) {
    const fs = Sprites.flash[Math.floor(gameT * 30) % 2];
    ctx.drawImage(fs, Math.round(m.x - 2), Math.round(m.y - 2));
  }
}

function drawEnemy(e) {
  if (e.type === 'boss') { drawBoss(e); return; }
  if (e.type === 'omega') { drawOmega(e); return; }
  if (e.type === 'turret') { drawTurret(e); return; }
  if (e.type === 'shield') { drawShield(e); return; }
  if (e.type === 'hound') { drawHound(e); return; }
  if (e.type === 'burrower') { drawBurrower(e); return; }
  if (e.type === 'foundry') { drawFoundry(e); return; }
  if (e.type === 'pylon') { drawPylon(e); return; }
  if (e.type === 'depot') { drawDepot(e); return; }
  if (e.type === 'commtower') { drawCommTower(e); return; }
  if (e.type === 'emplacement') { drawEmplacement(e); return; }
  if (e.type === 'hauler') { drawHauler(e); return; }
  if (e.type === 'crawler') { drawCrawler(e); return; }
  if (e.type === 'gunship') return; // drawn overhead in drawGunship()
  const set = (e.skin && Sprites.skins[e.skin]) || Sprites[e.type];
  const fi = Math.floor(e.animT * 6) % 2;
  const spr = e.hitFlash > 0 ? set.white[fi] : set.frames[fi];

  if (e.type === 'tank') {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.bodyA);
    ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
    ctx.restore();
    const tur = Sprites.tank.turret;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.turretA);
    ctx.drawImage(tur, -4, -4);
    ctx.restore();
  } else if (e.type === 'drone' || e.type === 'buzzer' || e.type === 'medic') {
    const bob = Math.sin(e.animT * 5) * 2;
    ctx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y - spr.height - 8 + bob));
    if (e.type === 'buzzer' && Math.floor(gameT * 6) % 2 === 0) {
      ctx.fillStyle = '#ff3434';
      ctx.fillRect(Math.round(e.x - 1), Math.round(e.y - spr.height - 10 + bob), 2, 2);
    }
  } else {
    const flip = player.x < e.x;
    if (flip) {
      ctx.save();
      ctx.translate(Math.round(e.x), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(spr, -spr.width / 2, Math.round(e.y - spr.height + 4));
      ctx.restore();
    } else {
      ctx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y - spr.height + 4));
    }
  }
}

// veteran marker: a gold ground ring + a blinking crest above the head
function eliteTop(e) {
  if (e.type === 'drone' || e.type === 'buzzer' || e.type === 'medic') return 26;
  if (e.type === 'tank') return 15;
  if (e.type === 'tripod') return 26;
  return 20;
}
function drawEliteMarker(e) {
  ctx.globalAlpha = 0.5 + Math.sin(gameT * 6) * 0.2;
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + 1, e.r + 3, (e.r + 3) * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  const cx = Math.round(e.x), ty = Math.round(e.y - eliteTop(e));
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(cx - 1, ty - 3, 2, 3);          // antenna stalk
  ctx.fillRect(cx - 3, ty - 1, 2, 1);          // crest wings
  ctx.fillRect(cx + 1, ty - 1, 2, 1);
  ctx.fillStyle = Math.floor(gameT * 8) % 2 ? '#fff7b0' : '#ff8a2a';
  ctx.fillRect(cx - 1, ty - 5, 2, 2);          // blinking tip
}

function drawCrawler(e) {
  const spr = e.hitFlash > 0 ? Sprites.crawler.white : Sprites.crawler.frame;
  const cy = Math.round(e.y), bx = Math.round(e.x - spr.width / 2);
  // front cannon barrel poking west
  ctx.fillStyle = '#2c3338'; ctx.fillRect(bx - 16, cy - 5, 20, 10);
  ctx.fillStyle = '#1c2329'; ctx.fillRect(bx - 16, cy - 5, 20, 2);
  // charge glow at the muzzle (the cannon telegraph)
  if (e.charge > 0) {
    ctx.globalAlpha = 0.4 + Math.sin(gameT * 30) * 0.3;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(bx - 18, cy, 3 + (0.7 - e.charge) * 7, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (e.muzzle > 0) { ctx.fillStyle = '#ffe34a'; ctx.fillRect(bx - 22, cy - 4, 7, 8); }
  // body
  ctx.drawImage(spr, bx, Math.round(e.y - spr.height / 2));
  if (e.hp < e.hpMax * 0.4 && Math.random() < 0.3) particles.push({ x: e.x + Math.random() * 30 - 15, y: e.y - 8, vx: Math.random() * 6 - 3, vy: -14, life: 0.7, max: 1, color: '#3a4147', size: 2, smoke: true });
}

function drawGunship() {
  if (!gunship || gunship.hp <= 0) return;
  const e = gunship, alt = 36;
  // ground shadow (the threat marker beneath it)
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#000000';
  ctx.beginPath(); ctx.ellipse(e.x, e.y + alt, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  // body
  const spr = e.hitFlash > 0 ? Sprites.gunship.white : Sprites.gunship.frame;
  ctx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y - spr.height / 2));
  // spinning rotor blur (over the body)
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#cdd6df';
  const rw = Math.floor(gameT * 40) % 2 ? 23 : 9;
  ctx.beginPath(); ctx.ellipse(e.x, e.y, rw, 26 - rw, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  // blinking cockpit light
  ctx.fillStyle = Math.floor(gameT * 5) % 2 ? '#ff3434' : '#8f1010';
  ctx.fillRect(Math.round(e.x - 1), Math.round(e.y + spr.height / 2 - 3), 2, 2);
  // damage smoke at low HP
  if (e.hp < e.hpMax * 0.4 && Math.random() < 0.3) particles.push({ x: e.x + Math.random() * 20 - 10, y: e.y, vx: Math.random() * 8 - 4, vy: -12, life: 0.6, max: 0.9, color: '#3a4147', size: 2, smoke: true });
}

function drawHauler(e) {
  const spr = e.hitFlash > 0 ? Sprites.hauler.white : Sprites.hauler.frame;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.bodyA || 0);
  ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
  ctx.restore();
  // exhaust puff from the cab
  if (Math.random() < 0.25) particles.push({ x: e.x + 18, y: e.y - 8, vx: Math.random() * 8, vy: -14 - Math.random() * 8, life: 0.4, max: 0.6, color: '#3a4147', size: 2, smoke: true });
}

function drawEmplacement(e) {
  const spr = e.hitFlash > 0 ? Sprites.emplacement.white : Sprites.emplacement.frame;
  const cx = Math.round(e.x - spr.width / 2), top = Math.round(e.y - spr.height / 2);
  // triple barrels poking left into the kill-box
  for (const by of [-9, 0, 9]) {
    const yy = Math.round(e.y + by);
    ctx.fillStyle = '#2c3338'; ctx.fillRect(cx - 13, yy - 2, 18, 5);
    ctx.fillStyle = '#1c2329'; ctx.fillRect(cx - 13, yy - 2, 18, 1);
    ctx.fillStyle = '#5c6873'; ctx.fillRect(cx - 14, yy - 1, 3, 3); // muzzle
    if (e.muzzle > 0) { ctx.fillStyle = '#ffd23e'; ctx.fillRect(cx - 18, yy - 2, 4, 4); }
  }
  ctx.drawImage(spr, cx, top);
  // pulsing red optic
  ctx.fillStyle = Math.floor(gameT * 4) % 2 ? '#ff3434' : '#8f1010';
  ctx.fillRect(Math.round(e.x - 3), Math.round(e.y - 3), 7, 6);
  // battle damage
  if (e.hp < e.hpMax * 0.4) {
    ctx.fillStyle = '#171c22';
    ctx.fillRect(Math.round(e.x + 4), Math.round(e.y - 9), 3, 7);
    ctx.fillRect(Math.round(e.x - 7), Math.round(e.y + 3), 2, 5);
    if (Math.random() < 0.3) particles.push({ x: e.x + Math.random() * 16 - 8, y: e.y - 6, vx: Math.random() * 6 - 3, vy: -18, life: 0.6, max: 0.9, color: '#3a4147', size: 2, smoke: true });
  }
}

// the fortress wall + animated blast door (drawn in world space, like the force fields)
function drawIronGate() {
  if (!ironGate) return;
  const g = ironGate, wx = g.wx, w = g.w;
  drawWallSpan(wx, w, 0, g.doorY0);
  drawWallSpan(wx, w, g.doorY1, MAPH * TILE);
  // blast door: closed, or grinding upward while breaching
  const open = g.open ? Math.min(1, 1 - g.breachT / 1.5) : 0;
  if (open < 1) {
    const h = (g.doorY1 - g.doorY0) * (1 - open);
    ctx.fillStyle = '#3a4147'; ctx.fillRect(wx, g.doorY0, w, h);
    ctx.fillStyle = '#ffd23e';
    for (let y = g.doorY0 + 2; y < g.doorY0 + h - 1; y += 7) ctx.fillRect(wx, y, w, 2);
    ctx.fillStyle = '#1c2329';
    ctx.fillRect(wx - 1, g.doorY0, 1, h); ctx.fillRect(wx + w, g.doorY0, 1, h);
  }
}
function drawWallSpan(wx, w, y0, y1) {
  for (let y = y0; y < y1; y += 8) {
    const off = (Math.floor(y / 8) % 2) * (w / 2); // staggered blocks
    ctx.fillStyle = '#4a525c'; ctx.fillRect(wx, y, w, 7);
    ctx.fillStyle = '#5c6873'; ctx.fillRect(wx, y, w, 2);
    ctx.fillStyle = '#2c3338'; ctx.fillRect(Math.round(wx + off + w / 2 - 1), y, 2, 7);
  }
  ctx.fillStyle = '#1c2329';
  ctx.fillRect(wx - 1, y0, 1, y1 - y0); ctx.fillRect(wx + w, y0, 1, y1 - y0);
}

function drawCommTower(e) {
  const spr = e.hitFlash > 0 ? Sprites.commtower.white : Sprites.commtower.frame;
  const top = Math.round(e.y - spr.height + 4);
  // expanding radar pings (the influence zone)
  for (let k = 0; k < 2; k++) {
    const phase = ((gameT * 0.5 + k * 0.5) % 1);
    const rr = phase * e.influence;
    ctx.globalAlpha = (1 - phase) * 0.16;
    ctx.strokeStyle = '#54e0ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, rr, rr * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.drawImage(spr, Math.round(e.x - spr.width / 2), top);
  // sweeping dish (fake spin via horizontal squash)
  const a = e.animT * 2;
  ctx.save();
  ctx.translate(e.x, top + 2);
  ctx.scale(Math.cos(a) || 0.05, 1);
  ctx.fillStyle = '#9aa6b2';
  ctx.fillRect(-6, -3, 12, 3);
  ctx.fillStyle = '#5c6873';
  ctx.fillRect(-6, -3, 12, 1);
  ctx.restore();
  // blinking beacon
  ctx.fillStyle = Math.floor(gameT * 4) % 2 ? '#ff3434' : '#5a1010';
  ctx.fillRect(Math.round(e.x - 1), top - 2, 2, 2);
}

function drawDepot(e) {
  const spr = e.hitFlash > 0 ? Sprites.depot.white : Sprites.depot.frame;
  const top = Math.round(e.y - spr.height + 4);
  ctx.drawImage(spr, Math.round(e.x - spr.width / 2), top);
  if (e.armory) {
    // gold marking so the prize stands out
    const pulse = 0.5 + Math.sin(gameT * 4) * 0.3;
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(Math.round(e.x - 8), Math.round(e.y - 8), 16, 4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(Math.round(e.x - 1), top - 3, 2, 3);     // crown
    ctx.fillRect(Math.round(e.x - 3), top - 1, 6, 1);
  }
}

function drawPylon(e) {
  const spr = e.hitFlash > 0 ? Sprites.pylon.white : Sprites.pylon.frame;
  const top = Math.round(e.y - spr.height + 4);
  ctx.drawImage(spr, Math.round(e.x - spr.width / 2), top);
  // animated cyan energy coil
  const pulse = 0.5 + Math.sin(gameT * 9 + e.x) * 0.3;
  const cy = top + 6;
  ctx.globalAlpha = 0.5 + pulse * 0.4;
  ctx.fillStyle = '#54e0ff';
  ctx.beginPath(); ctx.arc(e.x, cy, 3 + pulse * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b7f3ff';
  ctx.beginPath(); ctx.arc(e.x, cy, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  if (Math.random() < 0.12) spark(e.x, cy, '#b7f3ff', 1, 45);
}

function drawPylonHusk(p) {
  const spr = Sprites.pylon.dead;
  ctx.drawImage(spr, Math.round(p.x - spr.width / 2), Math.round(p.y - spr.height + 4));
  if (Math.random() < 0.05) spark(p.x, p.y - 12, '#ff8a2a', 1, 40);
}

// destroyed-pylon husks + the shimmering energy curtains
function drawFields() {
  for (const g of gates) {
    for (const p of g.pylons) if (p.hp <= 0) drawPylonHusk(p);
    if (g.open) {
      if (g.collapseT > 0) { // collapse flash
        ctx.globalAlpha = (g.collapseT / 0.6) * 0.8;
        ctx.fillStyle = '#b7f3ff';
        ctx.fillRect(g.fieldX - 9, g.yTop, 18, g.yBot - g.yTop);
        ctx.globalAlpha = 1;
      }
      continue;
    }
    const bright = 0.2 + g.power * 0.45; // dims a notch per pylon lost
    for (let yy = g.yTop; yy < g.yBot; yy += 3) {
      const flick = 0.6 + Math.sin(gameT * 10 + yy * 0.3) * 0.4;
      ctx.globalAlpha = bright * flick;
      ctx.fillStyle = '#54e0ff';
      ctx.fillRect(g.fieldX - 3, yy, 6, 2);
    }
    ctx.globalAlpha = 0.45 + Math.sin(gameT * 16) * 0.2;
    ctx.fillStyle = '#b7f3ff';
    ctx.fillRect(g.fieldX - 1, g.yTop, 2, g.yBot - g.yTop);
    ctx.globalAlpha = 1;
  }
}

function drawFoundry(e) {
  const set = Sprites.foundry;
  const spr = e.hitFlash > 0 ? set.white : set.frame;
  const topY = Math.round(e.y - spr.height + 4);
  ctx.drawImage(spr, Math.round(e.x - spr.width / 2), topY);
  // bay door: furnace glow when the door is open (spawning)
  if (e.doorT > 0) {
    ctx.globalAlpha = 0.45 + Math.sin(gameT * 22) * 0.18;
    ctx.fillStyle = '#ff8a2a';
    ctx.fillRect(Math.round(e.x - 6), Math.round(e.y - 6), 12, 7);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(Math.round(e.x - 4), Math.round(e.y - 5), 8, 6);
    ctx.globalAlpha = 1;
  }
  // blinking production light on the roof
  ctx.fillStyle = Math.floor(gameT * 3) % 2 === 0 ? '#ff3434' : '#5a1010';
  ctx.fillRect(Math.round(e.x - 13), Math.round(topY + 7), 2, 2);
  // low-hp battle damage
  if (e.hp < e.hpMax * 0.4) {
    ctx.fillStyle = '#171c22';
    ctx.fillRect(Math.round(e.x + 4), Math.round(e.y - 13), 3, 7);
    ctx.fillRect(Math.round(e.x - 9), Math.round(e.y - 7), 2, 4);
  }
  // local HP bar when damaged + on-screen
  if (e.hp < e.hpMax) {
    const w = 30, x = Math.round(e.x - w / 2), y = topY - 4;
    ctx.fillStyle = '#171c22'; ctx.fillRect(x - 1, y - 1, w + 2, 5);
    ctx.fillStyle = '#3a4147'; ctx.fillRect(x, y, w, 3);
    ctx.fillStyle = '#ff3434'; ctx.fillRect(x, y, Math.round(w * Math.max(0, e.hp) / e.hpMax), 3);
  }
}

function drawBurrower(e) {
  const set = Sprites.burrower;
  if (e.bstate === 'buried') {
    const m = set.mound;
    const wob = Math.sin(e.animT * 9) * 1;
    ctx.drawImage(m, Math.round(e.x - m.width / 2), Math.round(e.y - m.height + 6 + wob));
    return;
  }
  // surfacing/exposed/submerging: the driller, rising or sinking
  let rise = 1;
  if (e.bstate === 'surfacing') rise = 1 - e.bT / 0.4;
  else if (e.bstate === 'submerging') rise = e.bT / 0.4;
  const fi = Math.floor(e.animT * 6) % 2;
  const spr = e.hitFlash > 0 ? set.white[fi] : set.frames[fi];
  const ddy = Math.round((1 - rise) * spr.height);
  if (e.bstate !== 'exposed') {
    const m = set.mound; // disturbed dirt around it while transitioning
    ctx.drawImage(m, Math.round(e.x - m.width / 2), Math.round(e.y - m.height + 6));
  }
  if (player.x < e.x) {
    ctx.save();
    ctx.translate(Math.round(e.x), 0);
    ctx.scale(-1, 1);
    ctx.drawImage(spr, -spr.width / 2, Math.round(e.y - spr.height + 4 + ddy));
    ctx.restore();
  } else {
    ctx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y - spr.height + 4 + ddy));
  }
}

function drawHound(e) {
  const set = Sprites.hound;
  const crouching = e.lstate === 'crouch';
  let spr;
  if (crouching) spr = e.hitFlash > 0 ? set.white[2] : set.crouch;
  else { const fi = Math.floor(e.animT * 11) % 2; spr = e.hitFlash > 0 ? set.white[fi] : set.frames[fi]; }
  const yoff = crouching ? 2 : 0; // duck when coiled
  if (player.x < e.x) {
    ctx.save();
    ctx.translate(Math.round(e.x), 0);
    ctx.scale(-1, 1);
    ctx.drawImage(spr, -spr.width / 2, Math.round(e.y - spr.height + 4 + yoff));
    ctx.restore();
  } else {
    ctx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y - spr.height + 4 + yoff));
  }
}

function drawShield(e) {
  const set = Sprites.shield;
  const fi = Math.floor(e.animT * 6) % 2;
  const spr = e.hitFlash > 0 ? set.white[fi] : set.frames[fi];
  // braced body, flipped to face the player horizontally
  if (player.x < e.x) {
    ctx.save();
    ctx.translate(Math.round(e.x), 0);
    ctx.scale(-1, 1);
    ctx.drawImage(spr, -spr.width / 2, Math.round(e.y - spr.height + 4));
    ctx.restore();
  } else {
    ctx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y - spr.height + 4));
  }
  // energy shield, oriented along the facing angle (pulls back to wind up, thrusts on the bash)
  const reach = e.bashState === 'wind' ? e.r : e.bashState === 'strike' ? e.r + 13 : e.r + 5;
  const sx = e.x + Math.cos(e.facing) * reach;
  const sy = (e.y - 6) + Math.sin(e.facing) * reach;
  const flash = e.shieldFlash > 0;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(e.facing + Math.PI / 2); // bar runs perpendicular to facing
  ctx.globalAlpha = 0.35 + (flash ? 0.5 : Math.sin(gameT * 8) * 0.12);
  ctx.fillStyle = flash ? '#ffffff' : '#54e0ff';
  ctx.fillRect(-11, -4, 22, 8);
  ctx.globalAlpha = 1;
  ctx.fillStyle = flash ? '#ffffff' : '#9adcff';
  ctx.fillRect(-10, -2, 20, 4);
  ctx.fillStyle = flash ? '#ffffff' : '#54e0ff';
  ctx.fillRect(-10, -2, 20, 1);
  ctx.fillStyle = '#2c3338';
  ctx.fillRect(-11, -4, 2, 8);
  ctx.fillRect(9, -4, 2, 8);
  ctx.restore();
}

function drawTurret(e) {
  const base = e.hitFlash > 0 ? Sprites.turret.white[0] : Sprites.turret.base;
  ctx.drawImage(base, Math.round(e.x - base.width / 2), Math.round(e.y - base.height + 2));
  let rise = 0;
  if (e.phase === 'rising') rise = 1 - e.phT / 0.35;
  else if (e.phase === 'up') rise = 1;
  if (rise > 0) {
    const dome = e.hitFlash > 0 ? Sprites.turret.domeWhite : Sprites.turret.dome;
    const dy = Math.round(-2 - rise * 7);
    ctx.drawImage(dome, Math.round(e.x - dome.width / 2), Math.round(e.y - dome.height + dy));
  }
}

function drawBoss(e) {
  const fi = e.phase2 ? 1 : Math.floor(e.animT * 3) % 2;
  const spr = e.hitFlash > 0 ? Sprites.boss.white[fi] : Sprites.boss.frames[fi];
  const stomp = Math.sin(e.animT * 4) * 1.5;
  ctx.drawImage(spr, Math.round(e.x - spr.width / 2), Math.round(e.y - spr.height + 8 + stomp));
}

// Omega Prime — a colossal code-drawn walking fortress, ~80px wide, core recolours by phase
const OMEGA_CORE = { 1: '#ff3434', 2: '#ff8a2a', 3: '#54e0ff', 4: '#ff5ad2' };
function drawOmega(e) {
  const cx = Math.round(e.x), baseY = Math.round(e.y) + 8;
  const stomp = Math.round(Math.sin(e.animT * 3) * 2);
  const flash = e.hitFlash > 0 || e.rageFlash > 0;
  const W = 80, H = 64, top = baseY - H + stomp;
  const core = flash ? '#ffffff' : (OMEGA_CORE[e.phase] || '#ff3434');
  // legs
  ctx.fillStyle = flash ? '#ffffff' : '#161c22';
  ctx.fillRect(cx - 32, baseY - 18, 17, 20 - stomp);
  ctx.fillRect(cx + 15, baseY - 18, 17, 20 + stomp);
  // hull
  ctx.fillStyle = flash ? '#ffffff' : '#333d46';
  ctx.fillRect(cx - W / 2, top, W, H - 14);
  ctx.fillStyle = flash ? '#ffffff' : '#5c6873';
  ctx.fillRect(cx - W / 2 + 6, top + 6, W - 12, H - 26);
  // shoulder cannons
  ctx.fillStyle = flash ? '#ffffff' : '#2a323a';
  ctx.fillRect(cx - W / 2 - 8, top + 8, 12, 24);
  ctx.fillRect(cx + W / 2 - 4, top + 8, 12, 24);
  // head + optic
  ctx.fillStyle = flash ? '#ffffff' : '#3a4650';
  ctx.fillRect(cx - 16, top - 14, 32, 16);
  ctx.fillStyle = core;
  ctx.fillRect(cx - 12, top - 10, 24, 5);
  // central elemental core (pulsing glow)
  const pr = 12 + Math.sin(e.animT * 5) * 2;
  ctx.globalAlpha = 0.45; ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(cx, top + 26, pr + 6, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(cx, top + 26, pr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx, top + 26, pr * 0.4, 0, Math.PI * 2); ctx.fill();
  // armor seams
  ctx.strokeStyle = '#161c22'; ctx.lineWidth = 1;
  ctx.strokeRect(cx - W / 2 + 6, top + 6, W - 12, H - 26);
}
function drawShockwaves() {
  for (const s of shockwaves) {
    const a = Math.max(0, 1 - s.r / s.maxR);
    ctx.globalAlpha = 0.5 * a;
    ctx.strokeStyle = '#ffae3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffe34a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
function drawFinaleOverlay() {
  if (!finale) return;
  if (finale.phase === 'alert' || finale.phase === 'cataclysm') {
    ctx.globalAlpha = finale.phase === 'alert' ? 0.16 + finale.redPulse * 0.22 : 0.32;
    ctx.fillStyle = '#c01010'; ctx.fillRect(0, 0, VW, VH);
    ctx.globalAlpha = 1;
  }
}

function drawPBullet(b) {
  if (b.kind === 'pbeam') {
    const x2 = b.x + Math.cos(b.a) * b.len, y2 = b.y + Math.sin(b.a) * b.len;
    ctx.globalAlpha = Math.min(1, b.life / 0.12);
    ctx.strokeStyle = '#ffe34a';
    ctx.lineWidth = b.lvl === 2 ? 6 : 4;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x2, y2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  if (b.kind === 'charge') {
    const col = b.lvl === 2 ? '#ffffff' : '#ffe34a';
    ctx.fillStyle = '#ffe34a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const w = WEAPONS.find(x => x.id === { pellet: 'buster', spread: 'spread', laser: 'laser', missile: 'homing', wave: 'wave' }[b.kind]);
  const col = w ? w.color : '#ffffff';
  if (b.kind === 'laser') {
    const a = Math.atan2(b.vy, b.vx);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - Math.cos(a) * 9, b.y - Math.sin(a) * 9);
    ctx.lineTo(b.x + Math.cos(a) * 9, b.y + Math.sin(a) * 9);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (b.kind === 'missile') {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = '#9aa6b2';
    ctx.fillRect(-4, -2, 7, 4);
    ctx.fillStyle = col;
    ctx.fillRect(3, -1, 3, 2);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-6, -1, 2, 2);
    ctx.restore();
  } else {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(b.x - 1, b.y - 1, 1, 1);
  }
}

// ============================================================
// HUD
// ============================================================
function drawBar(x, y, w, h, frac, color, colorD) {
  ctx.fillStyle = '#10141a';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const segs = 28, sw = w / segs;
  for (let i = 0; i < segs; i++) {
    const on = i / segs < frac;
    ctx.fillStyle = on ? color : '#262d35';
    ctx.fillRect(Math.round(x + i * sw), y, Math.max(1, Math.floor(sw) - 1), h);
    if (on) { ctx.fillStyle = colorD; ctx.fillRect(Math.round(x + i * sw), y + h - 2, Math.max(1, Math.floor(sw) - 1), 2); }
  }
}

function drawHUD() {
  // HP (flashes when low)
  const hpCol = player.hp <= 6 && Math.floor(gameT * 4) % 2 === 0 ? '#ff4a2a' : '#ffe34a';
  drawTextShadow('HP', 8, 8, '#ffffff', 1);
  drawBar(22, 8, 86, 6, player.hp / player.hpMax, hpCol, '#c99b18');
  const w = player.weapons[player.cur];
  const frac = w.ammo === Infinity ? 1 : w.ammo / w.ammoMax;
  drawTextShadow('WP', 8, 18, '#ffffff', 1);
  drawBar(22, 18, 86, 6, frac, w.color, w.colorD);
  drawTextShadow(w.name + (w.ammo === Infinity ? '' : ' ' + Math.ceil(w.ammo)), 8, 28, w.color, 1);
  // lives
  ctx.drawImage(Sprites.oneup, 8, 37);
  drawTextShadow('X' + lives, 21, 39, '#ffffff', 1);

  // weapon slots
  for (let i = 0; i < WEAPONS.length; i++) {
    const x = 8 + i * 16, y = VH - 22;
    const owned = i < player.weapons.length;
    ctx.fillStyle = i === player.cur ? '#3a4654' : '#1a212a';
    ctx.fillRect(x, y, 14, 14);
    ctx.strokeStyle = i === player.cur ? '#ffffff' : '#3a4147';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, 13, 13);
    if (owned) {
      ctx.fillStyle = player.weapons[i].color;
      ctx.fillRect(x + 4, y + 3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 5, y + 4, 2, 2);
      if (player.upgrades[UPG_BY_WEAPON[player.weapons[i].id]]) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 10, y + 1, 3, 3);
        ctx.fillStyle = '#52ff7a';
        ctx.fillRect(x + 11, y + 2, 1, 1);
      }
    }
    drawText('' + (i + 1), x + 5, y + 15, owned ? '#9aa6b2' : '#3a4147', 1);
  }

  // score block
  drawTextShadow('SCORE', VW - 8, 8, '#9aa6b2', 1, 'right');
  drawTextShadow(String(score).padStart(7, '0'), VW - 8, 16, '#ffffff', 1, 'right');
  drawTextShadow('HI ' + String(Math.max(score, settings.hiscore)).padStart(7, '0'), VW - 8, 26, '#6a7686', 1, 'right');
  if (comboN >= 2) {
    const mult = Math.min(8, 1 + Math.floor(comboN / 2));
    const flash = comboT < 0.6 && Math.floor(gameT * 8) % 2 === 0;
    drawTextShadow('COMBO X' + mult, VW - 8, 36, flash ? '#ff4a2a' : '#ff8a2a', 1, 'right');
  }

  // go-east guide
  if (zone.id === 'field' && !bossTriggered && Math.floor(guideBlink * 1.5) % 2 === 0 && enemies.every(e => !e.awake || Math.hypot(e.x - player.x, e.y - player.y) > 360)) {
    drawTextShadow('GO EAST >', VW - 10, VH / 2, '#ffe34a', 1, 'right');
  }

  // --- TEMP: Omega Prime (100%) unlock tracker — top-center. Remove when no longer needed. ---
  if (zone.id === 'field' && !finale) {
    const s = omegaStatus();
    const txt = s.complete
      ? 'OMEGA PRIME ARMED  -  DEFEAT HIGHLANDER PRIME'
      : 'OMEGA 100%   FACTORIES ' + s.facDone + '/' + s.facTotal + '   LEGION ' + s.legionLeft + ' LEFT   WPN ' + s.wpn + '/5   UPG ' + s.upg + '/5   CONVOY ' + (s.convoy ? 'OK' : 'X') + '   STASH ' + s.stash + ' LEFT';
    drawTextShadow(txt, VW / 2, 8, s.complete ? '#ff7ad8' : '#9ad6ff', 1, 'center');
  }

  // warden bar
  if (zone.id === 'field' && warden && warden.hp > 0 && warden.awake) {
    const bw = 160;
    drawTextShadow('BRIDGE WARDEN', VW / 2, VH - 40, '#ff9a5a', 1, 'center');
    drawBar(VW / 2 - bw / 2, VH - 33, bw, 5, warden.hp / warden.hpMax, '#ff8a2a', '#8f4010');
  }
  // gun emplacement (Iron Gate) bar
  if (zone.id === 'field' && emplacement && emplacement.hp > 0 && emplacement.awake) {
    const bw = 190;
    drawTextShadow('GUN EMPLACEMENT', VW / 2, VH - 40, '#ff9a5a', 1, 'center');
    drawBar(VW / 2 - bw / 2, VH - 33, bw, 5, emplacement.hp / emplacement.hpMax, '#ff8a2a', '#8f4010');
  }
  // airstrike gunship bar
  if (zone.id === 'field' && gunship && gunship.hp > 0) {
    const bw = 190;
    drawTextShadow('AIRSTRIKE GUNSHIP', VW / 2, VH - 40, '#ff9a5a', 1, 'center');
    drawBar(VW / 2 - bw / 2, VH - 33, bw, 5, gunship.hp / gunship.hpMax, '#ff8a2a', '#8f4010');
  }
  // siege crawler bar
  if (zone.id === 'field' && crawler && crawler.hp > 0 && crawler.awake) {
    const bw = 200;
    drawTextShadow('SIEGE CRAWLER', VW / 2, VH - 40, '#ff9a5a', 1, 'center');
    drawBar(VW / 2 - bw / 2, VH - 33, bw, 5, crawler.hp / crawler.hpMax, '#ff8a2a', '#8f4010');
  }
  // boss bar
  if (zone.id === 'field' && boss && boss.hp > 0 && bossTriggered) {
    const bw = 220;
    drawTextShadow('HIGHLANDER PRIME', VW / 2, VH - 26, '#ff6a5a', 1, 'center');
    drawBar(VW / 2 - bw / 2, VH - 18, bw, 7, boss.hp / boss.hpMax, '#ff4a2a', '#8f1010');
  }
  // OMEGA PRIME — the superboss bar (oversized, phase-tagged)
  if (zone.id === 'field' && omega && !omega.dying) {
    const bw = 300;
    drawTextShadow('OMEGA PRIME  -  THE WORLD-BREAKER   [ ' + omega.phase + ' / 4 ]', VW / 2, VH - 27, '#ff7ad8', 1, 'center');
    drawBar(VW / 2 - bw / 2, VH - 19, bw, 9, omega.hp / omega.hpMax, OMEGA_CORE[omega.phase] || '#ff5ad2', '#6a1050');
  }

  // minimap
  if (showMap) {
    if (mapDirty) buildMinimap();
    const mx = VW - mapW - 8, my = VH - mapH - 30;
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#0a0e14';
    ctx.fillRect(mx - 2, my - 2, mapW + 4, mapH + 4);
    ctx.drawImage(miniCanvas, mx, my);
    ctx.globalAlpha = 1;
    // viewport
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx + camX / TILE, my + camY / TILE, VW / TILE, VH / TILE);
    // markers
    if (zone.id === 'field') {
      for (const f of flags) {
        ctx.fillStyle = f.on ? '#52ff7a' : '#8a8f96';
        ctx.fillRect(mx + Math.floor(f.x / TILE), my + Math.floor(f.y / TILE), 2, 2);
      }
      if (warden && warden.hp > 0 && Math.floor(gameT * 3) % 2 === 0) {
        ctx.fillStyle = '#ff8a2a';
        ctx.fillRect(mx + Math.floor(warden.x / TILE) - 1, my + Math.floor(warden.y / TILE) - 1, 3, 3);
      }
      if (boss && boss.hp > 0 && Math.floor(gameT * 3) % 2 === 0) {
        ctx.fillStyle = '#ff3434';
        ctx.fillRect(mx + Math.floor(boss.x / TILE) - 1, my + Math.floor(boss.y / TILE) - 1, 3, 3);
      }
      // discovered supply depots (so you can route back to crack them) — intel boon reveals them all
      for (const e of enemies) {
        if (e.type === 'depot' && (e.awake || secretsRevealed) && e.hp > 0) {
          ctx.fillStyle = e.armory ? '#ffd23e' : '#54e0ff';
          ctx.fillRect(mx + Math.floor(e.x / TILE) - 1, my + Math.floor(e.y / TILE) - 1, 2, 2);
        }
      }
      // friendly survivor outposts (a safe beacon)
      for (const o of outposts) {
        ctx.fillStyle = '#52ff7a';
        ctx.fillRect(mx + Math.floor(o.x / TILE) - 1, my + Math.floor(o.y / TILE) - 1, 2, 2);
      }
      // intel boon: hidden 1UP / E-Tank stashes blink on the map
      if (secretsRevealed && Math.floor(gameT * 4) % 2 === 0) {
        for (const p of pickups) if (p.kind === 'life' || p.kind === 'etank') {
          ctx.fillStyle = p.kind === 'life' ? '#52ff7a' : '#ff6a6a';
          ctx.fillRect(mx + Math.floor(p.x / TILE) - 1, my + Math.floor(p.y / TILE) - 1, 2, 2);
        }
      }
      // the moving Convoy hauler objective
      if (convoy && convoy.hauler && convoy.hauler.hp > 0 && Math.floor(gameT * 4) % 2 === 0) {
        ctx.fillStyle = '#ffd23e';
        ctx.fillRect(mx + Math.floor(convoy.hauler.x / TILE) - 1, my + Math.floor(convoy.hauler.y / TILE) - 1, 3, 3);
      }
    }
    for (const p of pods) {
      ctx.fillStyle = WEAPONS.find(ww => ww.id === p.id).color;
      ctx.fillRect(mx + Math.floor(p.x / TILE), my + Math.floor(p.y / TILE), 2, 2);
    }
    for (const p of portals) {
      if (Math.floor(gameT * 2 + p.x) % 2 === 0) {
        ctx.fillStyle = p.color;
        ctx.fillRect(mx + Math.floor(p.x / TILE) - 1, my + Math.floor(p.y / TILE) - 1, 2, 2);
      }
    }
    for (const p of pickups) {
      if (p.kind === 'upgrade' && Math.floor(gameT * 3) % 2 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx + Math.floor(p.x / TILE) - 1, my + Math.floor(p.y / TILE) - 1, 2, 2);
      }
    }
    if (Math.floor(gameT * 6) % 2 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx + Math.floor(player.x / TILE) - 1, my + Math.floor(player.y / TILE) - 1, 2, 2);
    }
  }

  // banners (newest 3 only)
  let by = VH / 2 - 40;
  for (const b of banners.slice(-3)) {
    const a = Math.min(1, b.t * 3, (b.max - b.t) * 4 + 0.2);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, by - 6, VW, 26);
    drawTextShadow(b.text, VW / 2, by, b.color, 3, 'center');
    ctx.globalAlpha = 1;
    by += 34;
  }
  if (banner2) {
    ctx.globalAlpha = Math.max(0, Math.min(1, banner2.t * 2));
    drawTextShadow(banner2.text, VW / 2, VH / 2 + 6, '#ffffff', 1, 'center');
    ctx.globalAlpha = 1;
  }
}

// ============================================================
// CURSOR / RETICLE
// ============================================================
function drawCursor() {
  if (state === 'play' && !paused && !optionsOverlay) {
    const w = player.weapons[player.cur];
    const cl = chargeLevel(player.chargeT);
    const gap = 3 + (mouseDown || keys[' '] ? 1 : 0) + cl;
    const x = Math.round(mouseX) + 0.5, y = Math.round(mouseY) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x - gap - 3, y); ctx.lineTo(x - gap, y);
    ctx.moveTo(x + gap, y); ctx.lineTo(x + gap + 3, y);
    ctx.moveTo(x, y - gap - 3); ctx.lineTo(x, y - gap);
    ctx.moveTo(x, y + gap); ctx.lineTo(x, y + gap + 3);
    // black halo first so the reticle reads on any floor (ice, lava, tech)
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = cl === 2 ? '#ffffff' : w.color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.fillRect(Math.round(mouseX) - 1, Math.round(mouseY) - 1, 3, 3);
    ctx.fillStyle = cl === 2 ? '#ffffff' : w.color;
    ctx.fillRect(Math.round(mouseX), Math.round(mouseY), 1, 1);
  } else {
    // pixel arrow pointer
    const x = Math.round(mouseX), y = Math.round(mouseY);
    ctx.fillStyle = '#000000';
    ctx.fillRect(x + 1, y + 1, 2, 9);
    ctx.fillRect(x + 1, y + 1, 7, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, 1, 9);
    ctx.fillRect(x, y, 7, 1);
    ctx.fillRect(x + 1, y + 1, 1, 7);
    ctx.fillRect(x + 1, y + 1, 5, 1);
    ctx.fillRect(x + 2, y + 2, 1, 5);
    ctx.fillRect(x + 2, y + 2, 3, 1);
    ctx.fillRect(x + 3, y + 3, 1, 3);
    ctx.fillRect(x + 3, y + 3, 2, 1);
  }
}

// ============================================================
// MENU DRAW
// ============================================================
function drawMenu() {
  if (!activeMenu) return;
  const m = activeMenu;
  m.rects = [];
  for (let i = 0; i < m.items.length; i++) {
    const it = m.items[i];
    const y = m.y + i * m.lineH;
    const sel = i === m.sel;
    const col = sel ? '#ffe34a' : '#9aa6b2';
    if (it.slider) {
      const label = it.label();
      const barW = 62, cellW = 6;
      const totalW = textW(label, 1) + 10 + barW;
      const x0 = m.x - totalW / 2;
      drawTextShadow(label, x0, y, col, 1);
      const barX = x0 + textW(label, 1) + 10;
      const v = it.slider.get();
      for (let c = 0; c < 10; c++) {
        ctx.fillStyle = c < v ? (sel ? '#ffe34a' : '#7a8694') : '#2a323c';
        ctx.fillRect(barX + c * cellW, y, cellW - 1, 5);
      }
      if (sel) {
        drawTextShadow('<', x0 - 10, y, '#ffe34a', 1);
        drawTextShadow('>', barX + barW + 6, y, '#ffe34a', 1);
      }
      m.rects.push({ i, x: x0 - 14, y: y - 4, w: totalW + 30, h: m.lineH - 2, barX, barW });
    } else {
      const label = it.label();
      drawTextShadow(label, m.x, y, col, 2, 'center');
      if (sel) {
        drawTextShadow('>', m.x - textW(label, 2) / 2 - 12, y, '#ffe34a', 2);
      }
      m.rects.push({ i, x: m.x - textW(label, 2) / 2 - 16, y: y - 3, w: textW(label, 2) + 32, h: m.lineH - 2 });
    }
  }
}

// ============================================================
// SCREENS
// ============================================================
function drawBackdrop() {
  ctx.fillStyle = '#0a0e16';
  ctx.fillRect(0, 0, VW, VH);
  const rnd = mulberry32(42);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * VW, y = rnd() * VH * 0.55;
    ctx.globalAlpha = 0.3 + rnd() * 0.7 * (0.6 + 0.4 * Math.sin(gameT * 2 + i));
    ctx.fillStyle = '#cdd9e5';
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  ctx.globalAlpha = 1;
  for (let tx = 0; tx < Math.ceil(VW / TILE); tx++) {
    for (let ty = 0; ty < 4; ty++) {
      const keys2 = ['grass', 'grass', 'heather', 'tallgrass'];
      const key = keys2[(tx * 5 + ty * 3) % 4];
      const variants = TILES[key];
      ctx.drawImage(variants[(tx + ty) % variants.length], tx * TILE, VH - 96 + ty * TILE);
    }
  }
  ctx.fillStyle = 'rgba(8,10,18,0.45)';
  ctx.fillRect(0, VH - 96, VW, 96);
}

function drawTitle() {
  drawBackdrop();

  // cast lineup
  const bob = Math.round(Math.sin(gameT * 3) * 1.5);
  ctx.drawImage(Sprites.player.down[Math.floor(gameT * 6) % 4], VW / 2 - 8, VH - 120 + bob);
  ctx.drawImage(Sprites.grunt.frames[Math.floor(gameT * 4) % 2], VW / 2 - 90, VH - 118);
  ctx.drawImage(Sprites.drone.frames[Math.floor(gameT * 5) % 2], VW / 2 - 140, VH - 130 + bob);
  ctx.drawImage(Sprites.buzzer.frames[Math.floor(gameT * 5) % 2], VW / 2 - 190, VH - 124 - bob);
  ctx.drawImage(Sprites.tripod.frames[Math.floor(gameT * 3) % 2], VW / 2 + 60, VH - 126);
  ctx.save();
  ctx.translate(VW / 2 + 140, VH - 110);
  ctx.drawImage(Sprites.tank.frames[Math.floor(gameT * 6) % 2], -13, -8);
  ctx.drawImage(Sprites.tank.turret, -4, -4);
  ctx.restore();
  ctx.drawImage(Sprites.warden.frames[Math.floor(gameT * 3) % 2], VW / 2 + 185, VH - 132);

  // animated logo: letters drop in
  const logo = 'MEGA DIABLO';
  const scale = 5;
  const lw = textW(logo, scale);
  let lx = VW / 2 - lw / 2;
  for (let i = 0; i < logo.length; i++) {
    const p = Math.max(0, Math.min(1, (titleT - 0.15 - i * 0.06) * 3));
    if (p > 0) {
      const yo = (1 - p) * (1 - p) * -90;
      const ch = logo[i];
      drawText(ch, lx + scale, 38 + yo + scale, '#000000', scale);
      drawText(ch, lx, 38 + yo + 2, '#8f1010', scale);
      drawText(ch, lx, 38 + yo, '#ff4a2a', scale);
    }
    lx += 4 * scale;
  }
  if (titleT > 1.1) {
    drawTextShadow('CONTRA EDITION MAX', VW / 2, 76, '#ffe34a', 3, 'center');
  }
  if (titleT > 1.5) {
    drawTextShadow('LEVEL 1: HIGHLANDER FIELDS', VW / 2, 104, '#7cb95a', 2, 'center');
    drawTextShadow('HI ' + String(settings.hiscore).padStart(7, '0'), VW / 2, 124, '#9aa6b2', 1, 'center');
    if (settings.cleared100 && Math.floor(gameT * 2) % 2 === 0) {
      drawTextShadow('* 100% CLEARED - WORLD-BREAKER SLAIN *', VW / 2, 138, '#ff5ad2', 1, 'center');
    }
  }

  drawMenu();

  drawTextShadow('ARROWS/MOUSE: NAVIGATE   ENTER/CLICK: SELECT', VW / 2, VH - 22, '#5a6470', 1, 'center');
  drawTextShadow('- 1996 CLAUDE GAMES -', VW / 2, VH - 12, '#5a6470', 1, 'center');
}

function drawOptionsScreen() {
  if (optionsFrom === 'pause') {
    drawWorld();
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, VW, VH);
  } else {
    drawBackdrop();
  }
  drawTextShadow('OPTIONS', VW / 2, 90, '#ffe34a', 3, 'center');
  drawMenu();
  drawTextShadow('ESC: BACK', VW / 2, VH - 30, '#5a6470', 1, 'center');
}

function drawHowto() {
  drawBackdrop();
  ctx.fillStyle = 'rgba(8,10,18,0.7)';
  ctx.fillRect(0, 0, VW, VH);
  drawTextShadow('FIELD MANUAL', VW / 2, 14, '#ffe34a', 3, 'center');

  const lx = 40;
  let y = 46;
  drawTextShadow('CONTROLS', lx, y, '#54e0ff', 2); y += 16;
  const ctrl = [
    ['WASD / ARROWS', 'MOVE'],
    ['MOUSE', 'AIM'],
    ['LMB / SPACE', 'FIRE - HOLD TO CHARGE BUSTER'],
    ['SHIFT / RMB', 'COMBAT DASH'],
    ['1-5 / Q / E', 'SWITCH WEAPON'],
    ['TAB', 'TOGGLE MAP'],
    ['P / ESC', 'PAUSE'],
    ['M', 'MUTE'],
  ];
  for (const [k, v] of ctrl) {
    drawTextShadow(k, lx, y, '#ffffff', 1);
    drawTextShadow(v, lx + 70, y, '#9aa6b2', 1);
    y += 10;
  }

  y += 8;
  drawTextShadow('ARSENAL', lx, y, '#54e0ff', 2); y += 16;
  for (const w of WEAPONS) {
    ctx.fillStyle = w.color;
    ctx.fillRect(lx, y, 5, 5);
    drawTextShadow(w.name, lx + 10, y, '#9aa6b2', 1);
    y += 10;
  }

  // bestiary
  const bx = 360;
  drawTextShadow('KNOW YOUR ENEMY', bx, 46, '#54e0ff', 2);
  const foes = [
    ['grunt', 'GRUNT-BOT'],
    ['drone', 'HOVER-SCOUT'],
    ['buzzer', 'BUZZ-BOMB'],
    ['tank', 'RHINO-TREAD'],
    ['tripod', 'TRI-STALKER'],
    ['turret', 'SENTRY TURRET'],
  ];
  let fy = 66;
  for (const [id, name] of foes) {
    const spr = Sprites[id].frames[0];
    ctx.drawImage(spr, bx + 14 - Math.floor(spr.width / 2), fy + 24 - spr.height);
    drawTextShadow(name, bx + 34, fy + 12, '#9aa6b2', 1);
    fy += 28;
  }
  drawTextShadow('?????????', bx + 34, fy + 8, '#ff4a2a', 1);
  drawTextShadow('TIP: BLACK HOLE PORTALS HIDE PERMANENT SUPER UPGRADES.', VW / 2, VH - 30, '#7cb95a', 1, 'center');
  if (Math.floor(gameT * 2) % 2 === 0) drawTextShadow('PRESS ENTER TO RETURN', VW / 2, VH - 16, '#ffffff', 1, 'center');
}

function drawSoundTest() {
  drawBackdrop();
  ctx.fillStyle = 'rgba(8,10,18,0.55)';
  ctx.fillRect(0, 0, VW, VH);
  drawTextShadow('SOUND TEST', VW / 2, 16, '#ffe34a', 3, 'center');
  drawTextShadow('HIGHLANDER FIELDS ORIGINAL SOUNDTRACK', VW / 2, 40, '#9aa6b2', 1, 'center');

  drawMenu();

  // selected track info
  const sel = activeMenu ? activeMenu.sel : 0;
  if (sel < TRACKS.length) {
    drawTextShadow(TRACKS[sel].desc, VW / 2, 250, '#54e0ff', 1, 'center');
  }
  const playing = TRACKS.find(t => t.id === nowPlayingId);
  if (playing) {
    drawTextShadow('NOW PLAYING: ' + playing.name, VW / 2, 264, '#52ff7a', 1, 'center');
  }

  // chunky EQ bars
  const bars = 14, bw = 8, gap = 3;
  const totalW = bars * (bw + gap) - gap;
  const bx = VW / 2 - totalW / 2, base = 312;
  for (let i = 0; i < bars; i++) {
    let h = 4 + Math.abs(Math.sin(gameT * (2.6 + (i % 5) * 0.8) + i * 1.31)) * 24;
    h = Math.max(3, Math.floor(h / 3) * 3);
    const x = bx + i * (bw + gap);
    ctx.fillStyle = '#1a212a';
    ctx.fillRect(x, base - 30, bw, 30);
    ctx.fillStyle = h > 21 ? '#ff8a2a' : '#52ff7a';
    ctx.fillRect(x, base - h, bw, h);
    ctx.fillStyle = '#ffe34a';
    ctx.fillRect(x, base - h, bw, 2);
  }

  drawTextShadow('ENTER/CLICK: PLAY   ESC: BACK', VW / 2, VH - 16, '#5a6470', 1, 'center');
}

function drawBrief() {
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, VW, VH);
  // scanline flicker
  ctx.globalAlpha = 0.04;
  for (let y = 0; y < VH; y += 4) { ctx.fillStyle = '#54e0ff'; ctx.fillRect(0, y + (Math.floor(gameT * 8) % 4), VW, 1); }
  ctx.globalAlpha = 1;
  drawTextShadow('* INCOMING TRANSMISSION *', VW / 2, 30, '#54e0ff', 2, 'center');

  let remaining = Math.floor(briefChars);
  let y = 70;
  for (const line of BRIEF_LINES) {
    if (remaining <= 0) break;
    const shown = line.slice(0, remaining);
    remaining -= line.length;
    drawTextShadow(shown, VW / 2 - 150, y, '#7cb95a', 1);
    y += 14;
  }
  if (briefChars >= briefTotalChars() && Math.floor(gameT * 2) % 2 === 0) {
    drawTextShadow('PRESS ENTER TO DEPLOY', VW / 2, VH - 40, '#ffe34a', 2, 'center');
  } else if (briefChars < briefTotalChars()) {
    drawTextShadow('ENTER: SKIP', VW / 2, VH - 24, '#5a6470', 1, 'center');
  }
}

function drawOver() {
  drawWorld();
  ctx.fillStyle = 'rgba(10,4,4,0.78)';
  ctx.fillRect(0, 0, VW, VH);
  if (continues > 0) {
    drawTextShadow('CONTINUE?', VW / 2, VH / 2 - 70, '#ff4a2a', 4, 'center');
    drawTextShadow('' + contCount, VW / 2, VH / 2 - 20, contCount <= 3 ? '#ff4a2a' : '#ffffff', 6, 'center');
    drawTextShadow('CONTINUES LEFT: ' + continues, VW / 2, VH / 2 + 30, '#9aa6b2', 1, 'center');
    if (Math.floor(gameT * 2) % 2 === 0) {
      drawTextShadow('ENTER: CONTINUE   ESC: GIVE UP', VW / 2, VH / 2 + 46, '#ffffff', 1, 'center');
    }
  } else {
    drawTextShadow('GAME OVER', VW / 2, VH / 2 - 40, '#ff4a2a', 4, 'center');
    drawTextShadow('SCORE: ' + score, VW / 2, VH / 2, '#ffffff', 2, 'center');
    if (newHiscore) drawTextShadow('NEW HIGH SCORE!', VW / 2, VH / 2 + 18, '#ffe34a', 1, 'center');
    if (Math.floor(gameT * 2) % 2 === 0) {
      drawTextShadow('ESC: RETURN TO TITLE', VW / 2, VH / 2 + 38, '#9aa6b2', 1, 'center');
    }
  }
}

function computeRank() {
  if (trueEnding) return ['S★', '#ff5ad2']; // beyond S — the 100% true-ending rank
  const killPct = totalEnemies ? kills / totalEnemies : 0;
  if (deaths === 0 && killPct >= 0.85) return ['S', '#ffe34a'];
  if (deaths <= 1 && killPct >= 0.65) return ['A', '#52ff7a'];
  if (deaths <= 3) return ['B', '#54e0ff'];
  return ['C', '#9aa6b2'];
}

function drawWin() {
  if (winPhase === 'tally') {
    drawWorld();
    ctx.fillStyle = trueEnding ? 'rgba(12,4,14,0.86)' : 'rgba(4,10,6,0.82)';
    ctx.fillRect(0, 0, VW, VH);
    if (trueEnding) {
      drawTextShadow('TRUE ENDING', VW / 2, 50, '#ff5ad2', 4, 'center');
      if (Math.floor(gameT * 2) % 2 === 0) drawTextShadow('100%  -  THE WORLD-BREAKER FALLS', VW / 2, 80, '#ffe34a', 1, 'center');
    } else
    drawTextShadow('MISSION COMPLETE!', VW / 2, 60, '#52ff7a', 4, 'center');
    const rows = [
      ['SCORE', String(Math.min(score, Math.floor(tallyT * score / 1.2)))],
      ['ENEMIES DESTROYED', kills + ' / ' + totalEnemies],
      ['TIME', Math.floor(playTime / 60) + ':' + String(Math.floor(playTime % 60)).padStart(2, '0')],
      ['DEATHS', '' + deaths],
    ];
    let y = 110;
    rows.forEach((r, i) => {
      if (tallyT > 0.5 + i * 0.45) {
        drawTextShadow(r[0], VW / 2 - 110, y, '#9aa6b2', 1);
        drawTextShadow(r[1], VW / 2 + 110, y, '#ffffff', 1, 'right');
      }
      y += 18;
    });
    if (tallyT > 2.6) {
      const [rank, col] = computeRank();
      drawTextShadow('RANK', VW / 2 - 30, 200, '#9aa6b2', 2);
      const pop = Math.min(1, (tallyT - 2.6) * 4);
      const rs = Math.round(6 * pop) || 1;
      drawTextShadow(rank, VW / 2 + 30, 192, col, rs, 'center');
    }
    if (newHiscore && tallyT > 3 && Math.floor(gameT * 3) % 2 === 0) {
      drawTextShadow('NEW HIGH SCORE!', VW / 2, 236, '#ffe34a', 2, 'center');
    }
    if (tallyT > 3.2 && Math.floor(gameT * 2) % 2 === 0) {
      drawTextShadow('PRESS ENTER FOR CREDITS', VW / 2, VH - 40, '#ffffff', 1, 'center');
    }
  } else {
    ctx.fillStyle = '#05070c';
    ctx.fillRect(0, 0, VW, VH);
    let y = creditsY;
    for (let i = 0; i < CREDIT_LINES.length; i++) {
      const line = CREDIT_LINES[i];
      if (line) {
        const isHeader = i === 0 || line.startsWith('-');
        const isRole = CREDIT_LINES[i + 1] && CREDIT_LINES[i + 1] !== '' && !isHeader && (i === 0 || CREDIT_LINES[i - 1] === '');
        drawTextShadow(line, VW / 2, y, isHeader ? '#ff4a2a' : isRole ? '#54e0ff' : '#ffffff', isHeader ? 2 : 1, 'center');
      }
      y += 14;
    }
    if (trueEnding) drawTextShadow('...AND YOU DID IT ALL.', VW / 2, y + 18, '#ff5ad2', 2, 'center');
    drawTextShadow('ENTER: RETURN TO TITLE', VW / 2, VH - 12, '#5a6470', 1, 'center');
  }
}

// ============================================================
// MAIN DRAW
// ============================================================
function draw() {
  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(0, 0, VW, VH);

  if (state === 'title') drawTitle();
  else if (state === 'options') drawOptionsScreen();
  else if (state === 'soundtest') drawSoundTest();
  else if (state === 'howto') drawHowto();
  else if (state === 'brief') drawBrief();
  else if (state === 'over') drawOver();
  else if (state === 'win') drawWin();
  else if (state === 'play') {
    drawWorld();
    drawHUD();
    if (paused) {
      if (optionsOverlay) {
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(0, 0, VW, VH);
        drawTextShadow('OPTIONS', VW / 2, 90, '#ffe34a', 3, 'center');
        drawMenu();
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(0, 0, VW, VH);
        drawTextShadow('PAUSED', VW / 2, 90, '#ffffff', 3, 'center');
        drawMenu();
      }
    }
  }

  drawCursor();
}

// ============================================================
// MAIN LOOP
// ============================================================
let lastT = performance.now();
let errCount = 0;
function logErr(where, e) {
  errCount++;
  const msg = '[' + where + '] ' + (e && e.message ? e.message : e) + (e && e.stack ? '\n' + e.stack : '');
  if (errCount <= 20) console.error('Game loop error', msg); // cap console spam
  if (window.__errs) window.__errs.push(msg);
}
function frame(now) {
  const dt = Math.max(0, Math.min(0.033, (now - lastT) / 1000));
  lastT = now;
  // An uncaught throw here would never re-schedule the frame and would FREEZE the
  // whole game. Isolate update + draw so a single bad frame is logged and skipped
  // instead of bricking the session; the next frame almost always recovers.
  try { update(dt); } catch (e) { logErr('update', e); }
  try { draw(); } catch (e) { logErr('draw', e); }
  requestAnimationFrame(frame);
}
genMap();
openTitleMenu();
requestAnimationFrame(frame);
})();
