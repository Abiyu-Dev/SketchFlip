// In-between frames for 3D scenes. Uses the same tween.js Catmull-Rom splines as the 2D blend.
import { Interpolation } from "@tweenjs/tween.js";

const ok = (v) => typeof v === "number" && Number.isFinite(v);
const sp = (a, b, p, n, t) => Interpolation.CatmullRom([ok(p) ? p : a, a, b, ok(n) ? n : b], (1 + t) / 3);
const mix = (a, b, p, n, t) => (ok(a) && ok(b) ? sp(a, b, p, n, t) : t < 0.5 ? a : b);

// Turn the short way round: 350 -> 10 degrees is a 20 degree move, not 340.
const wrap = (a, b) => a + ((((b - a + 180) % 360) + 360) % 360) - 180;

function vec(a, b, p, n, t) {
  if (!Array.isArray(a) || !Array.isArray(b)) return t < 0.5 ? a : b;
  return a.map((v, i) => mix(v, b[i], p?.[i], n?.[i], t));
}

const find = (list, id) => (list || []).find((o) => o.id === id);

function blendObject(a, b, p, n, t) {
  if (a.model !== b.model) return t < 0.5 ? a : b;
  const ry = wrap(a.ry ?? 0, b.ry ?? 0);
  return { ...(t < 0.5 ? a : b), pos: vec(a.pos, b.pos, p?.pos, n?.pos, t),
    scale: mix(a.scale ?? 1, b.scale ?? 1, p?.scale, n?.scale, t), ry: mix(a.ry ?? 0, ry, p?.ry, n?.ry, t) };
}

export function blend3d(a, b, t, prev, next) {
  if (!a || !b || t <= 0) return a;
  if (t >= 1) return b;
  const used = new Set(), objects = [];
  for (const o of a.objects || []) {
    const m = o.id ? find(b.objects, o.id) : null;
    if (!m) { objects.push({ ...o, alpha: 1 - t }); continue; }
    used.add(m.id);
    objects.push(blendObject(o, m, find(prev?.objects, o.id), find(next?.objects, o.id), t));
  }
  for (const o of b.objects || []) if (!used.has(o.id)) objects.push({ ...o, alpha: t });
  const ca = a.camera || {}, cb = b.camera || {}, cp = prev?.camera, cn = next?.camera;
  return { sky: t < 0.5 ? a.sky : b.sky, caption: t < 0.5 ? a.caption : b.caption, objects,
    camera: { pos: vec(ca.pos, cb.pos, cp?.pos, cn?.pos, t), look: vec(ca.look, cb.look, cp?.look, cn?.look, t),
      fov: mix(ca.fov ?? 45, cb.fov ?? 45, cp?.fov, cn?.fov, t) } };
}
