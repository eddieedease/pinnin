import { TABLES } from './tables.js';
import { Physics, DT } from './physics.js';
import { createRenderer, LEVELS } from './scene.js';
import { Game } from './game.js';
import { Sound } from './sound.js';
import { touchControls } from './touch.js';
import { padControls } from './pad.js';
import { progress, breathe, done, fail, begin } from './loader.js';
import { DOWNLOAD_SHARE } from './boot.js';

const $ = (id) => document.getElementById(id);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const sound = new Sound();
// The table on screen. Tables are built the first time they are picked, then kept.
let table, physics, view, game, renderer;
const built = new Map();

async function build(def, report) {
  const s = { def, layout: def.build() };
  s.physics = new Physics(s.layout, (kind, id, ball) => {
    if (s.game?.state !== 'playing') return;
    sound.play(kind, typeof id === 'number' ? id : 1, id);
    s.game.event(kind, id, ball);
  });
  s.view = new def.Scene(renderer, s.layout, s.physics);
  s.view.onSplash = (power) => sound.play('splash', power);
  const paint = def.prepare(), steps = [...paint, ...s.view.buildSteps()];
  for (const [i, step] of steps.entries()) {
    report((i / steps.length) * 0.8, def.loading[i < Math.max(2, paint.length) ? 0 : 1]);
    await breathe(); step();
  }
  s.game = new def.Rules(s.physics, s.view, sound, def.bestKey);
  s.title = def.title('PinniN');
  return s;
}

// Put a table on screen, with its look, sounds and high score.
async function showTable(def, report) {
  document.body.dataset.table = def.id;
  const s = built.get(def) || await build(def, report);
  built.set(def, s);
  if (table) view.leave();
  ({ physics, view, game } = s); table = def;
  sound.use(def.voice, def.tune); view.enter();
  let tries = 0;
  await applyQuality(async () => { report(0.82 + 0.05 * tries++, 'Tuning graphics for this computer'); await breathe(); });
  view.cameraMode = Number(store.get('edpin-camera')) % 4 || 0;
  view.setupCamera(); view.update(0, 0);
  document.title = `PinniN // ${def.name}`;
  $('place').textContent = def.name; $('title').replaceChildren(s.title);
  $('shots').replaceChildren(...def.shots.map(([color, text]) => Object.assign(document.createElement('li'), { className: color, textContent: text })));
  // Handy from the console while tuning a layout.
  window.pinnin = { table: s.layout, physics, view, game, sound, watch, built, openMini, get mini() { return mini; } };
}

async function chooseTable(def) {
  store.set('edpin-table', def.id);
  if (def === table) return openMenu('start');
  menu = 'loading'; release(); view.menuOpen = true;
  document.body.dataset.table = def.id; begin(def.loading[0]); await breathe();
  try { await showTable(def, progress); progress(1); await breathe(); openMenu('start'); done(); $('play').focus({ preventScroll: true }); } catch (e) { fail(e); }
}

// ---- Bonus mini tables --------------------------------------------------------
// While one is open, `physics` and `view` point at it and the main table stands still behind the curtain.
let mini = null, resume = 0;
function openMini() {
  const s = built.get(table);
  if (!s.mini) {
    const p = new Physics(table.mini.build(), (kind, id, ball) => {
      if (mini?.phase !== 'play') return;
      if (!['mover', 'drain', 'firefly'].includes(kind)) sound.play(kind, typeof id === 'number' ? id : 1, id);
      s.mini.rules.event(kind, id, ball);
    });
    const v = new table.mini.Scene(s.view, p);
    s.mini = { physics: p, view: v, rules: new table.mini.Rules(p, v, sound) };
  }
  release();
  mini = { ...s.mini, phase: 'intro', t: 4 };
  swapView(mini.view); physics = mini.physics; mini.rules.start(); sound.play('start');
  curtain('Bonus table', mini.rules.name, `${mini.rules.how}. ${mini.rules.time} seconds, and lost balls come back.`);
}
function swapView(next) {
  const { level, cameraMode } = view;
  view.leave(); view = next; view.cameraMode = cameraMode; view.menuOpen = false; view.shift = 0;
  view.enter(); view.setLevel(level); watch.reset();
}
function curtain(small, title, text) { $('bonus').hidden = !title; if (title) { $('bonusSmall').textContent = small; $('bonusTitle').textContent = title; $('bonusText').textContent = text; } }
function closeMini() {
  const { rules } = mini, s = built.get(table);
  mini = null; curtain(); release();
  swapView(s.view); physics = s.physics;
  release(); game.award(rules.points, rules.name); resume = 1.4;
}
function stepMini(dt) {
  mini.t -= dt;
  if (mini.phase === 'intro') { if (mini.t <= 0) { mini.phase = 'play'; curtain(); } return; }
  if (mini.phase === 'outro') { if (mini.t <= 0) closeMini(); return; }
  for (acc += dt * speed; acc >= DT; acc -= DT) physics.step();
  mini.rules.update(dt);
  if (!mini.rules.over) return;
  mini.phase = 'outro'; mini.t = 3.2; release(); if (!mini.rules.won) sound.play('over');
  curtain(mini.rules.won ? 'Perfect' : 'Time is up', `+${mini.rules.points.toLocaleString('en-US')}`, 'Back to the table. Get ready!');
}
// A flipper also skips the title card.
function flipped(side) { if (!mini) game.flip(side); else if (mini.phase === 'intro' && mini.t < 3.2) mini.t = 0; }

