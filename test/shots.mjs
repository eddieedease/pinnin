// Headless layout check: can every shot be made, and does the ball ever get lost or stuck?
// Usage: node test/shots.mjs                  (all tables and parts, in parallel)
//        node test/shots.mjs rust soak 2      (one part of one table, with a seed)
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Physics, DT } from '../js/physics.js';

let failed = false;
const check = (ok, msg) => { console.log((ok ? '  ok    ' : '  FAIL  ') + msg); if (!ok) failed = true; };
const [tableId, part, seedArg] = process.argv.slice(2);
if (!part) {
  const jobs = [];
  for (const id of ['rust', 'pool']) for (const job of [['plunger'], ['left'], ['right'], ['mini'], ['soak', 1], ['soak', 2], ['soak', 3]]) jobs.push([id, ...job]);
  for (const id of ['city', 'paint', 'robot']) for (const job of [['plunger'], ['left'], ['right'], ['soak', 1], ['soak', 2], ['soak', 3]]) jobs.push([id, ...job]);
  jobs.push(['pool', 'upper'], ['book', 'plunger']);
  for (const page of [0, 1, 2]) jobs.push(['book', 'left', page], ['book', 'right', page], ['book', 'soak', page]);
  for (const id of ['rust', 'pool', 'book', 'city', 'paint', 'robot']) for (const s of [1, 2, 3]) jobs.push([id, 'story', s]);
  for (const id of ['rust', 'pool', 'book', 'city', 'paint', 'robot']) jobs.push([id, 'rules'], [id, 'solid'], [id, 'bonus']);
  const codes = [], run1 = (job) => new Promise((done) => {
    let out = '';
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...job.map(String)]);
    c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
    c.on('close', (code) => { console.log(`== ${job.join(' ')}\n${out}`); codes.push(code); done(); });
  });
  await Promise.all(Array.from({ length: Math.max(2, cpus().length - 1) }, async () => { while (jobs.length) await run1(jobs.shift()); }));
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
const { buildTable } = await import(`../js/${tableId}/layout.js`), rust = tableId === 'rust', book = tableId === 'book', city = tableId === 'city', paint = tableId === 'paint', robot = tableId === 'robot';
const PAGE = book ? Number(seedArg || 0) : 0;   // the pop-up book is checked page by page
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
  const plunge = [], fed = [];
  for (let pw = 0; pw <= 1.001; pw += 0.1) {
    let first = null;
    const p = new Physics(buildTable(), (k, id) => { if (!first && !['plunge', 'wall'].includes(k)) first = typeof id === 'string' ? id : k; }, rnd);
    const b = p.serve(); run(p, 1.2); p.plunge(pw);
    run(p, 5, () => first);
    // On Long Weekend a ball from the lanes must roll down to the upper flipper.
    if (tableId === 'pool' && first?.startsWith('sun')) fed.push(run(p, 6, () => Math.hypot(b.x - 8.3, b.y - 21.5) < 1.6) !== null);
    plunge.push(first); console.log('  ', pw.toFixed(1), first ?? 'returned to plunger');
  }
  const lane = { rust: 'rust', pool: 'sun', book: 'star', city: 'sky', paint: 'tag', robot: 'six' }[tableId];
  check(plunge.filter((f) => f?.startsWith(lane)).length >= 3 && plunge.at(-1)?.startsWith('orbit'), `plunger reaches the ${lane.toUpperCase()} lanes`);
  if (tableId === 'pool') check(fed.every(Boolean), 'lanes feed the upper flipper');

  // 3. The scoop sends the ball to the second level, which drains back to an inlane.
  if (city) for (const id of ['lift', 'garden', 'train']) {
    const p = new Physics(buildTable(), undefined, rnd), b = p.addBall(p.table.scoop.x, p.table.scoop.y - 0.2); b.exit = id;
    const t = run(p, 16, () => b.layer === 0 && !b.rail && !b.held && b.y < (id === 'lift' ? 25 : 13));
    check(t !== null, `the elevator delivers to ${id} (${t?.toFixed(1)}s)`);
  } else if (paint) {
    const p = new Physics(buildTable(), undefined, rnd), b = p.addBall(p.table.scoop.x, p.table.scoop.y - 0.2);
    check(run(p, 4, () => !b.rail && !b.held && b.y < 24) !== null, 'the ladder puts the ball back on the street');
  } else if (robot) {
    const p = new Physics(buildTable(), undefined, rnd), b = p.addBall(p.table.scoop.x, p.table.scoop.y - 0.2);
    check(run(p, 9, () => b.layer === 0 && !b.rail && !b.held && b.y < 13 && b.x < -6) !== null, 'the catapult throws the ball to the left inlane');
  } else if (book) {
    const p = new Physics(buildTable(), undefined, rnd), b = p.addBall(0, p.table.scoop.y - 0.2);
    check(run(p, 9, () => b.layer === 0 && !b.rail && !b.held && b.y < 13 && b.x < -7) !== null, 'the bookmark carries the ball to the left inlane');
  } else {
    const p = new Physics(buildTable(), undefined, rnd);
    const b = p.addBall(p.table.scoop.x, p.table.scoop.y - 0.2);
    check(run(p, 8, () => b.layer === 1) !== null, 'scoop sends the ball to the second level');
    check(run(p, 12, () => b.layer === 0 && !b.rail) !== null, 'second level returns the ball to the playfield');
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
    p.page = PAGE; p.time = rnd() * 20;
    if (city) { p.discs[0].angle = rnd() * 6; p.movers.forEach((m) => (m.down = i % 4 > 0)); }   // the Halo's buildings are sunk most of the time
    if (paint) p.movers[0].down = true;
    const s = side === 'left' ? -1 : 1;
    const b = layer ? p.addBall(s * 4.7, rust ? 36 : 18.4, 1) : p.addBall(s * 7.45, 12);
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
      first = b.layer === 1 || (b.y < 15) || (book && b.rail?.id.startsWith('ribbon')) ? id + ' MADE' : id + ' short';
    }
    tally(res, first ?? 'nothing');
  }
  return res;
};
if (book && (part === 'left' || part === 'right')) {
  const S = shots(part, 0), L = part === 'left', hit = (re) => Object.entries(S).reduce((n, [k, v]) => n + (re.test(k) ? v : 0), 0);
  console.log(`PAGE ${PAGE + 1} ${part.toUpperCase()} FLIPPER`, S);
  const ramp = [L && 'riverR', !L && 'stair', L ? 'wingR' : 'wingL'][PAGE];
  if (ramp) check(S[ramp + ' MADE'] >= 5, `${ramp} makeable from ${part} flipper`);
  if (PAGE === 1) check(hit(/^gate/) >= 8, 'castle gate hittable'); else check(S.scoop >= 3, 'bookmark makeable');
  if (PAGE === 0) check(hit(/^lantern/) >= 8, 'lanterns hittable');
  if (PAGE === 2) check(S.dragon >= 8, 'dragon hittable');
} else if (part === 'left') {
  const L = shots('left', 0);
  console.log('LEFT FLIPPER', L);
  const ramp = rust ? 'rightRamp' : city ? 'bridge' : paint ? 'over' : robot ? 'right' : 'coast';
  check(L[ramp + ' MADE'] >= 5, `${ramp} makeable from left flipper`);
  check(L.orbitR >= 3, 'right orbit makeable');
  if (city) { check(L.scoop >= 3, 'elevator makeable'); check(Object.keys(L).some((k) => k.startsWith('kiosk')), 'Halo buildings hittable'); } else if (paint) check(L.scoop >= 3, 'ladder makeable'); else if (robot) { check(L.scoop >= 3, 'catapult makeable'); check(L.shield >= 2, 'shield hittable'); } else check(Object.keys(L).some((k) => /^(drop|door)/.test(k)), 'drop targets hittable');
}
if (part === 'right' && !book) {
  const R = shots('right', 0);
  console.log('RIGHT FLIPPER', R);
  const ramp = rust ? 'leftRamp' : city ? 'helix' : paint ? 'roof' : robot ? 'left' : 'dive';
  check(R[ramp + ' MADE'] >= 5, `${ramp} makeable from right flipper`);
  check((R.spinner || R.orbitL) >= 3, 'left orbit makeable');
  if (paint) check(R.stand >= 3, 'captive ball hittable');
  if (robot) check(R.shield >= 3, 'shield hittable');
  if (rust) check(Object.keys(R).some((k) => k.startsWith('drop')), 'drop targets hittable');
}
if (part === 'mini') {
  const M = shots('right', 1);
  console.log('MINI RIGHT', M);
  check((M.jackpot || M.ladder) >= 3, 'second-level exit makeable from right mini flipper');
}
if (part === 'upper') {
  // Balls roll down the right lane onto the upper flipper; most well-timed flips should reach the garage doors.
  const res = {};
  for (let i = 0; i < 70; i++) {
    let first = null, armed = false;
    const p = new Physics(buildTable(), (k, id) => { if (armed && !first && k !== 'wall') first = typeof id === 'string' ? id.replace(/\d/, '') : k; }, rnd);
    const b = p.addBall(8.6 + (i % 5) * 0.18, 29); b.vy = -12;
    run(p, 3, () => b.y < 22.5); run(p, i * 0.005); armed = true;
    p.setFlippers('right', true); run(p, 0.12); p.setFlippers('right', false); run(p, 2, () => first);
    tally(res, first ?? 'nothing');
  }
  console.log('UPPER', res);
  check(res.door >= 12, 'garage doors makeable from the upper flipper');
}

