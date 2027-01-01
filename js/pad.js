// Game controllers, read once per frame. Buttons follow the standard layout (Xbox names here):
// bumpers and triggers are the flippers, A plunges and confirms, B goes back, the left stick nudges.
const BUTTONS = { 0: 'A', 1: 'B', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 9: 'Start', 12: 'Up', 13: 'Down', 14: 'Left', 15: 'Right' };
const PUSH = 0.6, BACK = 0.35;     // how far the stick must go to count, and come back before it counts again
const FIRST = 0.4, REPEAT = 0.16;  // seconds before a held direction repeats in menus

export function padControls({ press, lift, stick, step }) {
  const down = new Set();
  let used = null, pushed = false, way = 0, wait = 0;

  function update(dt, inMenu) {
    const pads = document.hasFocus() ? [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected) : [];
    const on = new Set();
    for (const p of pads) for (const [i, name] of Object.entries(BUTTONS)) {
      const b = p.buttons[i];
      // Triggers are analogue: half a pull is enough, and a little less lets go.
      if (b && (b.pressed || b.value > (down.has(name) ? 0.25 : 0.4))) { on.add(name); used = p; }
    }
    for (const name of down) if (!on.has(name)) { down.delete(name); lift(name); }
    for (const name of on) if (!down.has(name)) { down.add(name); press(name); }

    let x = 0, y = 0;
    for (const p of pads) if (Math.hypot(p.axes[0], p.axes[1]) > Math.hypot(x, y)) { [x, y] = p.axes; if (Math.hypot(x, y) > PUSH) used = p; }
    const far = Math.hypot(x, y);
    if (far < BACK) pushed = false;
    if (!inMenu) { way = 0; if (far > PUSH && !pushed) { pushed = true; stick(x, -y); } return; }

    // Menus: stick or d-pad, one step at a time.
    const sx = on.has('Right') - on.has('Left') || (Math.abs(x) > PUSH ? Math.sign(x) : 0), sy = on.has('Down') - on.has('Up') || (Math.abs(y) > PUSH ? Math.sign(y) : 0), now = sx || sy;
    if (now) pushed = true;   // closing the menu with the stick held over is no nudge
    if (!now) way = 0;
    else if (now !== way) { way = now; wait = FIRST; step(now); }
    else if ((wait -= dt) <= 0) { wait = REPEAT; step(now); }
  }

  const rumble = (strong, weak, ms) => used?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => {});
  return { update, rumble };
}
