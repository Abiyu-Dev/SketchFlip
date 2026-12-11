import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { builders, SIZES } from "./builders.js";
import { manifest } from "./catalog.js";

const SKIES = {
  day: { sky: 0x9fd0f5, ground: 0x6aa56a, sun: 0xfff2d6, hemi: 1.0, sunI: 2.6, pos: [30, 45, 20] },
  sunset: { sky: 0xf4a261, ground: 0x5b6b4a, sun: 0xffb36b, hemi: 0.7, sunI: 2.2, pos: [50, 12, 10] },
  night: { sky: 0x0b1530, ground: 0x1c2b2b, sun: 0x8fa8ff, hemi: 0.35, sunI: 0.8, pos: [-20, 40, 15] },
  space: { sky: 0x02030a, ground: null, sun: 0xffffff, hemi: 0.25, sunI: 2.8, pos: [40, 20, 30] },
};

const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);

export class Stage {
  constructor(canvas, width = 800, height = 450) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 600);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x445544, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 });
    this.sun.shadow.bias = -0.0005;
    this.ground = new THREE.Mesh(new THREE.CircleGeometry(300, 48), new THREE.MeshStandardMaterial({ roughness: 1 }));
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.stars = this.makeStars();
    this.scene.add(this.hemi, this.sun, this.sun.target, this.ground, this.stars);
    this.objects = new Map(); // object id -> { group, model }
    this.glb = new Map(); // model name -> loaded scene
    this.loader = new GLTFLoader();
  }

  makeStars() {
    const p = [];
    for (let i = 0; i < 600; i++) {
      const a = Math.random() * 2 * Math.PI, b = Math.acos(2 * Math.random() - 1);
      p.push(250 * Math.sin(b) * Math.cos(a), 250 * Math.cos(b), 250 * Math.sin(b) * Math.sin(a));
    }
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const s = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false }));
    s.visible = false;
    return s;
  }

  // Loads any real .glb models the frames use. Call before playing or exporting.
  async preload(frames) {
    if (this.preloaded === frames) return;
    this.preloaded = frames;
    const man = await manifest();
    const names = new Set();
    for (const f of frames) for (const o of f?.objects || []) if (man[o?.model]) names.add(o.model);
    await Promise.all([...names].filter((n) => !this.glb.has(n)).map(async (n) => {
      try {
        const gltf = await this.loader.loadAsync("/models/" + encodeURIComponent(man[n]));
        const box = new THREE.Box3().setFromObject(gltf.scene), size = box.getSize(new THREE.Vector3());
        const big = Math.max(size.x, size.y, size.z) || 1;
        const wrap = new THREE.Group();
        gltf.scene.scale.setScalar((SIZES[n] || 2) / big);
        const b2 = new THREE.Box3().setFromObject(gltf.scene), c = b2.getCenter(new THREE.Vector3());
        gltf.scene.position.set(-c.x, -b2.min.y, -c.z);
        gltf.scene.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
        wrap.add(gltf.scene);
        this.glb.set(n, wrap);
      } catch { /* falls back to the built-in model */ }
    }));
  }

  build(name, color) {
    if (this.glb.has(name)) return this.glb.get(name).clone(true);
    const c = /^#[0-9a-f]{6}$/i.test(color || "") ? parseInt(color.slice(1), 16) : undefined;
    return (builders[name] || builders.box)(c);
  }

  render(frame) {
    const sky = SKIES[frame?.sky] || SKIES.day;
    this.scene.background = new THREE.Color(sky.sky);
    this.scene.fog = sky.ground ? new THREE.Fog(sky.sky, 80, 280) : null;
    this.ground.visible = !!sky.ground;
    if (sky.ground) this.ground.material.color.set(sky.ground);
    this.stars.visible = frame?.sky === "night" || frame?.sky === "space";
    this.hemi.intensity = sky.hemi;
    this.hemi.color.set(sky.sky === 0x02030a ? 0x8899cc : 0xffffff);
    this.sun.color.set(sky.sun);
    this.sun.intensity = sky.sunI;
    this.sun.position.set(...sky.pos);

    const cam = frame?.camera || {};
    const pos = cam.pos || [0, 4, 18], look = cam.look || [0, 1.5, 0];
    this.camera.position.set(num(pos[0]), num(pos[1], 4), num(pos[2], 18));
    this.camera.fov = Math.min(100, Math.max(15, num(cam.fov, 45)));
    this.camera.lookAt(num(look[0]), num(look[1]), num(look[2]));
    this.camera.updateProjectionMatrix();

    const seen = new Set();
    for (const o of frame?.objects || []) {
      const id = String(o.id ?? o.model);
      let e = this.objects.get(id);
      const real = this.glb.has(o.model);
      if (!e || e.model !== o.model || e.color !== o.color || e.real !== real) {
        if (e) this.scene.remove(e.group);
        e = { group: this.build(o.model, o.color), model: o.model, color: o.color, real };
        this.objects.set(id, e);
        this.scene.add(e.group);
      }
      const p = o.pos || [0, 0, 0];
      e.group.position.set(num(p[0]), num(p[1]), num(p[2]));
      e.group.rotation.set(0, (num(o.ry) * Math.PI) / 180, 0);
      e.group.scale.setScalar(Math.max(0.001, num(o.scale, 1)) * Math.max(0.001, num(o.alpha, 1)));
      e.group.visible = true;
      seen.add(id);
    }
    for (const [id, e] of this.objects) if (!seen.has(id)) e.group.visible = false;
    this.sun.target.position.set(0, 0, 0);
    this.renderer.render(this.scene, this.camera);
  }

  resize(w, h) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
  }

  dispose() {
    this.scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { m.map?.dispose(); m.dispose(); }); });
    this.renderer.dispose();
  }
}