// Graphics quality: automatic unless the player picked a level in the menu.
let quality = LEVELS.findIndex((l) => l.name === store.get('edpin-quality'));   // -1 = automatic
async function applyQuality(pause) {
  if (quality < 0) await view.pickLevel(pause); else view.setLevel(quality);
  watch.reset(); labels();
}
function cycleQuality() {
  quality = quality < 0 ? LEVELS.length - 1 : quality - 1;
  store.set('edpin-quality', quality < 0 ? 'auto' : LEVELS[quality].name);
  applyQuality();
}

// Watches the real frame rate. When it stays low because of rendering, drop a level.
const watch = {
  reset() { this.time = this.frames = 0; this.wait = 2; this.before = null; },
  tick(dt) {
    if (document.hidden || dt > 1) return;
    if (this.wait > 0) { this.wait -= dt; return; }
    this.time += dt; this.frames++;
    if (this.time < 1.5) return;
    this.fps = this.frames / this.time; this.time = this.frames = 0;
    if (quality >= 0) return;
    if (this.before) {
      // Dropping a level did not help and frames are cheap: the limit is elsewhere (a 30 Hz screen, say).
      const { fps, level } = this.before; this.before = null;
      if (this.fps < fps * 1.1 && view.frameCost() < 13) { view.setLevel(level); this.wait = 60; labels(); return; }
    }
    if (this.fps > 50 || view.level === 0) return;
    const cost = view.frameCost();
    if (cost < 7) { this.wait = 15; return; }
    this.before = { fps: this.fps, level: view.level };
    view.setLevel(Math.max(0, view.level - (cost > 45 ? 2 : 1))); this.wait = 1.5; labels();
  },
};
watch.reset();
let info = false, gpu = '';
function toggleInfo() { info = !info; $('info').hidden = !info; }
function showInfo() {
  const c = $('view');
  show('info', `${Math.round(watch.fps || 0)} fps, ${LEVELS[view.level].name}${quality < 0 ? ' (auto)' : ''}, ${c.width} x ${c.height}\n${gpu ||= view.gpuName()}`);
}

// Overall pace. Scaling time slows ball, gravity and flippers together, so shots keep their exact paths.
const DEFAULT_SPEED = 0.7;
let speed = Number(store.get('edpin-speed')) || DEFAULT_SPEED;
function changeSpeed(d) {
  speed = Math.round(Math.min(1.2, Math.max(0.4, speed + d)) * 100) / 100;
  store.set('edpin-speed', speed);
  game.say(`Speed ${Math.round(speed * 100)}%`);
}

const FLIP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', LB: 'left', LT: 'left', RB: 'right', RT: 'right' };
const held = new Set();
let menu = 'loading', charge = 0, charging = false, nudgeWait = 0, notch = 0;

