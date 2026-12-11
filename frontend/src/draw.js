import rough from "roughjs";

const gens = new WeakMap();
const gen = (canvas) => gens.get(canvas) || gens.set(canvas, rough.canvas(canvas)).get(canvas);

function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 2246822507);
  return (Math.imul(n ^ (n >>> 13), 3266489909) >>> 0) % 2147483646 + 1;
}

// boil changes a few times per second, which gives the "boiling line" look of hand-drawn flipbooks.
export function draw(ctx, frame, index, boil = index) {
  ctx.globalAlpha = 1;
  ctx.fillStyle = frame?.bg || "#fffdf7";
  ctx.fillRect(0, 0, 800, 450);
  ctx.lineCap = ctx.lineJoin = "round";
  const rc = gen(ctx.canvas);
  (frame?.shapes || []).forEach((s, n) => {
    ctx.globalAlpha = Math.min(1, Math.max(0, s.alpha ?? 1));
    const color = s.color || "#222";
    if (s.type === "text") {
      ctx.fillStyle = color;
      ctx.font = `${s.size || 28}px 'Gochi Hand', cursive`;
      ctx.fillText(String(s.text ?? ""), s.x, s.y);
      return;
    }
    const o = { stroke: color, strokeWidth: s.w || 3, roughness: 1.2, bowing: 1.5,
      seed: hash(boil * 131 + n * 17 + 7), fill: s.fill, fillStyle: "solid" };
    if (s.type === "circle") rc.circle(s.x, s.y, s.r * 2, o);
    else if (Array.isArray(s.pts) && s.pts.length > 1) {
      if (s.closed) rc.polygon(s.pts, o); else rc.curve(s.pts, o);
    }
  });
  ctx.globalAlpha = 1;
}
