// SPS DEVKIT - geometry (pure, mirrors shared/geometry.lua; unit-tested).

const EPS = 1e-9;

export function rotate2D(x, y, headingDeg = 0) {
  const r = (headingDeg * Math.PI) / 180;
  const c = Math.cos(r), s = Math.sin(r);
  return [x * c - y * s, x * s + y * c];
}

/** GTA heading (0 = +Y/north, 90 = -X/west) from a to b. */
export function headingBetween(ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  if (dx === 0 && dy === 0) return 0;
  let h = (Math.atan2(-dx, dy) * 180) / Math.PI;
  if (h < 0) h += 360;
  if (h >= 360) h -= 360;
  return h;
}

export const distance2D = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
export const distance3D = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, (b.z ?? 0) - (a.z ?? 0));

export function boxCorners(cx, cy, width, length, heading) {
  const hw = width / 2, hl = length / 2;
  return [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([x, y]) => {
    const [rx, ry] = rotate2D(x, y, heading);
    return { x: cx + rx, y: cy + ry };
  });
}

export function signedArea(points) {
  let a = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i], q = points[(i + 1) % points.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
}

export function centroid(points) {
  if (!points.length) return { x: 0, y: 0 };
  const s = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: s.x / points.length, y: s.y / points.length };
}

export function perimeter(points) {
  let p = 0;
  for (let i = 0; i < points.length; i++) p += distance2D(points[i], points[(i + 1) % points.length]);
  return p;
}

function orient(a, b, c) {
  const v = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y);
  if (Math.abs(v) < EPS) return 0;
  return v > 0 ? 1 : 2;
}
function onSegment(a, b, c) {
  return b.x <= Math.max(a.x, c.x) + EPS && b.x >= Math.min(a.x, c.x) - EPS
    && b.y <= Math.max(a.y, c.y) + EPS && b.y >= Math.min(a.y, c.y) - EPS;
}
export function segmentsIntersect(p1, q1, p2, q2) {
  const o1 = orient(p1, q1, p2), o2 = orient(p1, q1, q2), o3 = orient(p2, q2, p1), o4 = orient(p2, q2, q1);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(p1, p2, q1)) return true;
  if (o2 === 0 && onSegment(p1, q2, q1)) return true;
  if (o3 === 0 && onSegment(p2, p1, q2)) return true;
  if (o4 === 0 && onSegment(p2, q1, q2)) return true;
  return false;
}

export function isSelfIntersecting(points) {
  const n = points.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const adjacent = j === i + 1 || (i === 0 && j === n - 1);
      if (adjacent) continue;
      if (segmentsIntersect(points[i], points[(i + 1) % n], points[j], points[(j + 1) % n])) return true;
    }
  }
  return false;
}

/** Returns null when valid, otherwise an error key (same keys as the Lua side). */
export function validatePolygon(points, maxVertices = 64) {
  if (!Array.isArray(points)) return 'poly_invalid';
  if (points.length < 3) return 'poly_too_few';
  if (points.length > maxVertices) return 'poly_too_many';
  for (let i = 0; i < points.length; i++) {
    if (distance2D(points[i], points[(i + 1) % points.length]) < 0.01) return 'poly_duplicate';
  }
  if (isSelfIntersecting(points)) return 'poly_self_intersect';
  if (Math.abs(signedArea(points)) < 0.05) return 'poly_no_area';
  return null;
}

export function pointInPolygon(px, py, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const pi = points[i], pj = points[j];
    if ((pi.y > py) !== (pj.y > py) && px < ((pj.x - pi.x) * (py - pi.y)) / (pj.y - pi.y) + pi.x) inside = !inside;
  }
  return inside;
}