// ---- Menu: start screen, pause and game over share one panel ----------------
const MENUS = {
  start: { play: 'Play', note: () => (game.best ? `Best score ${game.best.toLocaleString('en-US')}` : table.note) },
  paused: { play: 'Resume', title: 'Paused', note: () => `Score ${game.score.toLocaleString('en-US')}` },
  over: { play: 'Play again', title: 'Game over', note: () => `Score ${game.score.toLocaleString('en-US')}` },
  tables: { title: 'Choose a table', note: () => '' },
};
function openMenu(kind) {
  menu = kind; release();
  const m = MENUS[kind];
  document.body.dataset.menu = kind; view.menuOpen = true;
  $('menuTitle').textContent = m.title || ''; $('menuTitle').hidden = !m.title;
  $('menuNote').textContent = kind === 'start' && view.isSoftware()
    ? 'This browser is not using your graphics chip, so the game will be slow. Turn on hardware acceleration in the browser settings.'
    : m.note();
  $('play').textContent = m.play;
  $('quit').hidden = kind === 'start'; $('choose').hidden = kind === 'paused';
  if (kind === 'tables') { showCards(); $('table-' + table.id).focus({ preventScroll: true }); } else $('play').focus({ preventScroll: true });
}
function showCards() {
  if ($('cards').children.length) return;
  $('cards').replaceChildren(...TABLES.map((def) => {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'table-' + def.id; b.dataset.table = def.id;   // each poster wears its own table's colours
    b.onclick = () => chooseTable(def); b.onpointermove = (e) => { if (e.pointerType === 'mouse') b.focus({ preventScroll: true }); };
    b.append(Object.assign(new Image(), { src: `img/${def.id}.jpg`, alt: '' }), Object.assign(document.createElement('strong'), { textContent: def.name }));
    return b;
  }));
}
function closeMenu() {
  menu = null; view.menuOpen = false;
  delete document.body.dataset.menu; document.activeElement?.blur();
}
function play() {
  if (menu !== 'paused') { release(); game.start(); sound.play('start'); }
  closeMenu();
}
// iPads and older Safari use the webkit names. iPhones have neither: there the home screen icon is the way.
const page = document.documentElement, isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
const goFull = page.requestFullscreen || page.webkitRequestFullscreen;
const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
async function fullscreen() {
  if (!goFull) { if (menu) $('menuNote').textContent = 'For fullscreen on this phone: tap Share, then Add to Home Screen, and start PinniN from there.'; return; }
  try {
    if (isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else await goFull.call(page, { navigationUI: 'hide' });
  } catch { $('menuNote').textContent = 'This browser window does not allow fullscreen'; }
}
const soundLabel = () => ({ all: 'Sound: on', effects: 'Sound: no music', off: 'Sound: off' })[sound.mode];
function toggleSound() { sound.toggle(); labels(); if (!menu) game.say(soundLabel()); }
function labels() {
  $('full').textContent = isFull() ? 'Exit fullscreen' : 'Fullscreen';
  $('graphics').textContent = quality < 0 ? `Graphics: auto (${LEVELS[view.level].name.toLowerCase()})` : `Graphics: ${LEVELS[quality].name.toLowerCase()}`;
  $('sound').textContent = soundLabel();
}
$('play').onclick = play;
$('choose').onclick = () => openMenu('tables');
$('back').onclick = () => openMenu('start');
$('full').onclick = fullscreen;
$('sound').onclick = toggleSound;
$('graphics').onclick = cycleQuality;
$('quit').onclick = () => { if (mini) closeMini(); resume = 0; game.quit(); openMenu('start'); };
document.addEventListener('fullscreenchange', labels);
document.addEventListener('webkitfullscreenchange', labels);
$('full').hidden = !goFull && installed; $('touchFull').hidden = !goFull;
$('touchPause').onclick = () => { if (!menu) openMenu('paused'); };
$('touchFull').onclick = () => fullscreen();
$('touchCamera').onclick = () => camera();

// ---- Controls ---------------------------------------------------------------
function release() {
  held.clear(); touch.clear(); charging = false; charge = physics.pull = 0;
  physics.setFlippers('left', false); physics.setFlippers('right', false);
}
function nudge(dx, dy) {
  if (nudgeWait > 0) return;
  nudgeWait = 0.35; physics.nudge(dx, dy); view.shake = 0.6; sound.play('nudge'); pad.rumble(0.7, 0.4, 130);
}
function camera() { (mini?.rules ?? game).say(view.cycleCamera()); store.set('edpin-camera', view.cameraMode); }
function flip(side, on) { physics.setFlippers(side, on); if (on) flipped(side); sound.play(on ? 'flipUp' : 'flipDown'); }
function pull(power) {
  physics.pull = power; physics.fireV = 0;
  const n = Math.floor(power * 12); if (n > notch) sound.play('ratchet'); notch = n;
}
const touch = touchControls({
  playing: () => !menu, waiting: () => !!physics.ballInLane(), flip, pull, plunge: (power) => physics.plunge(power),
  nudge: (dx) => nudge(Math.max(-9, Math.min(9, dx / 6)), 8),
});
// Keyboard and controller share these.
function pressFlipper(c) {
  if (![...held].some((k) => FLIP[k] === FLIP[c])) sound.play('flipUp');
  held.add(c); physics.setFlippers(FLIP[c], true); flipped(FLIP[c]);
}
function liftFlipper(c) { if (held.delete(c) && ![...held].some((k) => FLIP[k] === FLIP[c])) { physics.setFlippers(FLIP[c], false); sound.play('flipDown'); } }
function startPull() { charging = true; charge = physics.pull = 0; physics.fireV = 0; notch = 0; }
function endPull() { if (charging) { charging = false; physics.plunge(charge); charge = 0; } }

const pad = padControls({
  press(b) {
    if (menu === 'loading') return;
    document.body.dataset.pad = '';
    // Some browsers only switch sound on after a key, click or tap, and do not count controller buttons.
    if (navigator.userActivation?.hasBeenActive ?? true) sound.unlock();
    else if (menu) $('menuNote').textContent = 'Press any key once to switch on the sound.';
    if (menu) {
      if (b === 'A') { if ($('menu').contains(document.activeElement)) document.activeElement.click(); else if (menu !== 'tables') play(); }
      else if (b === 'B') menuBack();
      else if (b === 'Start' && menu !== 'tables') play();
    } else if (FLIP[b]) pressFlipper(b);
    else if (b === 'A') { if (mini?.phase === 'intro') flipped('right'); else startPull(); }
    else if (b === 'Y') camera();
    else if (b === 'Start') openMenu('paused');
  },
  lift(b) { if (FLIP[b]) liftFlipper(b); else if (b === 'A') endPull(); },
  stick: (x, y) => nudge(x * 9, Math.max(4, y * 11)),
  step: menuMove,
});
addEventListener('pointerdown', () => { delete document.body.dataset.pad; });
if (matchMedia('(pointer: coarse)').matches) document.body.dataset.touch = '';

function menuMove(by) {
  const buttons = [...document.querySelectorAll('#menu button')].filter((b) => b.offsetParent), at = buttons.indexOf(document.activeElement);
  buttons[at < 0 ? 0 : (at + by + buttons.length) % buttons.length]?.focus({ preventScroll: true }); sound.play('menu');
}
function menuBack() { if (menu === 'tables') openMenu('start'); else if (menu === 'paused') play(); }
function menuKey(e) {
  const move = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.code];
  if (move) { e.preventDefault(); menuMove(move); }
  else if (menu === 'tables') { if (e.code === 'Escape' || e.code === 'Backspace') menuBack(); }
  else if (!$('menu').contains(document.activeElement) && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); play(); }
}

