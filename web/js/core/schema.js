// SPS DEVKIT - project schema (v1): creation, sanitisation, validation, migration.
// Mirrors shared/validation.lua. Lua re-validates everything before it is persisted.
import { validatePolygon, centroid } from './geometry.js';
import { normalizeHeading } from './format.js';

export const SCHEMA_VERSION = 1;
export const ITEM_TYPES = ['location', 'entity', 'zone', 'prop'];
export const ZONE_TYPES = ['box', 'sphere', 'poly'];
export const LIMITS = {
  name: 64, description: 500, category: 32, id: 48, coordAbs: 20000,
  maxItems: 500, maxVertices: 64, maxSize: 500, maxProjects: 50,
  maxImportBytes: 2 * 1024 * 1024,
};

export function setLimits(cfg = {}) {
  if (cfg.projects) {
    if (cfg.projects.MaxItemsPerProject) LIMITS.maxItems = cfg.projects.MaxItemsPerProject;
    if (cfg.projects.MaxProjects) LIMITS.maxProjects = cfg.projects.MaxProjects;
    if (cfg.projects.MaxNameLength) LIMITS.name = cfg.projects.MaxNameLength;
    if (cfg.projects.MaxDescriptionLength) LIMITS.description = cfg.projects.MaxDescriptionLength;
  }
  if (cfg.zones) {
    if (cfg.zones.maxVertices) LIMITS.maxVertices = cfg.zones.maxVertices;
    if (cfg.zones.maxSize) LIMITS.maxSize = cfg.zones.maxSize;
  }
}

let counter = 0;
export function newId(prefix = '') {
  counter = (counter + 1) % 0xffff;
  const rand = Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
  return `${prefix}${Date.now().toString(16)}${rand}${counter.toString(16).padStart(4, '0')}`;
}

/** Strip control chars and angle brackets, collapse whitespace, cap length. */
export function sanitizeString(s, max, multiline = false) {
  if (typeof s !== 'string') return null;
  let out = multiline
    ? s.replace(/\r\n/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '')
    : s.replace(/[\u0000-\u001F\u007F]/g, ' ');
  out = out.replace(/[<>]/g, '');
  if (!multiline) out = out.replace(/\s+/g, ' ');
  out = out.trim();
  if (max && out.length > max) out = Array.from(out).slice(0, max).join('').slice(0, max);
  return out;
}

export function sanitizeId(s) {
  if (typeof s !== 'string') return null;
  const out = s.replace(/[^\w-]/g, '');
  return out.length && out.length <= LIMITS.id ? out : null;
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
function n(v, lo, hi) {
  if (!isNum(v)) return null;
  if (lo != null && v < lo) return null;
  if (hi != null && v > hi) return null;
  return v;
}
const coord = (v) => n(v, -LIMITS.coordAbs, LIMITS.coordAbs);

export function vec3(t) {
  if (!t || typeof t !== 'object') return null;
  const x = coord(t.x), y = coord(t.y), z = coord(t.z);
  return x == null || y == null || z == null ? null : { x, y, z };
}

function rotation(t) {
  if (!t || typeof t !== 'object') return { x: 0, y: 0, z: 0 };
  return { x: n(t.x, -360, 360) ?? 0, y: n(t.y, -360, 360) ?? 0, z: n(t.z, -360, 360) ?? 0 };
}

const heading = (v) => normalizeHeading(n(v, -1e5, 1e5) ?? 0);
function optString(v, max) {
  if (v == null) return null;
  const s = sanitizeString(v, max);
  return s ? s : null;
}

function target(t) {
  if (!t || typeof t !== 'object') return null;
  const out = {
    label: optString(t.label, 64),
    icon: optString(t.icon, 64),
    event: optString(t.event, 96),
    distance: n(t.distance, 0.1, 50),
  };
  if (out.event && !/^[\w\-.:]+$/.test(out.event)) out.event = null;
  if (out.icon && !/^[\w\s-]+$/.test(out.icon)) out.icon = null;
  if (!out.label && !out.icon && !out.event && out.distance == null) return null;
  return out;
}

function primitiveBag(t, maxKeys = 48) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
  const out = {};
  let count = 0;
  for (const [k, v] of Object.entries(t)) {
    if (count >= maxKeys) break;
    if (!/^\w{1,32}$/.test(k)) continue;
    if (typeof v === 'string') out[k] = sanitizeString(v, 64);
    else if (isNum(v) || typeof v === 'boolean') out[k] = v;
    else continue;
    count++;
  }
  return out;
}

