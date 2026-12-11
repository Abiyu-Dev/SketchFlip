// Builds in-between frames from the AI's keyframes so motion looks smooth at 24-30 fps.
// Uses tween.js CatmullRom interpolation so speed stays continuous across keyframes.
import { Interpolation } from "@tweenjs/tween.js";

const NUM = ["x", "y", "r", "w", "size"];

function hex(c) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c || "");
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((d) => d + d).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function spline(a, b, p, n, t) {
  return Interpolation.CatmullRom([p ?? a, a, b, n ?? b], (1 + t) / 3);
}

function mixNum(a, b, p, n, t) {
  return typeof a === "number" && typeof b === "number" ? spline(a, b, p, n, t) : t < 0.5 ? a : b;
}

function mixColor(a, b, t) {
  const ca = hex(a), cb = hex(b);
  if (!ca || !cb) return t < 0.5 ? a : b;
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Same id is the same object. Shapes without an id match by position and type.
function find(list, s, idx, used) {
  const k = list.findIndex((x, j) => !used?.has(j) && (s.id ? x.id === s.id : j === idx && x.type === s.type));
  return k;
}

function mixShape(a, b, p, n, t) {
  if (a.type !== b.type) return t < 0.5 ? a : b;
  const o = { ...(t < 0.5 ? a : b) };
  for (const k of NUM) if (k in a && k in b) o[k] = mixNum(a[k], b[k], p?.[k], n?.[k], t);
  if (a.color || b.color) o.color = mixColor(a.color, b.color, t);
  if (a.fill && b.fill) o.fill = mixColor(a.fill, b.fill, t);
  if (Array.isArray(a.pts) && Array.isArray(b.pts) && a.pts.length === b.pts.length) {
    const ok = (q) => Array.isArray(q?.pts) && q.pts.length === a.pts.length;
    o.pts = a.pts.map((pt, i) => [0, 1].map((d) =>
      mixNum(pt[d], b.pts[i][d], ok(p) ? p.pts[i][d] : undefined, ok(n) ? n.pts[i][d] : undefined, t)));
  }
  return o;
}

export function blendFrames(a, b, t, prev, next) {
  if (!a || !b || t <= 0) return a;
  if (t >= 1) return b;
  const as = a.shapes || [], bs = b.shapes || [], used = new Set(), shapes = [];
  as.forEach((s, idx) => {
    const k = find(bs, s, idx, used);
    if (k < 0) return shapes.push({ ...s, alpha: 1 - t });
    used.add(k);
    const pi = prev ? find(prev.shapes || [], s, idx) : -1, ni = next ? find(next.shapes || [], s, idx) : -1;
    shapes.push(mixShape(s, bs[k], pi < 0 ? undefined : prev.shapes[pi], ni < 0 ? undefined : next.shapes[ni], t));
  });
  bs.forEach((s, k) => { if (!used.has(k)) shapes.push({ ...s, alpha: t }); });
  return { bg: mixColor(a.bg, b.bg, t), caption: t < 0.5 ? a.caption : b.caption, shapes };
}

// Frame to show at a fractional keyframe position. Holds the last keyframe at the end.
export function frameAt(frames, pos, smooth = true, mix = blendFrames) {
  const n = frames.length;
  if (!n) return undefined;
  const k = Math.min(n - 1, Math.max(0, Math.floor(pos)));
  if (!smooth || k >= n - 1) return frames[k];
  return mix(frames[k], frames[k + 1], pos - k, frames[k - 1], frames[k + 2]);
}