for (const kind of ['pointerdown', 'pointerup', 'click']) addEventListener(kind, () => sound.unlock());   // phones only accept the last two
addEventListener('keydown', (e) => {
  if (menu === 'loading' || e.ctrlKey || e.metaKey || e.altKey) return;
  sound.unlock(); delete document.body.dataset.pad;
  const c = e.code;
  if (!menu && (FLIP[c] || ['Space', 'ArrowDown', 'ArrowUp', 'Enter'].includes(c))) e.preventDefault();
  if (e.repeat) return;
  if (c === 'KeyF') return void fullscreen();
  if (c === 'KeyM') return toggleSound();
  if (c === 'KeyI') return toggleInfo();
  if (c === 'KeyP' && menu === 'paused') return play();
  if (menu) return menuKey(e);

  if (c === 'KeyP') return openMenu('paused');
  if (c === 'KeyC') return camera();
  if (c === 'KeyH') return void $('help').classList.toggle('hidden');
  if (e.key === '-' || e.key === '_') return changeSpeed(-0.05);
  if (e.key === '+' || e.key === '=') return changeSpeed(0.05);
  if (FLIP[c]) pressFlipper(c);
  if (c === 'Space' || c === 'ArrowDown') startPull();
  if (c === 'KeyQ') nudge(-9, 4);
  if (c === 'KeyE') nudge(9, 4);
  if (c === 'KeyW' || c === 'ArrowUp') nudge((Math.random() - 0.5) * 4, 11);
});
addEventListener('keyup', (e) => {
  const c = e.code;
  if (FLIP[c]) liftFlipper(c);
  if (c === 'Space' || c === 'ArrowDown') endPull();
});
addEventListener('blur', () => { if (!menu) openMenu('paused'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !menu) openMenu('paused'); sound.sleep(document.hidden); });
addEventListener('resize', () => { if (menu !== 'loading') { view.resize(); watch.reset(); } });