if (part === 'soak') {
  // 4. Long soak with a simple robot player.
  const ev = {}, played = [];
  let escaped = 0;
  const t0 = performance.now();
  let sim = 0;
  for (let g = 0; g < 20; g++) {
    const p = new Physics(buildTable(), (k, id) => tally(ev, k === 'neon' ? id : k), rnd);
    p.page = PAGE; if (paint) p.movers[0].down = g % 3 > 0; if (robot) { for (const m of p.movers) m.down = g % 3 > 0; if (g % 2) p.off.add('shield'); } p.serve(); run(p, 1.2); p.plunge(0.2 + rnd() * 0.8);
    let hold = { left: 0, right: 0 }, t = 0;
    for (; t < 90 && p.balls.length; t += DT) {
      const b = p.balls[0];
      for (const side of ['left', 'right']) {
        if (hold[side] > 0) { hold[side] -= DT; if (hold[side] <= 0) p.setFlippers(side, false); continue; }
        const s = side === 'left' ? 1 : -1;
        for (const f of p.flippers.filter((q) => q.side === side && q.layer === b.layer)) {
          const dx = (b.x - f.x) * s;
          if (!b.rail && dx > f.len * 0.45 && dx < f.len * 1.05 && b.y - f.y < 0.6 && b.y - f.y > -2 && rnd() < 0.02) {
            p.setFlippers(side, true); hold[side] = 0.15;
          }
        }
      }
      if (p.ballInLane() && rnd() < 0.005) p.plunge(rnd());
      p.step();
      if (b.x < -10.6 || b.x > 12 || b.y > 44.6 || b.z > 10 || !Number.isFinite(b.x)) { escaped++; console.log('escaped', b.x, b.y, b.z); break; }
    }
    sim += t; played.push(t);
  }
  console.log('SOAK events', ev);
  const sorted = [...played].sort((a, b) => a - b);
  console.log(`  median ball ${sorted[10].toFixed(1)}s, max ${sorted[19].toFixed(1)}s, ${(sim / ((performance.now() - t0) / 1000)).toFixed(0)}x realtime`);
  check(escaped === 0, 'ball never leaves the table');
  check((ev.unstick || 0) < 4, `ball rarely sticks (${ev.unstick || 0} times in ${sim.toFixed(0)}s)`);
}
if (part === 'story') {
  // 5. The same robot plays the real rules: missions must be finishable, again and again.
  const rules = await import(`../js/${tableId}/rules.js`), Rules = rules.BookGame || rules.RustGame || rules.PoolGame || rules.CityGame || rules.PaintGame || rules.RobotGame, done = {};
  const calls = {}, view = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => tally(calls, k)) }), sound = { play: (n) => tally(calls, 'sound ' + n) };
  let g = null, multi = 0, stuck = 0, games = 0, bad = 0;
  const turned = {}, p = new Physics(buildTable(), (k, id, b) => { if (k === 'unstick') stuck++; g?.event(k, id, b); }, rnd);
  g = new Rules(p, view, sound, 'none');
  if (book) {
    const open = g.open.bind(g); g.open = (c) => { if (g.state === 'playing') tally(turned, c); open(c); };
    const end = g.end.bind(g); g.end = () => { end(); tally(done, g.ending.name); };
    const finish = g.finish.bind(g); g.finish = (kind) => { finish(kind); tally(done, `page ${g.chapter + 1} ${kind ? 'gentle' : 'bold'}`); };
  } else if (rust) {
    const car = g.view; for (const k of ['part', 'car', 'getaway']) { const was = view.onEvent; view.onEvent = (n, ...a) => { was?.(n, ...a); if (n === k) tally(done, k); }; } void car;
    const take = g.take.bind(g); g.take = (j) => { take(j); tally(done, 'start ' + j.id); };
    const mag = g.magnet.bind(g); g.magnet = (b) => { mag(b); tally(done, 'magnet'); };
    const step = g.progress.bind(g); g.progress = () => { const j = g.job; step(); if (!g.job) tally(done, 'done ' + j.id); };
  } else if (city) {
    const build = g.build.bind(g); g.build = (i, why) => { const was = g.festival; build(i, why); tally(done, rules.DISTRICTS[i].id); if (why) tally(done, why); if (g.festival && !was) tally(done, 'festival'); };
    const go = g.choose.bind(g); g.choose = () => { tally(done, 'to ' + rules.FLOORS[g.board.at].id); go(); };
  } else if (paint) {
    const collect = g.collect.bind(g); g.collect = (id, b) => { collect(id, b); tally(done, id); };
    for (const k of ['startChase', 'caught', 'finish', 'climb']) { const f = g[k].bind(g); g[k] = (...a) => { f(...a); tally(done, k); }; }
    const thr = g.throw.bind(g); g.throw = (...a) => { const n = g.done; thr(...a); tally(done, g.done > n ? 'letter' : 'wasted'); };
  } else if (robot) {
    for (const k of ['win', 'blast', 'dodge', 'fire']) { const f = g[k].bind(g); g[k] = (...a) => { tally(done, k === 'win' ? 'beat ' + g.rival.name : k); f(...a); }; }
  } else {
    const did = g.did.bind(g); g.did = (id) => { const n = g.ticked, gold = g.golden; did(id); if (g.ticked > n) tally(done, id); if (g.golden && !gold) tally(done, 'golden'); };
  }
  const hold = { left: 0, right: 0 }, minutes = 14;
  for (let t = 0; t < minutes * 60; t += DT) {
    if (g.state !== 'playing') { games++; g.start(); }
    if (p.ballInLane() && rnd() < 0.003) p.plunge(rnd());
    for (const side of ['left', 'right']) {
      if (hold[side] > 0) { if ((hold[side] -= DT) <= 0) p.setFlippers(side, false); continue; }
      for (const f of p.flippers) if (f.side === side) for (const b of p.balls) {
        const dx = (b.x - f.x) * (side === 'left' ? 1 : -1);
        if (!b.rail && dx > f.len * 0.4 && dx < f.len && b.y - f.y < 0.6 && b.y - f.y > -2.2 && rnd() < 0.03) { p.setFlippers(side, true); hold[side] = 0.15; }
      }
    }
    if (rust && g.claw) { const c = g.claw, want = [-6, -2, 2, 6].find((x, i) => !g.parts.has(['wheels', 'engine', 'armour', 'nitro'][i])) ?? 0; for (const side of ['left', 'right']) { const go = Math.abs(want - c.x) > 0.9 && (side === 'right') === want > c.x; p.setFlippers(side, go); hold[side] = go ? 0.01 : 0; } if (c.lift === 1 && Math.abs(want - c.x) < 0.9) { p.setFlippers('left', true); p.setFlippers('right', true); hold.left = hold.right = 0.1; g.flip('left'); tally(done, 'claw'); } }
    if (paint) { if (g.aim && rnd() < 0.0015) g.flip('left'); if ((t / DT | 0) % 1000 === 0) (done.cover ||= []).push(Math.round(g.cover * 100)); }
    if (robot && g.aim && rnd() < 0.0012) g.flip('left');
    if (g.board && rnd() < 0.001) g.flip(rnd() < 0.5 ? 'left' : 'right');
    p.step(); g.update(DT);
    if ((t / DT | 0) % 500 === 0) { const m = g.mission(); if (!m.title || !m.short || m.lines.some((l) => !l.text || /undefined|NaN/.test(l.text + m.note + m.short))) bad++; }
    if (p.balls.length > 1) multi += DT;
    if ((book && p.page !== g.chapter) || p.balls.length > 3 || p.balls.some((b) => b.x < -10.6 || b.x > 12 || b.y > 44.6 || !Number.isFinite(b.x))) bad++;
  }
  console.log(`STORY ${minutes} min, ${games} games, chapters opened`, turned, `multiball ${multi.toFixed(0)}s, best ${g.best}, freed ${stuck}`);
  if (done.cover) { const c = done.cover.sort((a, b) => a - b); done.cover = `median ${c[c.length >> 1]}%, 90th ${c[Math.floor(c.length * 0.9)]}%, max ${c.at(-1)}%`; }
  console.log('  missions', done, calls['sound bank'] ? `banked ${calls['sound bank']}, lost or late ${calls['sound blown'] || 0}` : '');
  check(bad === 0, 'page, balls, rules and mission panel always agree');
  if (book) check(turned[1] && turned[2], 'chapters one and two can be finished');
  if (rust) check(Object.entries(done).reduce((n, [k, v]) => n + (k.startsWith('start') ? v : 0), 0) >= 2, 'the job board gets used');
  if (tableId === 'pool') check(Object.keys(done).length >= 6, 'the to-do list can be ticked off');
  if (city) check(rules.DISTRICTS.every((d) => done[d.id]), 'every district can be built');
  if (paint) check(['pink', 'orange', 'yellow', 'green', 'blue', 'letter', 'startChase'].every((k) => done[k]), 'every can, tags and a chase');
  if (robot) check(['beat Bulwark', 'blast', 'dodge', 'fire'].every((k) => done[k]), 'a rival goes down, strikes, misses, and the catapult fires');
  check(stuck < 4, `ball rarely sticks (${stuck})`);
}
if (part === 'bonus') {
  // 8. The bonus table: a simple robot must score, and the ball must stay in the room and never stick.
  const m = await import(`../js/${tableId}/mini.js`), Rules = m.VaultGame || m.ArcadeGame || m.HollowGame || m.WindowGame || m.TrainGame || m.SpaceGame;
  const view = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}) }), counts = [], points = [], ends = [];
  let stuck = 0, bad = 0, served = 0;
  for (let i = 0; i < 24; i++) {
    let g = null;
    const p = new Physics(m.buildMini(), (k, id, b) => { if (k === 'unstick') stuck++; g?.event(k, id, b); }, rnd);
    const add = p.addBall.bind(p); p.addBall = (...a) => { served++; return add(...a); };
    g = new Rules(p, view, { play() {} }, rnd); g.start();
    const hold = { left: 0, right: 0 };
    for (let t = 0; !g.over && t < 60; t += DT) {
      for (const side of ['left', 'right']) {
        if (hold[side] > 0) { if ((hold[side] -= DT) <= 0) p.setFlippers(side, false); continue; }
        for (const f of p.flippers) if (f.side === side) for (const b of p.balls) {
          const dx = (b.x - f.x) * (side === 'left' ? 1 : -1);
          if (dx > f.len * 0.35 && dx < f.len * 1.05 && b.y - f.y < 0.7 && b.y - f.y > -2 && rnd() < 0.03) { p.setFlippers(side, true); hold[side] = 0.15; }
        }
      }
      p.step(); if (t / DT % 1 < 2) g.update(DT / 0.7);   // the game runs at 70% speed, the clock does not
      if (p.balls.some((b) => Math.abs(b.x) > 8 || b.y > 25.6 || !Number.isFinite(b.x))) bad++;
    }
    if (!g.over || /undefined|NaN/.test(JSON.stringify(g.mission()))) bad++;
    counts.push(g.count); points.push(g.points); ends.push(g.won);
  }
  const avg = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  console.log(`MINI goal counts ${counts.join(' ')}, average points ${avg(points).toFixed(0)}, won ${ends.filter(Boolean).length}/24, balls per game ${(served / 24).toFixed(1)}, freed ${stuck}`);
  check(bad === 0, 'the ball stays in the room and the clock ends the game');
  check(counts.filter(Boolean).length >= 18, 'the goal is reachable');
  check(stuck < 8, `ball rarely sticks (${stuck})`);
}
if (part === 'solid') {
  // 7. Ramps are solid from behind: a ball coming down the table never rolls out through a ramp entrance.
  const ghosts = {}; let n = 0, stuck = 0;
  for (const page of book ? [0, 1, 2] : [0]) for (let i = 0; i < 500; i++) {
    const p = new Physics(buildTable(), (k) => { if (k === 'unstick') stuck++; }, rnd); p.page = page; n++;
    const b = p.addBall((rnd() - 0.5) * 11, (tableId === 'pool' || city || paint || robot ? 37.5 : 34) + rnd() * 4); b.vx = (rnd() - 0.5) * 80; b.vy = (rnd() - 0.5) * 60;
    const inside = new Set();
    run(p, 3.5, () => {
      if (!p.balls.length || b.held) return true;
      for (const m of p.ramps) {
        if (!p.open(m.rail)) continue;
        const px = b.x - m.x, py = b.y - m.y, along = px * m.dx + py * m.dy, lat = Math.abs(px * m.dy - py * m.dx);
        if (b.rail || along > 2.4 || lat > m.rail.width + 0.2) inside.delete(m); else if (along > 1.6) inside.add(m);
        else if (along < 0.2 && inside.delete(m)) tally(ghosts, m.rail.id);
      }
    });
  }
  console.log('SOLID', n, 'balls, through ramps', ghosts, 'freed', stuck);
  check(!Object.keys(ghosts).length, 'no ball falls through a ramp from behind');
  check(stuck < n / 50, 'no ball gets stuck behind a ramp');
}
if (part === 'rules') {
  // 6. Missions step by step, with the shots fed in by hand.
  const rules = await import(`../js/${tableId}/rules.js`), Rules = rules.BookGame || rules.RustGame || rules.PoolGame || rules.CityGame || rules.PaintGame || rules.RobotGame;
  const view = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}) }), sound = { play() {} };
  const make = () => {
    let g = null;
    const p = new Physics(buildTable(), (k, id, b) => g?.event(k, id, b), rnd);
    g = new Rules(p, view, sound, 'none'); g.start(); p.balls.length = 0; g.ballA = p.addBall(0, 20); g.clock = 0;
    g.do = (kind, id, n = 1) => { for (let i = 0; i < n; i++) { g.clock = 0; g.event(kind, id, g.ballA); } };
    return g;
  };
  if (rust) {
    const g = make(), solve = {
      courier: () => { g.do('railEnd', 'leftRamp'); g.do('railEnd', 'rightRamp'); },
      power: () => { g.do('bumper', 'bumperL', 6); g.do('target', 'hackL0', 4); },
      smash: () => ['drop0', 'drop1', 'drop2'].forEach((d) => { g.p.dropDown[d] = true; g.do('drop', d); }),
      tail: () => g.do('orbit', 'orbitL', 3),
      heist: () => { for (const r of ['leftRamp', 'rightRamp']) g.do('railEnd', r); for (const o of ['orbitL', 'orbitR']) g.do('orbit', o); },
    };
    for (const j of rules.JOBS) {
      g.do('scoop'); check(g.board && g.ballA.held > 50, 'the lift opens the job board');
      g.board.i = g.open.indexOf(j); g.p.setFlippers('left', true); g.p.setFlippers('right', true); g.flip('left'); g.update(DT);
      check(g.job === j && g.ballA.held < 1, `both flippers take ${j.id}`);
      g.p.setFlippers('left', false); g.p.setFlippers('right', false); g.ballA.held = 0; g.p.resetDrops();
      solve[j.id](); check(g.loot >= j.pay && !g.job && g.dropsDown(), `${j.id} pays ${g.loot}`);
      const before = g.score, loot = g.loot; g.do('scoop'); check(g.loot === 0 && g.score - before === loot + 5000, 'loot is banked');
    }
    g.do('scoop'); check(g.job?.id === 'heist', 'four jobs lead to The Heist');
    solve.heist(); check(g.loot > 120000 && g.open.length === 4, `the heist pays ${g.loot} and the board is fresh`);
    g.lost(); check(g.loot === 0, 'losing the ball loses the loot');
    g.take(rules.JOBS[0]); g.pending = 0; for (let t = 0; t < 61; t += 0.1) g.update(0.1); check(!g.job, 'jobs run out of time');
    const press = (l, r) => { g.p.setFlippers('left', l); g.p.setFlippers('right', r); }, hang = () => { g.pending = 0; g.multiball = false; g.rest = 0; g.ballA.held = 0; g.update(DT); };
    hang(); check(!g.p.movers[0].down, 'between jobs the magnet hangs low');
    for (const [i, x] of [-6, -2, 2, 6].entries()) {
      hang(); g.do('mover', 'magnet', 3); check(!g.claw && g.charge === 3, 'three hits charge the magnet'); g.do('mover', 'magnet'); check(g.claw && g.ballA.held > 50, 'the next one picks up the ball');
      for (let t = 0; t < 8 && Math.abs(g.claw.x - x) > 0.6; t += DT) { press(g.claw.x > x, g.claw.x < x); g.update(DT); }
      press(true, true); g.flip('left'); press(false, false); check(!g.claw && g.parts.size === i + 1, `part ${i + 1} is on the car`);
    }
    g.loot = 5000; g.pending = 0; g.multiball = false; g.lost(); check(g.loot === 5000 && !g.parts.size, 'the getaway car saves the loot once'); g.lost(); check(g.loot === 0, 'and only once');
    hang(); g.p.step(); g.do('mover', 'magnet', 4); for (let t = 0; t < 10; t += DT) g.update(DT); check(!g.claw && g.ballA.held < 1, 'the crane lets go by itself');
    for (let t = 0; t < 3; t += DT) g.p.step(); check(g.ballA.z < 0.1 || g.p.balls.every((b) => b.z < 7), 'a dropped ball lands on the table');
  }
  if (tableId === 'pool') {
    const g = make(), balls = g.extra;
    for (const [k, id, n] of [['railEnd', 'dive', 2], ['railEnd', 'coast', 2], ['target', 'card', 4], ['lane', 'sun', 3]]) for (let i = 0; i < n; i++) g.do(k, k === 'railEnd' ? id : id + i);
    check(g.ticked === 4 && g.extra === balls + 1, 'four ticks earn an extra ball');
    for (let i = 0; i < 3; i++) g.do('target', 'shell' + i);
    g.do('bumper', 'beachBall', 10); g.do('scoop'); g.do('orbit', 'orbitL'); check(!g.golden, 'not before the last item'); g.do('orbit', 'orbitR');
    check(g.golden, 'a full list starts Golden Hour');
    g.pending = 0; g.p.balls.length = 0; g.save = 0; g.drained(); check(!g.golden && g.ticked === 0 && g.todo[0].need === 3 && g.ball === 1, 'then a longer list, on the extra ball');
  }
  if (city) {
    const g = make(), fill = { homes: () => g.do('railEnd', 'helix'), transit: () => g.do('railEnd', 'bridge'), energy: () => g.do('target', 'solar1'), parks: () => g.do('mover', 'kiosk0'), port: () => { g.ballA.vy = 50; g.do('orbit', 'orbitL'); } };
    const total = () => g.levels.reduce((a, b) => a + b, 0), finish = (skip) => { for (const d of rules.DISTRICTS) if (d.id !== skip) for (let n = 0; n < 40 && g.levels[rules.DISTRICTS.indexOf(d)] < 3; n++) fill[d.id](); };
    g.ballA.vy = -50; g.do('orbit', 'orbitL', 2); check(total() === 0, 'a ball falling down a side lane does not count');
    rules.FLOORS.forEach((f, at) => {
      g.do('scoop'); check(g.board && g.ballA.held > 50, 'the elevator waits for a choice');
      for (let i = 0; i < 2000 && (g.board.at !== at || g.board.t < 0.3); i++) g.update(DT);
      const before = total(), mult = g.mult, score = g.score; g.flip('left'); check(!g.board && g.ballA.exit === f.id && g.ballA.held < 1, `a flipper picks ${f.name}`);
      g.do('lift'); g.do('railEnd', f.id); if (at) g.do('railEnd', at === 1 ? 'bridge' : 'helix');
      check(at === 0 ? total() === before + 1 : total() === before, 'and only the plaza builds'); if (at === 1) check(g.mult === mult + 1, 'the garden raises the multiplier'); if (at === 2) check(g.score > score, 'the train pays');
    });
    g.ballA.ride = null; g.call = { i: 2, t: 9 }; const e = g.levels[2]; fill.energy(); check(g.levels[2] === e + 1 && !g.call, 'one shot answers a call');
    finish('homes'); check(!g.festival, 'not before the last floor'); finish(); check(g.festival && total() === 15 && g.bonusIn > 0 && g.extra === 1, 'fifteen floors start the festival, eight gave an extra ball');
    g.extra = 0; g.pending = 0; g.p.balls.length = 0; g.save = 0; g.drained(); check(!g.festival && total() === 0 && g.city === 2 && g.ball === 2, 'then a new, bigger city');
  }
  if (paint) {
    const g = make(), scrub = g.p.movers[0], can = { pink: () => { g.ballA.vy = 50; g.do('orbit', 'orbitL'); }, orange: () => g.do('railEnd', 'roof'), yellow: () => g.do('captive', 'stand'), green: () => g.do('railEnd', 'over'), blue: () => { g.ballA.vy = 50; g.do('orbit', 'orbitR'); } };
    const aimAt = (i) => { for (let k = 0; k < 9000 && !(g.aim?.wait <= 0 && Math.floor(g.aim.u * 5) === i); k++) g.update(DT); g.flip('left'); };
    g.ballA.vy = -50; g.do('orbit', 'orbitL'); check(!g.cans.length, 'a ball falling down a side lane brings no can');
    g.do('scoop'); check(!g.aim, 'no cans, no throwing');
    for (const k in can) can[k](); check(g.cans.length === 5, 'five shots, five cans');
    g.do('scoop'); check(g.aim && g.ballA.held > 50, 'the ladder waits for a throw'); aimAt(3); check(g.letters[3] === 'pink' && g.cans.length === 4 && g.aim, 'a flipper throws the first can at the right letter');
    aimAt(3); check(g.done === 1 && g.cans.length === 3, 'a second can on the same letter is wasted'); check(!g.aim && g.ballA.held < 1, 'two throws per climb'); g.ballA.held = 0; g.do('scoop'); aimAt(1); aimAt(0); check(g.done === 3 && g.extra === 1, 'the third letter gives an extra ball');
    g.ballA.held = 0; g.do('scoop'); aimAt(2); check(g.done === 4 && !g.aim && g.ballA.held < 1, 'out of cans, back to the street'); g.ballA.held = 0; g.ballA.y = 20;
    const wait = (until, max = 60) => { for (let t = 0; t < max && !until(); t += 0.02) { g.ballA.rail = null; g.ballA.held = 0; g.update(0.02); } };
    wait(() => g.chase); check(g.chase && !scrub.down, 'four letters bring out Sergeant Scrub');
    g.do('captive', 'stand'); g.do('railEnd', 'roof'); check(!g.chase && scrub.down && g.heat === 0 && g.done === 4, 'a doughnut and a roof shake him off');
    g.heat = 2; g.calm = 0; wait(() => g.chase); wait(() => !g.chase); check(g.done === 3 && g.letters[2] === null, 'caught: the last letter is scrubbed off');
    g.brush(0, 16, 4, 1); const c = g.cover; g.brush(0, 16, 2, 0); check(c > g.cover && g.cover > 0, 'paint and mop both count');
    for (const k in can) can[k](); g.do('scoop'); aimAt(2); check(!g.party, 'not before the last letter'); aimAt(4); check(g.party && g.bonusIn > 0, 'the fifth letter starts the block party');
    g.extra = 0; g.pending = 0; g.p.balls.length = 0; g.save = 0; g.drained(); check(!g.party && g.done === 0 && g.word === rules.WORDS[1] && g.ball === 2, 'then a fresh wall with a new word');
  }
  if (robot) {
    const g = make(), R = rules.RIVALS, go = (s) => { for (let t = 0; t < s; t += 0.02) { g.ballA.rail = null; g.ballA.held = 0; g.update(0.02); } }, gate = () => !g.p.off.has('shield');
    g.ballA.y = 15; check(!gate(), 'the ring is open between fights'); go(4); check(gate() && g.rest === 0, 'then the shield closes');
    g.do('target', 'core'); check(g.core === R[0].core, 'the core is safe behind the shield'); g.do('target', 'shield', 2); check(gate(), 'two hits are not enough'); g.do('target', 'shield'); check(!gate() && g.open, 'the third breaks the shield');
    g.ballA.hook = 'left'; g.do('railEnd', 'left'); check(g.power === 1, 'a ramp charges the fists'); g.do('target', 'core'); check(g.at5 === 1 && g.power === 0, 'a charged hit does double damage and wins'); go(4);
    check(g.drones && gate(), 'the second rival brings drones'); g.do('target', 'shield', 5); check(g.shield === 3, 'which guard the shield'); g.do('mover', 'drone0'); g.do('mover', 'drone1'); check(!g.drones, 'until they are shot down');
    g.ballA.hook = 'left'; g.do('railEnd', 'left'); g.ballA.hook = 'right'; g.do('railEnd', 'right'); check(g.shield === 2, 'two different ramps land a one-two punch'); g.power = 0;
    g.do('target', 'bolt0'); g.do('target', 'bolt1'); g.do('target', 'bolt2'); g.do('target', 'bolt3'); check(g.mult === 2, 'four bolts add armour');
    g.wind = 8.5; go(1); check(g.warning > 0, 'the rival gives a warning'); g.ballA.vy = 50; g.do('orbit', 'orbitL'); check(g.warning === 0 && g.mult === 2, 'a side lane dodges the blow'); g.wind = 0.1; go(0.3); check(g.mult === 1, 'too late: armour lost'); g.wind = 0.1; go(0.3); check(g.shield === 3, 'without armour the rival repairs');
    for (const [u, n] of [[0, 3], [0.4, 2], [-0.9, 1]]) check(rules.timing(u) === n, `catapult timing: ${n} damage`);
    g.ballA.held = 0; g.do('scoop'); check(g.aim && g.ballA.held > 50, 'the catapult waits'); for (let k = 0; k < 9000 && !(g.aim.t > 0.35 && Math.abs(g.aim.u) < 0.1); k++) g.update(DT); g.flip('left'); check(!g.aim && g.ballA.punch === 3 && g.ballA.held < 1, 'a flipper fires it');
    g.ballA.held = 0.01; let flew = false; for (let t = 0; t < 8 && !(flew && !g.ballA.rail); t += DT) { g.p.step(); g.update(DT); flew ||= !!g.ballA.rail; } check(g.open && g.ballA.punch === 0, 'a perfect throw lands three damage'); check(!g.ballA.rail && g.power === 0, 'and comes home without charging the fists');
    const beat = () => { const i = g.at5; for (let k = 0; k < 200 && g.at5 === i && !g.parade; k++) { g.rest = 0; g.sendDrones(false); g.do('target', g.open ? 'core' : 'shield'); } };
    beat(); check(g.extra === 1 && g.at5 === 2, 'the second win gives an extra ball'); g.rest = 0; g.do('target', 'shield', 3); g.do('target', 'core'); check(g.shield === 1 && g.core === 2, 'Echo grows its shield back');
    beat(); check(g.bonusIn > 0 && g.at5 === 3, 'the third win opens the bonus table'); beat(); check(!g.parade, 'not before the last one'); beat(); check(g.parade && g.bonusIn > 0, 'the fifth win starts the parade');
    g.extra = 0; g.pending = 0; g.p.balls.length = 0; g.save = 0; g.drained(); check(!g.parade && g.season === 2 && g.at5 === 0 && g.maxShield === 4 && g.ball === 2, 'then a harder season');
    const h = make(); h.rest = 0; h.shield = 0; h.show(); h.ballA.x = -0.6; h.ballA.y = 27; h.shield = 1; h.show(); check(h.p.off.has('shield'), 'the shield never locks a ball in'); h.ballA.y = 15; h.show(); check(!h.p.off.has('shield'), 'and closes once it is out');
  }
  if (book) for (let n = 0; n < 8; n++) {
    const g = make(), way = [n & 1, n & 2, n & 4].map(Boolean), told = []; let page;
    view.turnTo = (c, text) => { page = text; told.push(text); };
    const solve = [[() => g.do('railEnd', 'riverR', 3), () => { for (let i = 0; i < 4; i++) g.do('target', 'lantern' + i); }],
      [() => ['gate0', 'gate1', 'gate2'].forEach((d) => { g.p.dropDown[d] = true; g.do('drop', d); }), () => g.do('railEnd', 'stair', 3)],
      [() => g.do('mover', 'dragon', 4), () => g.do('railEnd', 'wingL', 3)]];
    way.forEach((gentle, c) => { solve[c][Number(gentle)](); g.do('scoop'); g.do('lift'); });
    const want = rules.ENDINGS[way.filter(Boolean).length];
    check(g.ending === want && page[0] === want.text && told.every((t) => t.length === 2 && t.every(Boolean)), `${way.map((w) => (w ? 'gentle' : 'bold')).join(', ')}: ${want.name}`);
  }
}
process.exit(failed ? 1 : 0);