export function validateZone(d) {
  if (!d || typeof d !== 'object') return { error: 'zone_invalid' };
  const zt = d.zoneType;
  if (!ZONE_TYPES.includes(zt)) return { error: 'zone_type' };
  const out = { zoneType: zt, target: target(d.target) };
  if (zt === 'box') {
    const c = vec3(d.center);
    const w = n(d.width, 0.1, LIMITS.maxSize), l = n(d.length, 0.1, LIMITS.maxSize);
    let minZ = coord(d.minZ), maxZ = coord(d.maxZ);
    if (!c) return { error: 'zone_center' };
    if (w == null || l == null) return { error: 'zone_size' };
    if (minZ == null || maxZ == null) {
      const hgt = n(d.height, 0.1, 1000);
      if (hgt == null) return { error: 'zone_height' };
      minZ = c.z - hgt / 2; maxZ = c.z + hgt / 2;
    }
    if (maxZ - minZ < 0.1) return { error: 'zone_height' };
    Object.assign(out, { center: { x: c.x, y: c.y, z: (minZ + maxZ) / 2 }, width: w, length: l, heading: heading(d.heading), minZ, maxZ, height: maxZ - minZ });
  } else if (zt === 'sphere') {
    const c = vec3(d.center);
    const r = n(d.radius, 0.1, LIMITS.maxSize);
    if (!c) return { error: 'zone_center' };
    if (r == null) return { error: 'zone_size' };
    Object.assign(out, { center: c, radius: r });
  } else {
    if (!Array.isArray(d.points)) return { error: 'poly_invalid' };
    if (d.points.length > LIMITS.maxVertices) return { error: 'poly_too_many' };
    const pts = [];
    for (const p of d.points) {
      const x = coord(p?.x), y = coord(p?.y);
      if (x == null || y == null) return { error: 'poly_invalid' };
      pts.push({ x, y });
    }
    const err = validatePolygon(pts, LIMITS.maxVertices);
    if (err) return { error: err };
    const minZ = coord(d.minZ), maxZ = coord(d.maxZ);
    if (minZ == null || maxZ == null || maxZ - minZ < 0.1) return { error: 'zone_height' };
    const c = centroid(pts);
    Object.assign(out, { points: pts, minZ, maxZ, height: maxZ - minZ, center: { x: c.x, y: c.y, z: (minZ + maxZ) / 2 } });
  }
  return { value: out };
}

function validateLocation(d) {
  const c = vec3(d);
  if (!c) return { error: 'coords_invalid' };
  const out = { ...c, heading: heading(d.heading), ground: coord(d.ground), street: optString(d.street, 96), area: optString(d.area, 96), kind: optString(d.kind, 16) };
  if (d.rotation) out.rotation = rotation(d.rotation);
  return { value: out };
}

function validateEntity(d) {
  const c = vec3(d);
  if (!c) return { error: 'coords_invalid' };
  if (!['ped', 'vehicle', 'object'].includes(d.entityType)) return { error: 'entity_type' };
  const model = n(d.model, -2147483648, 4294967295);
  if (model == null) return { error: 'model_invalid' };
  return {
    value: {
      entityType: d.entityType, model: Math.floor(model), modelName: optString(d.modelName, 64),
      ...c, heading: heading(d.heading), rotation: rotation(d.rotation),
      plate: optString(d.plate, 16), props: primitiveBag(d.props),
    },
  };
}

function validateProp(d) {
  const c = vec3(d);
  if (!c) return { error: 'coords_invalid' };
  const hash = n(d.hash, -2147483648, 4294967295);
  const model = optString(d.model, 64);
  if (model && !/^[\w-]+$/.test(model)) return { error: 'model_invalid' };
  if (hash == null && !model) return { error: 'model_invalid' };
  return { value: { model, hash: hash == null ? null : Math.floor(hash), ...c, rotation: rotation(d.rotation), frozen: d.frozen !== false, collision: d.collision !== false } };
}

const DATA = { location: validateLocation, entity: validateEntity, zone: validateZone, prop: validateProp };

export function validateItem(it) {
  if (!it || typeof it !== 'object') return { error: 'item_invalid' };
  if (!ITEM_TYPES.includes(it.type)) return { error: 'item_type' };
  const id = sanitizeId(it.id);
  if (!id) return { error: 'item_id' };
  const name = optString(it.name, LIMITS.name);
  if (!name) return { error: 'item_name' };
  if (!it.data || typeof it.data !== 'object') return { error: 'data_invalid' };
  const r = DATA[it.type](it.data);
  if (r.error) return r;
  return {
    value: {
      id, type: it.type, name,
      description: sanitizeString(it.description ?? '', LIMITS.description, true) ?? '',
      category: optString(it.category, LIMITS.category),
      createdAt: n(it.createdAt, 0) ?? 0,
      updatedAt: n(it.updatedAt, 0) ?? 0,
      data: r.value,
    },
  };
}

export function migrate(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { error: 'project_invalid' };
  // accept the export wrapper produced by exportProject()
  if (p.format === 'sps_devkit.project' && p.project) p = p.project;
  if (p.schema == null) {
    if (!Array.isArray(p.items)) {
      const items = [];
      for (const [key, type] of [['locations', 'location'], ['entities', 'entity'], ['zones', 'zone'], ['props', 'prop']]) {
        if (Array.isArray(p[key])) for (const it of p[key]) if (it && typeof it === 'object') items.push({ type, ...it });
      }
      p = { ...p, items };
    }
    p = { ...p, schema: 1 };
  } else if (typeof p.schema !== 'number' || p.schema > SCHEMA_VERSION) {
    return { error: 'schema_unsupported' };
  }
  return { value: p };
}

