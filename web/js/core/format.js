// SPS DEVKIT - coordinate formatting (pure, unit-tested).

export const COORD_FORMATS = [
  { id: 'vector2', label: 'vector2' },
  { id: 'vector3', label: 'vector3' },
  { id: 'vector4', label: 'vector4' },
  { id: 'vec3', label: 'vec3' },
  { id: 'vec4', label: 'vec4' },
  { id: 'lua', label: 'Lua table' },
  { id: 'json', label: 'JSON' },
  { id: 'xyz', label: 'Plain XYZ' },
  { id: 'heading', label: 'Heading' },
];

export function clampPrecision(p) {
  const n = Number.isFinite(+p) ? Math.round(+p) : 2;
  return Math.min(6, Math.max(0, n));
}

/** Fixed-decimal number string, never "-0.00", never NaN. */
export function num(v, precision = 2) {
  const p = clampPrecision(precision);
  const n = Number(v);
  if (!Number.isFinite(n)) return (0).toFixed(p);
  // round half away from zero (consistent with the Lua side)
  const m = 10 ** p;
  const r = Math.sign(n) * Math.round(Math.abs(n) * m) / m;
  const s = r.toFixed(p);
  return Number(s) === 0 ? (0).toFixed(p) : s;
}

export function normalizeHeading(h) {
  let x = Number(h) % 360;
  if (!Number.isFinite(x)) return 0;
  if (x < 0) x += 360;
  return x;
}

/**
 * Format a coordinate object { x, y, z, heading } into the requested format.
 * Throws on unknown formats so bugs surface in tests.
 */
export function formatCoords(c, format, precision = 2) {
  const x = num(c?.x, precision), y = num(c?.y, precision), z = num(c?.z, precision);
  const w = num(normalizeHeading(c?.heading ?? c?.w ?? 0), precision);
  switch (format) {
    case 'vector2': return `vector2(${x}, ${y})`;
    case 'vector3': return `vector3(${x}, ${y}, ${z})`;
    case 'vector4': return `vector4(${x}, ${y}, ${z}, ${w})`;
    case 'vec3': return `vec3(${x}, ${y}, ${z})`;
    case 'vec4': return `vec4(${x}, ${y}, ${z}, ${w})`;
    case 'lua': return `{ x = ${x}, y = ${y}, z = ${z}, heading = ${w} }`;
    case 'json': return `{"x": ${x}, "y": ${y}, "z": ${z}, "heading": ${w}}`;
    case 'xyz': return `${x}, ${y}, ${z}`;
    case 'heading': return w;
    default: throw new Error(`Unknown coordinate format: ${format}`);
  }
}

/** Rotation { x, y, z } → "vector3(p, r, y)". */
export function formatRotation(r, precision = 2, style = 'vector') {
  const fn = style === 'vec' ? 'vec3' : 'vector3';
  return `${fn}(${num(r?.x, precision)}, ${num(r?.y, precision)}, ${num(r?.z, precision)})`;
}

export function formatDistance(m, precision = 2) {
  return `${num(m, precision)} m`;
}

/** Hash → unsigned 0xHEX string. */
export function hashHex(hash) {
  const n = Number(hash);
  if (!Number.isFinite(n)) return '';
  return '0x' + ((n >>> 0).toString(16).toUpperCase().padStart(8, '0'));
}

/** Hash → signed 32-bit integer (how GetHashKey returns it in Lua). */
export function hashSigned(hash) {
  const n = Number(hash);
  return Number.isFinite(n) ? (n | 0) : 0;
}

export function timeAgo(ts, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const hr = Math.round(m / 60);
  if (hr < 48) return `${hr}h ago`;
  return `${Math.round(hr / 24)}d ago`;
}
