// Headless layout check: can every shot be made, and does the ball ever get lost or stuck?
// Usage: node test/shots.mjs            (all parts, in parallel)
//        node test/shots.mjs soak 2     (one part, with a seed)
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildTable, PLATFORM_Z } from '../js/layout.js';
import { Physics, DT } from '../js/physics.js';

let failed = false;
const check = (ok, msg) => { console.log((ok ? '  ok    ' : '  FAIL  ') + msg); if (!ok) failed = true; };
const [part, seedArg] = process.argv.slice(2);
if (!part) {
  const jobs = [['plunger'], ['left'], ['right'], ['mini'], ['soak', 1], ['soak', 2], ['soak', 3]];
  const codes = await Promise.all(jobs.map((job) => new Promise((done) => {
    let out = '';
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...job.map(String)]);
    c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
    c.on('close', (code) => { console.log(`== ${job.join(' ')}\n${out}`); done(code); });
  })));
  // The preloader must know every module the game ships with.
  const { FILES } = await import('../js/boot.js');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const shipped = ['js', 'vendor'].flatMap((d) => readdirSync(root + d, { recursive: true }).map((f) => `${d}/${f.replaceAll('\\', '/')}`)).filter((f) => f.endsWith('.js') && !/^js\/(boot|loader)\.js$/.test(f));
  const wrong = [...shipped.filter((f) => !(f in FILES)), ...Object.keys(FILES).filter((f) => !shipped.includes(f))];
  check(!wrong.length, `preloader file list matches the project ${wrong.join(', ')}`);
  if (wrong.length) codes.push(1);
  const ok = codes.every((c) => c === 0);
  console.log(ok ? 'ALL PASSED' : 'FAILED');
  process.exit(ok ? 0 : 1);
}
let seed = 7 + 1000 * Number(seedArg || 0);
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const run = (p, secs, until) => { for (let t = 0; t < secs; t += DT) { p.step(); if (until?.(t)) return t; } return null; };
const tally = (o, k) => { o[k] = (o[k] || 0) + 1; };

if (part === 'plunger') {
  // 0. The ball rests on the plunger, follows it back, and weak launches return to it.
  {
    const p = new Physics(buildTable(), undefined, rnd), b = p.serve();
    run(p, 1.2);
    let missed = 0;
    for (let q = 0; q < 60; q++) {
      const w = new Physics(buildTable(), undefined, rnd), c = w.serve();
      run(w, 2, () => !!w.ballInLane()); run(w, q * 0.01);
      if (!w.ballInLane()) continue;
      w.plunge(0.6);
      if (run(w, 1.5, () => c.y > 30) === null) missed++;
    }
    check(missed === 0, `plunger always hits a ball in the lane (${missed} missed)`);
    const rest = b.y;
    check(p.ballInLane() === b, 'served ball rolls down onto the plunger');
    for (let q = 0; q < 1; q += DT) { p.pull = q; p.step(); }
    check(rest - b.y > 1.5, `ball follows the plunger back (${(rest - b.y).toFixed(2)} in)`);
    let lost = 0, back = 0;
    for (let pw = 0; pw < 0.35; pw += 0.01) {
      const w = new Physics(buildTable(), undefined, rnd), c = w.serve();
      run(w, 1.2); w.plunge(pw);
      run(w, 0.5);
      const done = run(w, 8, () => (w.ballInLane() && ++back) || c.x < 9.4 || !w.balls.length);
      if (done === null) { lost++; console.log('   stuck at', pw.toFixed(2), c.x, c.y); }
    }
    check(lost === 0 && back > 3, `weak launches return to the plunger or enter play (${back} returned, ${lost} stuck)`);
  }

  // 1. Plunger sweep.
  console.log('PLUNGER power -> first thing reached');
  const plunge = [];
  for (let pw = 0; pw <= 1.001; pw += 0.1) {
    let first = null;
    const p = new Physics(buildTable(), (k, id) => { if (!first && !['plunge', 'wall'].includes(k)) first = typeof id === 'string' ? id : k; }, rnd);
    p.serve(); run(p, 1.2); p.plunge(pw);
    run(p, 5, () => first);
    plunge.push(first); console.log('  ', pw.toFixed(1), first ?? 'returned to plunger');
  }
  check(plunge.filter((f) => f?.startsWith('rust')).length >= 3 && plunge.at(-1)?.startsWith('orbit'), 'plunger reaches RUST lanes');

  // 3. Scoop lifts the ball to the platform, platform drains to the right inlane.
  {
    const p = new Physics(buildTable(), undefined, rnd);
    const b = p.addBall(0, 28.4);
    check(run(p, 8, () => b.layer === 1) !== null, 'scoop lifts ball to platform');
    check(run(p, 12, () => b.layer === 0 && !b.rail) !== null, 'platform returns ball to playfield');
  }

}

