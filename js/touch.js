// Touch controls. Left and right half of the screen work the flippers. With a ball waiting in the
// shooter lane, pull down and let go to plunge. A quick swipe up nudges the table.
const PULL = 14;       // pixels of downward drag before it counts as pulling the plunger
const SWIPE = 70;      // pixels upward, within a quarter of a second, for a nudge

export function touchControls({ playing, waiting, flip, pull, plunge, nudge }) {
  const touches = new Map();   // pointer id -> { side, x, y, at, pulling, nudged }
  const holds = (side) => [...touches.values()].some((t) => t.side === side && !t.pulling);
  const isTouch = (e) => e.pointerType !== 'mouse';
  const letGo = (t) => { if (!holds(t.side)) flip(t.side, false); };

  addEventListener('pointerdown', (e) => {
    if (!isTouch(e)) return;
    document.body.dataset.touch = '';
    if (!playing() || e.target.closest('button')) return;
    const side = e.clientX < innerWidth / 2 ? 'left' : 'right', first = !holds(side);
    touches.set(e.pointerId, { side, x: e.clientX, y: e.clientY, at: e.timeStamp, power: 0 });
    if (first) flip(side, true);
  });
  addEventListener('pointermove', (e) => {
    const t = touches.get(e.pointerId);
    if (!t || !playing()) return;
    const dy = e.clientY - t.y;
    if (!t.pulling && dy > PULL && waiting() && ![...touches.values()].some((o) => o.pulling)) { t.pulling = true; letGo(t); }
    if (t.pulling) { t.power = Math.min(1, Math.max(0, (dy - PULL) / (innerHeight * 0.28))); pull(t.power); }
    else if (!t.nudged && dy < -SWIPE && e.timeStamp - t.at < 250) { t.nudged = true; nudge(e.clientX - t.x); }
  });
  const end = (e) => {
    const t = touches.get(e.pointerId);
    if (!t) return;
    touches.delete(e.pointerId);
    if (!playing()) return;
    if (!t.pulling) return letGo(t);
    if (e.type === 'pointerup' && t.power > 0.03) plunge(t.power); else pull(0);
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  // No long-press menus or page scrolling while playing.
  addEventListener('contextmenu', (e) => { if ('touch' in document.body.dataset) e.preventDefault(); });

  return { clear: () => touches.clear() };
}
