// Seeded wobble gives the "boiling line" look of hand-drawn flipbooks.
function rng(seed) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2.4;
}

function path(ctx, pts, closed, j) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (!i) return ctx.moveTo(x + j(), y + j());
    const [px, py] = pts[i - 1];
    ctx.quadraticCurveTo((px + x) / 2 + j() * 2, (py + y) / 2 + j() * 2, x + j(), y + j());
  });
  if (closed) ctx.closePath();
}

export function draw(ctx, frame, index) {
  ctx.fillStyle = frame?.bg || "#fffdf7";
  ctx.fillRect(0, 0, 800, 450);
  ctx.lineCap = ctx.lineJoin = "round";
  const j = rng(index * 97 + 13);
  for (const s of frame?.shapes || []) {
    ctx.strokeStyle = s.color || "#222";
    ctx.lineWidth = s.w || 3;
    if (s.type === "text") {
      ctx.fillStyle = s.color || "#222";
      ctx.font = `${s.size || 28}px 'Gochi Hand', cursive`;
      ctx.fillText(String(s.text ?? ""), s.x, s.y);
      continue;
    }
    let pts = s.pts, closed = s.closed;
    if (s.type === "circle") {
      pts = Array.from({ length: 17 }, (_, i) => [
        s.x + s.r * Math.cos((i / 16) * 2 * Math.PI), s.y + s.r * Math.sin((i / 16) * 2 * Math.PI)]);
      closed = true;
    }
    if (!Array.isArray(pts)) continue;
    path(ctx, pts, closed, j);
    if (s.fill) { ctx.fillStyle = s.fill; ctx.fill(); }
    ctx.stroke();
  }
}
