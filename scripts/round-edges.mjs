// Post-processes beautiful-mermaid SVG: turns edge <polyline>s (class="edge")
// into <path>s whose bends are rounded with radius r (the "R value").
// The radius is clamped to half of each adjacent segment so curves never overlap.

export const DEFAULT_EDGE_RADIUS = 12;

export function parseEdgeRadius(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 200) {
    throw new Error(`--radius must be a number from 0 to 200 (got: ${value}).`);
  }
  return n;
}

function roundedPathData(pointsAttr, r) {
  const raw = pointsAttr.trim().split(/\s+/).map(p => p.split(',').map(Number));
  const p = raw.filter((q, i) => i === 0 || q[0] !== raw[i - 1][0] || q[1] !== raw[i - 1][1]);
  const fmt = n => +n.toFixed(2);
  let d = `M${fmt(p[0][0])},${fmt(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], [cx, cy] = p[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    if (rr <= 0) { d += ` L${fmt(bx)},${fmt(by)}`; continue; }
    const sx = bx - ((bx - ax) / l1) * rr, sy = by - ((by - ay) / l1) * rr;
    const ex = bx + ((cx - bx) / l2) * rr, ey = by + ((cy - by) / l2) * rr;
    d += ` L${fmt(sx)},${fmt(sy)} Q${fmt(bx)},${fmt(by)} ${fmt(ex)},${fmt(ey)}`;
  }
  const last = p[p.length - 1];
  return d + ` L${fmt(last[0])},${fmt(last[1])}`;
}

export function roundEdges(svg, radius = DEFAULT_EDGE_RADIUS) {
  if (!radius || radius <= 0) return svg;
  return svg.replace(/<polyline\b([^>]*?)\/>/g, (match, attrs) => {
    if (!/\bclass="edge"/.test(attrs)) return match;
    const pts = /\bpoints="([^"]*)"/.exec(attrs);
    if (!pts || pts[1].trim().split(/\s+/).length < 3) return match;
    const rest = attrs.replace(/\s*\bpoints="[^"]*"/, '');
    return `<path${rest} d="${roundedPathData(pts[1], radius)}" stroke-linejoin="round" stroke-linecap="round" />`;
  });
}
