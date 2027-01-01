// Shared look of the bonus mini tables: a small cabinet with a room cut out of its lid.
// It borrows materials and reflections from the main table, so it loads in a blink.
import * as THREE from 'three';
import { Scene, V, sweep, circle, shapeOf } from '../scene.js';
import { ROOM, DRAIN } from './game.js';
import { mirror } from '../kit.js';

export class MiniScene extends Scene {
  constructor(host, physics) {
    super(host.renderer, physics.table, physics, { ...host.look3d, fog: null });
    this.host = host; this.scoreMaps = host.scoreMaps;
    this.paint = host.paint; this.steel = host.steel; this.rubber = host.rubber;
    this.scene.environment = host.scene.environment; this.scene.environmentIntensity = host.scene.environmentIntensity;
    this.plunger = new THREE.Object3D(); this.spring = new THREE.Object3D();   // there is no plunger here
    this.tall = 2;
    this.build();
  }

  popupArt(label, tier) { return this.host.popupArt(label, tier); }

  light(color, power, sky, ground) {
    this.hemi = new THREE.HemisphereLight(sky, ground, 1); this.scene.add(this.hemi);
    const key = this.key = new THREE.SpotLight(color, power, 0, 0.5, 0.6, 2);
    key.position.copy(V(-12, 6, 46)); key.target.position.copy(V(0, 13, 0));
    key.castShadow = true; key.shadow.camera.near = 20; key.shadow.camera.far = 80; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
    this.scene.add(key, key.target);
  }

  // Playfield, lid with the room cut out, and flippers.
  cabinet({ map, lid, trim, flipper, cap, rough = 0.7 }) {
    const field = this.pf = this.add(new THREE.PlaneGeometry(17.2, 25.9), new THREE.MeshStandardMaterial({ map, roughness: rough }), { receive: true });
    field.rotation.x = -Math.PI / 2; field.position.copy(V(0, 12.95, 0));
    const inside = [...ROOM, ...mirror(DRAIN).slice(1), ...DRAIN.slice(1).reverse()];
    const plate = shapeOf([[-9.6, -1], [9.6, -1], [9.6, 26.6], [-9.6, 26.6]]); plate.holes.push(new THREE.Path(inside.map((p) => new THREE.Vector2(...p))));
    const top = this.add(new THREE.ExtrudeGeometry(plate, { depth: 3.4, bevelEnabled: false }), lid, { cast: true, receive: true }); top.rotation.x = -Math.PI / 2; top.position.y = -2;
    this.add(sweep([...inside, inside[0]].map(([x, y]) => V(x, y, 1.42)), circle(0.12, 8)), trim, { cast: true });
    this.buildFlippers(flipper, cap);
  }

  // A flat lamp lying on the table.
  insert(geo, id, color, x, y, z = 0.04, extra) { const m = this.add(geo, this.lamp(id, color, extra), { receive: true }); m.rotation.x = -Math.PI / 2; m.position.copy(V(x, y, z)); return m; }
  // The ring every bumper lights up and pulls down when hit.
  ring(b, color) {
    const m = this.add(new THREE.TorusGeometry(b.r * 0.97, 0.13, 10, 36), this.lamp(b.id, color)); m.rotation.x = Math.PI / 2; m.position.copy(V(b.x, b.y, 0.75));
    this.bumperRings[b.id] = { ring: m, t: 0 }; return m;
  }

  // The whole table is always in view, with a gentle sway instead of a nodding head.
  setupHead() { this.fitCamera(); }
  setupClose() { this.fitCamera(); }
  updateClose(dt, time) { this.updateHead(dt, time); }
  updateHead(dt, time) { this.camera.position.copy(this.home); this.camera.position.x += Math.sin(time * 0.4) * 0.8; }
}
