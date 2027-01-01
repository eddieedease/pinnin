// Downloads every module with a progress bar, then starts the game.
import { progress, fail } from './loader.js';

// File sizes in KB weight the bar. "npm test" checks that this list is complete.
export const FILES = {
  'js/book/art.js': 27,
  'js/book/layout.js': 7,
  'js/book/paper.js': 6,
  'js/book/rules.js': 10,
  'js/book/scene.js': 47,
  'js/book/voice.js': 5,
  'js/grunge.js': 6,
  'js/robot/layout.js': 6, 'js/robot/scene.js': 35, 'js/robot/art.js': 13, 'js/robot/mech.js': 2, 'js/robot/figure.js': 18, 'js/robot/rules.js': 12, 'js/robot/voice.js': 5, 'js/robot/tune.js': 3, 'js/robot/mini.js': 2, 'js/robot/minilook.js': 5, 'js/paint/letters.js': 11,
  'js/paint/art.js': 26,
  'js/paint/layout.js': 6,
  'js/paint/mini.js': 2,
  'js/paint/minilook.js': 5,
  'js/paint/rules.js': 12,
  'js/paint/scene.js': 41,
  'js/paint/tune.js': 3,
  'js/paint/voice.js': 5,
  'js/city/art.js': 12,
  'js/city/layout.js': 6,
  'js/city/mini.js': 2,
  'js/city/minilook.js': 5,
  'js/city/rules.js': 10,
  'js/city/scene.js': 39,
  'js/city/voice.js': 4,
  'js/canvas.js': 1,
  'js/game.js': 4,
  'js/kit.js': 1,
  'js/main.js': 20,
  'js/mini/game.js': 3,
  'js/mini/scene.js': 3,
  'js/book/mini.js': 2,
  'js/book/minilook.js': 8,
  'js/pool/mini.js': 1,
  'js/pool/minilook.js': 6,
  'js/rust/mini.js': 2,
  'js/rust/minilook.js': 6,
  'js/physics.js': 17,
  'js/pool/art.js': 15,
  'js/pool/layout.js': 8,
  'js/pool/rules.js': 7,
  'js/pool/scene.js': 29,
  'js/pool/voice.js': 5,
  'js/rail.js': 3,
  'js/rust/art.js': 21,
  'js/rust/layout.js': 8,
  'js/rust/rules.js': 14,
  'js/rust/scene.js': 32,
  'js/rust/voice.js': 5,
  'js/scene.js': 26,
  'js/music.js': 7,
  'js/pad.js': 2,
  'js/book/tune.js': 3,
  'js/city/tune.js': 3,
  'js/pool/tune.js': 4,
  'js/rust/tune.js': 3,
  'js/touch.js': 2,
  'js/sound.js': 5,
  'js/tables.js': 6,
  'vendor/three/addons/postprocessing/EffectComposer.js': 9,
  'vendor/three/addons/postprocessing/MaskPass.js': 5,
  'vendor/three/addons/postprocessing/OutputPass.js': 4,
  'vendor/three/addons/postprocessing/Pass.js': 4,
  'vendor/three/addons/postprocessing/RenderPass.js': 4,
  'vendor/three/addons/postprocessing/ShaderPass.js': 3,
  'vendor/three/addons/postprocessing/UnrealBloomPass.js': 15,
  'vendor/three/addons/shaders/CopyShader.js': 1,
  'vendor/three/addons/shaders/LuminosityHighPassShader.js': 1,
  'vendor/three/addons/shaders/OutputShader.js': 2,
  'vendor/three/addons/utils/BufferGeometryUtils.js': 41,
  'vendor/three/three.core.js': 1466,
  'vendor/three/three.module.js': 659,
};
export const DOWNLOAD_SHARE = 0.45;   // the rest of the bar is for building the table

async function boot() {
  const total = Object.values(FILES).reduce((a, b) => a + b, 0);
  let got = 0;
  try { document.body.dataset.table = localStorage.getItem('edpin-table') || 'pool'; } catch { /* private mode */ }
  progress(0, 'Downloading');
  if (document.createElement('link').relList?.supports?.('modulepreload')) {
    await Promise.all(Object.entries(FILES).map(([file, kb]) => new Promise((next) => {
      const link = document.createElement('link');
      link.rel = 'modulepreload'; link.href = file;
      // A failed preload is not fatal here: the import below retries it and reports the error.
      link.onload = link.onerror = () => { got += kb; progress((got / total) * DOWNLOAD_SHARE); next(); };
      document.head.append(link);
    })));
  }
  const { start } = await import('./main.js');
  await start();
}
if (typeof document !== 'undefined') boot().catch(fail);
