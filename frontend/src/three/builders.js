// Built-in 3D models made from three.js shapes. They work with no downloads.
// Real glTF models in public/models replace them by name (see docs/3D.md).
// Units are meters. Models stand on y=0 and face +x.
import * as THREE from "three";

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0, ...o });
const glass = () => mat(0x9fd3ff, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.7 });
const lamp = (c) => mat(c, { emissive: c, emissiveIntensity: 1 });
function mesh(geo, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
function group(...kids) { const g = new THREE.Group(); g.add(...kids); return g; }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r, r2, h, s = 24) => new THREE.CylinderGeometry(r, r2, h, s);
const ball = (r) => new THREE.SphereGeometry(r, 32, 16);
const cone = (r, h, s = 24) => new THREE.ConeGeometry(r, h, s);
function tilt(o, x = 0, y = 0, z = 0) { o.rotation.set(x, y, z); return o; }

function windows(base) {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = 128; cv.height = 256;
  const g = cv.getContext("2d");
  g.fillStyle = "#" + base.toString(16).padStart(6, "0");
  g.fillRect(0, 0, 128, 256);
  for (let y = 12; y < 250; y += 24) for (let x = 12; x < 120; x += 28) {
    g.fillStyle = (x * y) % 3 ? "#9fc4e6" : "#f3e08a";
    g.fillRect(x, y, 16, 14);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const SIZES = { car: 4.2, house: 6, tree: 5, person: 1.75, ufo: 6, rocket: 8, earth: 6,
  building: 16, boat: 6, ball: 1, cloud: 4, mountain: 10, road: 60, box: 1 };

export const builders = {
  car(c = 0xc0392b) {
    const paint = mat(c, { roughness: 0.3, metalness: 0.6 }), tire = mat(0x151515, { roughness: 0.9 });
    const wheel = (x, z) => tilt(mesh(cyl(0.38, 0.38, 0.3), tire, x, 0.38, z), Math.PI / 2);
    return group(mesh(box(4.2, 0.7, 1.8), paint, 0, 0.7, 0), mesh(box(2.2, 0.65, 1.6), glass(), -0.2, 1.37, 0),
      mesh(box(2, 0.08, 1.5), paint, -0.2, 1.74, 0),
      wheel(1.3, 0.9), wheel(1.3, -0.9), wheel(-1.3, 0.9), wheel(-1.3, -0.9),
      mesh(box(0.1, 0.2, 0.4), lamp(0xffe9a0), 2.1, 0.8, 0.55), mesh(box(0.1, 0.2, 0.4), lamp(0xffe9a0), 2.1, 0.8, -0.55));
  },
  house(c = 0xe8d9b5) {
    return group(mesh(box(6, 3, 5), mat(c), 0, 1.5, 0),
      tilt(mesh(cone(4.6, 2, 4), mat(0x8b3a2b), 0, 4, 0), 0, Math.PI / 4),
      mesh(box(0.1, 1.9, 1), mat(0x5a3a22), 3.02, 0.95, 0),
      mesh(box(0.1, 1, 1), glass(), 3.02, 1.8, 1.6), mesh(box(0.1, 1, 1), glass(), 3.02, 1.8, -1.6));
  },
  tree(c = 0x2f7d32) {
    const leaf = mat(c, { roughness: 0.9 });
    return group(mesh(cyl(0.25, 0.38, 2.4), mat(0x6b4a2b), 0, 1.2, 0),
      mesh(cone(1.8, 2.6), leaf, 0, 3, 0), mesh(cone(1.4, 2.2), leaf, 0, 4, 0), mesh(cone(0.9, 1.6), leaf, 0, 4.9, 0));
  },
  person(c = 0x2a6fdb) {
    const skin = mat(0xf0c8a0), pants = mat(0x2b2f3a), shirt = mat(c);
    return group(mesh(cyl(0.11, 0.1, 0.85), pants, 0, 0.42, 0.12), mesh(cyl(0.11, 0.1, 0.85), pants, 0, 0.42, -0.12),
      mesh(box(0.28, 0.6, 0.46), shirt, 0, 1.15, 0), mesh(cyl(0.07, 0.07, 0.6), shirt, 0, 1.15, 0.3),
      mesh(cyl(0.07, 0.07, 0.6), shirt, 0, 1.15, -0.3), mesh(ball(0.15), skin, 0, 1.62, 0));
  },
  ufo(c = 0x9aa5b1) {
    const lights = [0, 1, 2, 3, 4, 5].map((k) => mesh(ball(0.2), lamp(0xffe066),
      Math.cos((k / 6) * 2 * Math.PI) * 2.6, 3, Math.sin((k / 6) * 2 * Math.PI) * 2.6));
    const hull = mesh(ball(3), mat(c, { metalness: 0.8, roughness: 0.25 }), 0, 3, 0);
    hull.scale.set(1, 0.28, 1);
    return group(hull, mesh(ball(1.3), glass(), 0, 3.5, 0), ...lights);
  },
  rocket(c = 0xf2f2f2) {
    const red = mat(0xd63031), fin = (a) => tilt(mesh(box(0.1, 1.6, 1.2), red, Math.cos(a) * 1, 1, Math.sin(a) * 1), 0, -a);
    return group(mesh(cyl(0.9, 0.9, 5.2), mat(c, { metalness: 0.3, roughness: 0.4 }), 0, 3.2, 0),
      mesh(cone(0.9, 2), red, 0, 6.8, 0), mesh(ball(0.35), glass(), 0, 4.6, 0.8),
      fin(0), fin(Math.PI / 2), fin(Math.PI), fin(-Math.PI / 2));
  },
  earth() {
    const g = new THREE.IcosahedronGeometry(3, 5), p = g.attributes.position, col = [];
    const sea = new THREE.Color(0x1f5fa8), land = new THREE.Color(0x3f8f3f), ice = new THREE.Color(0xf2f6ff);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = Math.sin(x * 1.7 + z) * Math.cos(y * 1.9) + Math.sin(z * 2.3 + x * 0.8) * 0.6;
      const k = Math.abs(y) > 2.7 ? ice : n > 0.3 ? land : sea;
      col.push(k.r, k.g, k.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return group(mesh(g, mat(0xffffff, { vertexColors: true, roughness: 0.8 }), 0, 3, 0));
  },
  building(c = 0x6d7b8a) {
    const map = windows(c);
    return group(mesh(box(6, 16, 6), mat(map ? 0xffffff : c, { map, roughness: 0.5 }), 0, 8, 0));
  },
  boat(c = 0xb03a2e) {
    return group(mesh(box(6, 0.9, 2), mat(c), 0, 0.45, 0), (() => { const bow = tilt(mesh(cone(1, 1.2, 4), mat(c), 3.4, 0.45, 0), 0, 0, -Math.PI / 2); bow.scale.set(0.45, 1, 1); return bow; })(),
      mesh(box(1.6, 1.1, 1.4), mat(0xf4f4f4), -0.6, 1.4, 0), mesh(cyl(0.05, 0.05, 2.8), mat(0x333333), 1, 2.3, 0));
  },
  ball(c = 0xe74c3c) { return group(mesh(ball(0.5), mat(c, { roughness: 0.35 }), 0, 0.5, 0)); },
  cloud(c = 0xffffff) {
    const m = mat(c, { roughness: 1 });
    return group(mesh(ball(1), m, 0, 0, 0), mesh(ball(1.3), m, 1.2, 0.2, 0), mesh(ball(0.9), m, -1.2, -0.1, 0.2), mesh(ball(0.8), m, 0.3, 0.6, 0.5));
  },
  mountain(c = 0x7a7f86) {
    return group(mesh(cone(8, 10, 7), mat(c, { flatShading: true, roughness: 1 }), 0, 5, 0),
      mesh(cone(2.7, 3.4, 7), mat(0xffffff, { flatShading: true }), 0, 8.3, 0));
  },
  road(c = 0x33363b) {
    const dashes = Array.from({ length: 12 }, (_, k) => mesh(box(2, 0.02, 0.2), mat(0xf5f5f5), -27.5 + k * 5, 0.08, 0));
    return group(mesh(box(60, 0.06, 6), mat(c, { roughness: 0.95 }), 0, 0.03, 0), ...dashes);
  },
  box(c = 0x999999) { return group(mesh(box(1, 1, 1), mat(c), 0, 0.5, 0)); },
};