/** Validate a project. Invalid items are dropped and reported in `warnings`. */
export function validateProject(input) {
  const m = migrate(input);
  if (m.error) return { error: m.error };
  const p = m.value;
  const id = sanitizeId(p.id);
  if (!id) return { error: 'project_id' };
  const name = optString(p.name, LIMITS.name);
  if (!name) return { error: 'project_name' };
  if (!Array.isArray(p.items)) return { error: 'project_items' };
  const warnings = [];
  const items = [];
  const seen = new Set();
  p.items.forEach((raw, i) => {
    if (items.length >= LIMITS.maxItems) { if (!warnings.some((w) => w.error === 'too_many_items')) warnings.push({ index: i, error: 'too_many_items' }); return; }
    const r = validateItem(raw);
    if (r.error) { warnings.push({ index: i, error: r.error, name: typeof raw?.name === 'string' ? raw.name.slice(0, 64) : undefined }); return; }
    if (seen.has(r.value.id)) { warnings.push({ index: i, error: 'item_duplicate' }); return; }
    seen.add(r.value.id);
    items.push(r.value);
  });
  return {
    value: {
      schema: SCHEMA_VERSION, id, name,
      description: sanitizeString(p.description ?? '', LIMITS.description, true) ?? '',
      createdAt: n(p.createdAt, 0) ?? 0,
      updatedAt: n(p.updatedAt, 0) ?? 0,
      items,
    },
    warnings,
  };
}

export function createProject(name, description = '') {
  const now = Date.now();
  return {
    schema: SCHEMA_VERSION, id: newId('p'),
    name: sanitizeString(name, LIMITS.name) || 'Untitled project',
    description: sanitizeString(description, LIMITS.description, true) || '',
    createdAt: now, updatedAt: now, items: [],
  };
}

export function createItem(type, name, data, extra = {}) {
  const now = Date.now();
  return {
    id: newId('i'), type,
    name: sanitizeString(name, LIMITS.name) || type,
    description: sanitizeString(extra.description ?? '', LIMITS.description, true) || '',
    category: extra.category ? sanitizeString(extra.category, LIMITS.category) : null,
    createdAt: now, updatedAt: now, data,
  };
}

/** Deep copy a project with fresh ids (used by duplicate and import-as-copy). */
export function cloneProject(p, newName) {
  const now = Date.now();
  return {
    ...structuredCloneSafe(p),
    id: newId('p'),
    name: sanitizeString(newName ?? `${p.name} (copy)`, LIMITS.name),
    createdAt: now, updatedAt: now,
    items: p.items.map((it) => ({ ...structuredCloneSafe(it), id: newId('i') })),
  };
}

function structuredCloneSafe(v) { return JSON.parse(JSON.stringify(v)); }

/** Wrapper used for project files. */
export function exportProject(p, version = '1.0.0') {
  return JSON.stringify({ format: 'sps_devkit.project', generator: `SPS DEVKIT ${version}`, schema: SCHEMA_VERSION, project: p }, null, 2);
}

/** Parse an imported file. Returns { value, warnings } or { error }. */
export function parseImport(text) {
  if (typeof text !== 'string' || !text.trim()) return { error: 'import_empty' };
  if (text.length > LIMITS.maxImportBytes) return { error: 'import_too_large' };
  let data;
  try { data = JSON.parse(text); } catch { return { error: 'import_not_json' }; }
  return validateProject(data);
}

export const ERROR_TEXT = {
  zone_invalid: 'Zone data is invalid', zone_type: 'Unknown zone type', zone_center: 'Zone center is missing',
  zone_size: 'Zone size is out of range', zone_height: 'Zone height must be at least 0.1 m (max Z above min Z)',
  poly_invalid: 'Polygon points are invalid', poly_too_few: 'A polygon needs at least 3 vertices',
  poly_too_many: 'Too many vertices', poly_duplicate: 'Two consecutive vertices are at the same position',
  poly_no_area: 'Polygon has no area', poly_self_intersect: 'Polygon edges cross each other',
  coords_invalid: 'Coordinates are missing or out of range', entity_type: 'Unknown entity type',
  model_invalid: 'Model is invalid', item_invalid: 'Item is invalid', item_type: 'Unknown item type',
  item_id: 'Item id is invalid', item_name: 'Item name is empty', item_duplicate: 'Duplicate item id',
  data_invalid: 'Item data is missing', project_invalid: 'Not a project file', project_id: 'Project id is invalid',
  project_name: 'Project name is empty', project_items: 'Project has no item list',
  schema_unsupported: 'This project was made with a newer SPS DEVKIT version', too_many_items: 'Item limit reached, remaining items skipped',
  import_empty: 'The import is empty', import_too_large: 'The file is too large', import_not_json: 'The file is not valid JSON',
  project_too_large: 'Project exceeds the size limit', too_many_projects: 'Project limit reached',
  no_permission: 'You do not have permission for this', not_active: 'The tool is not active',
};
export const errorText = (k) => ERROR_TEXT[k] || String(k || 'Unknown error');
