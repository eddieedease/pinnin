import { buildTable, COLORS } from './layout.js';
import { Physics, DT } from './physics.js';
import { Scene, LEVELS } from './scene.js';
import { Game } from './game.js';
import { Sound } from './sound.js';
import { titleArt, artSteps } from './art.js';
import { progress, breathe, done } from './loader.js';
import { DOWNLOAD_SHARE } from './boot.js';

const $ = (id) => document.getElementById(id);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const table = buildTable();
const sound = new Sound();
let game, view;
const physics = new Physics(table, (kind, id, ball) => {
  if (game?.state !== 'playing') return;
  sound.play(kind, typeof id === 'number' ? id : 1);
  game.event(kind, id, ball);
});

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

const FLIP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const held = new Set();
let menu = 'loading', charge = 0, charging = false, nudgeWait = 0, notch = 0;

// ---- Menu: start screen, pause and game over share one panel ----------------
const MENUS = {
  start: { play: 'Play', note: () => (game.best ? `Best score ${game.best.toLocaleString('en-US')}` : 'Three balls. No refunds.') },
  paused: { play: 'Resume', title: 'Paused', note: () => `Score ${game.score.toLocaleString('en-US')}` },
  over: { play: 'Play again', title: 'Game over', note: () => `Score ${game.score.toLocaleString('en-US')}` },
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
  $('quit').hidden = kind === 'start';
  $('play').focus({ preventScroll: true });
}
function closeMenu() {
  menu = null; view.menuOpen = false;
  delete document.body.dataset.menu; document.activeElement?.blur();
}
function play() {
  if (menu !== 'paused') { release(); game.start(); sound.play('start'); }
  closeMenu();
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen();
  } catch { $('menuNote').textContent = 'This browser window does not allow fullscreen'; }
}
function toggleSound() { sound.toggle(); labels(); if (!menu) game.say(sound.muted ? 'Sound off' : 'Sound on'); }
function labels() {
  $('full').textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
  $('graphics').textContent = quality < 0 ? `Graphics: auto (${LEVELS[view.level].name.toLowerCase()})` : `Graphics: ${LEVELS[quality].name.toLowerCase()}`;
  $('sound').textContent = sound.muted ? 'Sound: off' : 'Sound: on';
}
$('play').onclick = play;
$('full').onclick = fullscreen;
$('sound').onclick = toggleSound;
$('graphics').onclick = cycleQuality;
$('quit').onclick = () => { game.quit(); openMenu('start'); };
document.addEventListener('fullscreenchange', labels);

// ---- Controls ---------------------------------------------------------------
function release() {
  held.clear(); charging = false; charge = physics.pull = 0;
  physics.setFlippers('left', false); physics.setFlippers('right', false);
}
function nudge(dx, dy) {
  if (nudgeWait > 0) return;
  nudgeWait = 0.35; physics.nudge(dx, dy); view.shake = 0.6; sound.play('nudge');
}
function menuKey(e) {
  const buttons = [...document.querySelectorAll('#menu button:not([hidden])')], at = buttons.indexOf(document.activeElement);
  const move = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.code];
  if (move) { e.preventDefault(); buttons[(at + move + buttons.length) % buttons.length].focus(); sound.play('menu'); }
  else if (at < 0 && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); play(); }
}

addEventListener('pointerdown', () => sound.unlock());
addEventListener('keydown', (e) => {
  if (menu === 'loading' || e.ctrlKey || e.metaKey || e.altKey) return;
  sound.unlock();
  const c = e.code;
  if (!menu && (FLIP[c] || ['Space', 'ArrowDown', 'ArrowUp', 'Enter'].includes(c))) e.preventDefault();
  if (e.repeat) return;
  if (c === 'KeyF') return void fullscreen();
  if (c === 'KeyM') return toggleSound();
  if (c === 'KeyI') return toggleInfo();
  if (c === 'KeyP' && menu === 'paused') return play();
  if (menu) return menuKey(e);

  if (c === 'KeyP') return openMenu('paused');
  if (c === 'KeyC') return game.say(view.cycleCamera());
  if (c === 'KeyH') return void $('help').classList.toggle('hidden');
  if (e.key === '-' || e.key === '_') return changeSpeed(-0.05);
  if (e.key === '+' || e.key === '=') return changeSpeed(0.05);
  if (FLIP[c]) {
    if (![...held].some((k) => FLIP[k] === FLIP[c])) sound.play('flipUp');
    held.add(c); physics.setFlippers(FLIP[c], true);
  }
  if (c === 'Space' || c === 'ArrowDown') { charging = true; charge = physics.pull = 0; physics.fireV = 0; notch = 0; }
  if (c === 'KeyQ') nudge(9, 4);
  if (c === 'KeyE') nudge(-9, 4);
  if (c === 'KeyW' || c === 'ArrowUp') nudge((Math.random() - 0.5) * 4, 11);
});
addEventListener('keyup', (e) => {
  const c = e.code;
  if (FLIP[c] && held.delete(c) && ![...held].some((k) => FLIP[k] === FLIP[c])) { physics.setFlippers(FLIP[c], false); sound.play('flipDown'); }
  if ((c === 'Space' || c === 'ArrowDown') && charging) { charging = false; physics.plunge(charge); charge = 0; }
});
addEventListener('blur', () => { if (!menu) openMenu('paused'); });
addEventListener('resize', () => { if (menu !== 'loading') { view.resize(); watch.reset(); } });

// ---- Loop -------------------------------------------------------------------
// Touch the page only when a value changes: every write makes the browser repaint.
const shown = {};
function show(id, text) { if (shown[id] !== text) { shown[id] = text; $(id).textContent = text; } }

let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.max(0, (now - last) / 1000); last = now;
  const dt = Math.min(0.1, real);   // keeps full game speed down to 10 fps
  watch.tick(real);
  if (!menu) {
    if (charging) {
      physics.pull = charge = Math.min(1, charge + dt / 1.1);
      if (Math.floor(charge * 12) > notch) { notch++; sound.play('ratchet'); }
    }
    nudgeWait -= dt;
    for (acc += dt * speed; acc >= DT; acc -= DT) physics.step();
    game.update(dt);
    if (game.state === 'over') openMenu('over');
  }
  sound.update(physics.balls, !menu);
  view.update(dt, now / 1000);
  show('score', game.score.toLocaleString('en-US'));
  show('ball', `${game.ball} / 3`);
  show('mult', game.mult + 'x');
  show('best', game.best.toLocaleString('en-US'));
  show('message', game.message || '');
  if (info) showInfo();
}

// Called by boot.js once everything is downloaded.
export async function start() {
  view = new Scene($('view'), table, physics);
  const steps = [...artSteps(), ...view.buildSteps()];
  const at = (f) => DOWNLOAD_SHARE + (1 - DOWNLOAD_SHARE) * f;
  for (const [i, step] of steps.entries()) {
    progress(at((i / steps.length) * 0.8), i < 4 ? 'Mixing rust' : 'Welding the table');
    await breathe(); step();
  }
  $('title').append(titleArt('PinniN', COLORS));
  game = new Game(physics, view, sound);
  let tries = 0;
  await applyQuality(async () => { progress(at(0.82 + 0.05 * tries++), 'Tuning graphics for this computer'); await breathe(); });
  view.setupCamera(); view.update(0, 0);
  progress(1); await breathe();
  openMenu('start'); done(); $('play').focus({ preventScroll: true });
  last = performance.now(); requestAnimationFrame(frame);
  // Handy from the console while tuning the layout.
  window.pinnin = { table, physics, view, game, sound, watch };
}
