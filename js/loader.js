// The loading screen. Kept tiny so it shows before anything heavy arrives.
const $ = (id) => document.getElementById(id);

export function progress(fraction, label) {
  $('loadBar').style.transform = `translateX(${(Math.min(1, fraction) - 1) * 100}%)`;
  $('loadBox').setAttribute('aria-valuenow', Math.round(fraction * 100));
  if (label) $('loadText').textContent = label;
}
export function begin(label) { document.body.dataset.loading = ''; $('loader').hidden = false; progress(0, label); }
export function done() { delete document.body.dataset.loading; $('loader').hidden = true; }
export function fail(error) {
  console.error(error);
  document.body.dataset.loading = 'failed';
  $('loadText').textContent = /webgl/i.test(error?.message || '')
    ? 'This browser cannot show 3D graphics. Turn on hardware acceleration (WebGL) in its settings, then reload.'
    : 'Loading failed. Check your connection, then reload the page.';
}

// Let the browser paint the bar before the next heavy slice. The timer covers hidden tabs.
export const breathe = () => new Promise((next) => { requestAnimationFrame(() => setTimeout(next)); setTimeout(next, 80); });
