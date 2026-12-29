import { buildTable, COLORS } from './layout.js';
import { Physics, DT } from './physics.js';
import { Scene } from './scene.js';
import { Game } from './game.js';
import { Sound } from './sound.js';
import { titleArt } from './art.js';

const $ = (id) => document.getElementById(id);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

const table = buildTable();
const sound = new Sound();
let game;
const physics = new Physics(table, (kind, id, ball) => {
  if (game?.state !== 'playing') return;
  sound.play(kind, typeof id === 'number' ? id : 1);
  game.event(kind, id, ball);
});
const view = new Scene($('view'), table, physics);
game = new Game(physics, view, sound);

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
let menu = 'start', charge = 0, charging = false, nudgeWait = 0, notch = 0;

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
  $('menuNote').textContent = m.note(); $('play').textContent = m.play;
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
  $('sound').textContent = sound.muted ? 'Sound: off' : 'Sound: on';
}
$('play').onclick = play;
$('full').onclick = fullscreen;
$('sound').onclick = toggleSound;
$('quit').onclick = () => { game.quit(); openMenu('start'); };
$('title').append(titleArt('PinniN', COLORS));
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
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  sound.unlock();
  const c = e.code;
  if (!menu && (FLIP[c] || ['Space', 'ArrowDown', 'ArrowUp', 'Enter'].includes(c))) e.preventDefault();
  if (e.repeat) return;
  if (c === 'KeyF') return void fullscreen();
  if (c === 'KeyM') return toggleSound();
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
addEventListener('resize', () => view.resize());

// ---- Loop -------------------------------------------------------------------
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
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
  $('score').textContent = game.score.toLocaleString('en-US');
  $('ball').textContent = `${game.ball} / 3`;
  $('mult').textContent = game.mult + 'x';
  $('best').textContent = game.best.toLocaleString('en-US');
  $('message').textContent = game.message || '';
}
labels(); openMenu('start');
requestAnimationFrame(frame);

// Handy from the console while tuning the layout.
window.pinnin = { table, physics, view, game, sound };