// 2. Flipper shots: ball rolls out of an inlane, flip at different moments.
const shots = (side, layer) => {
  const res = {};
  for (let i = 0; i < 160; i++) {
    let first = null, armed = false;
    const p = new Physics(buildTable(), (k, id, b) => {
      if (first || !armed || ['wall', 'inlane'].includes(k)) return;
      if (k === 'ramp') { first = 'pending ' + id; b.want = id; } else first = typeof id === 'string' ? id : k;
    }, rnd);
    const s = side === 'left' ? -1 : 1;
    const b = layer ? p.addBall(s * 4.7, 36, 1) : p.addBall(s * 7.45, 12);
    if (!layer) b.vy = -12;
    const f = p.flippers.find((q) => q.side === side && q.layer === layer);
    // Wait for contact with the flipper, then flip after a varying delay.
    run(p, 3, () => Math.abs(b.x) < Math.abs(f.x) - 0.1);
    run(p, (i / 160) * 0.3); armed = true;
    p.setFlippers(side, true); run(p, 0.15); p.setFlippers(side, false);
    run(p, 3, () => first);
    if (first?.startsWith('pending')) {
      const id = first.slice(8); first = null;
      run(p, 4, () => first || (!b.rail));
      first = b.layer === 1 || (id === 'leftRamp' && b.y < 15) ? id + ' MADE' : id + ' short';
    }
    tally(res, first ?? 'nothing');
  }
  return res;
};
if (part === 'left') {
  const L = shots('left', 0);
  console.log('LEFT FLIPPER', L);
  check(L['rightRamp MADE'] >= 5, 'right ramp makeable from left flipper');
  check(L.orbitR >= 3, 'right orbit makeable');
  check(Object.keys(L).some((k) => k.startsWith('drop')), 'drop targets hittable');
}
if (part === 'right') {
  const R = shots('right', 0);
  console.log('RIGHT FLIPPER', R);
  check(R['leftRamp MADE'] >= 5, 'left ramp makeable from right flipper');
  check(R.spinner >= 3, 'left orbit / spinner makeable');
  check(Object.keys(R).some((k) => k.startsWith('drop')), 'drop targets hittable');
}
if (part === 'mini') {
  const M = shots('right', 1);
  console.log('MINI RIGHT', M);
  check(M.jackpot >= 3, 'platform jackpot makeable from right mini flipper');
}

if (part === 'soak') {
  // 4. Long soak with a simple robot player.
  const ev = {}, played = [];
  let escaped = 0;
  const t0 = performance.now();
  let sim = 0;
  for (let g = 0; g < 20; g++) {
    const p = new Physics(buildTable(), (k, id) => tally(ev, k === 'neon' ? id : k), rnd);
    p.serve(); run(p, 1.2); p.plunge(0.2 + rnd() * 0.8);
    let hold = { left: 0, right: 0 }, t = 0;
    for (; t < 90 && p.balls.length; t += DT) {
      const b = p.balls[0];
      for (const side of ['left', 'right']) {
        if (hold[side] > 0) { hold[side] -= DT; if (hold[side] <= 0) p.setFlippers(side, false); continue; }
        const f = p.flippers.find((q) => q.side === side && q.layer === b.layer), s = side === 'left' ? 1 : -1;
        const dx = (b.x - f.x) * s;
        if (!b.rail && dx > f.len * 0.45 && dx < f.len * 1.05 && b.y - f.y < 0.6 && b.y - f.y > -2 && rnd() < 0.02) {
          p.setFlippers(side, true); hold[side] = 0.15;
        }
      }
      if (p.ballInLane() && rnd() < 0.005) p.plunge(rnd());
      p.step();
      if (b.x < -10.6 || b.x > 12 || b.y > 44.6 || b.z > PLATFORM_Z + 4 || !Number.isFinite(b.x)) { escaped++; console.log('escaped', b.x, b.y, b.z); break; }
    }
    sim += t; played.push(t);
  }
  console.log('SOAK events', ev);
  const sorted = [...played].sort((a, b) => a - b);
  console.log(`  median ball ${sorted[10].toFixed(1)}s, max ${sorted[19].toFixed(1)}s, ${(sim / ((performance.now() - t0) / 1000)).toFixed(0)}x realtime`);
  check(escaped === 0, 'ball never leaves the table');
  check((ev.unstick || 0) < 4, `ball rarely sticks (${ev.unstick || 0} times in ${sim.toFixed(0)}s)`);
}
process.exit(failed ? 1 : 0);