// ---- Loop -------------------------------------------------------------------
// Touch the page only when a value changes: every write makes the browser repaint.
const shown = {};
function show(id, text) { if (shown[id] !== text) { shown[id] = text; $(id).textContent = text; } }

// Mission panel. Small screens have no room for it: there the message line shows a short version.
const small = matchMedia('(max-width: 900px), (max-aspect-ratio: 1/1)');
function showMission() {
  const play = mini?.rules ?? game, m = game.state === 'playing' ? play.mission() : null, tight = small.matches || 'touch' in document.body.dataset;
  show('message', play.message || (tight && m?.short) || '');
  $('mission').hidden = !m || tight;
  if (!m || tight) return;
  show('missionTitle', m.title); show('missionNote', m.note || '');
  const lines = JSON.stringify(m.lines);
  if (shown.lines !== lines) {
    shown.lines = lines;
    $('missionList').replaceChildren(...m.lines.map((l) => Object.assign(document.createElement('li'), { textContent: l.text, className: l.done ? 'done' : l.hot ? 'hot' : l.tip ? 'tip' : '' })));
  }
  const bar = m.time === undefined ? '' : m.time.toFixed(2);
  if (shown.bar !== bar) { shown.bar = bar; $('missionBar').hidden = !bar; $('missionBar').firstElementChild.style.transform = `scaleX(${bar || 0})`; }
}

let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.max(0, (now - last) / 1000); last = now;
  const dt = Math.min(0.1, real);   // keeps full game speed down to 10 fps
  if (menu === 'loading') return;
  pad.update(real, !!menu);
  watch.tick(real);
  if (!menu) {
    if (charging) {
      physics.pull = charge = Math.min(1, charge + dt / 1.1);
      if (Math.floor(charge * 12) > notch) { notch++; sound.play('ratchet'); }
    }
    nudgeWait -= dt;
    if (mini) stepMini(dt);
    else if (resume > 0) resume -= dt;   // a moment to find the ball again
    else {
      for (acc += dt * speed; acc >= DT; acc -= DT) physics.step();
      game.update(dt);
      if (game.state === 'over') openMenu('over');
      else if (game.bonusReady) { game.bonusReady = false; openMini(); }
    }
  }
  sound.update(physics.balls, !menu, { hot: !!mini || game.multiball, paused: menu === 'paused' });
  view.update(dt, now / 1000);
  show('score', (game.score + (mini?.rules.points || 0)).toLocaleString('en-US'));
  show('ball', `${game.ball} / 3`);
  show('mult', game.mult + 'x');
  show('best', game.best.toLocaleString('en-US'));
  showMission();
  if (info) showInfo();
}

// Called by boot.js once everything is downloaded.
export async function start() {
  renderer = createRenderer($('view'));
  const def = TABLES.find((d) => d.id === store.get('edpin-table')) || TABLES[0];
  await showTable(def, (f, label) => progress(DOWNLOAD_SHARE + (1 - DOWNLOAD_SHARE) * f, label));
  progress(1); await breathe();
  openMenu('start'); done(); $('play').focus({ preventScroll: true });
  last = performance.now(); requestAnimationFrame(frame);
  setTimeout(showCards, 1500);   // fetch the table pictures before they are needed
}
