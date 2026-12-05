// SPS DEVKIT - application store + actions shared by all pages.
import { createStore } from './core/store.js';
import { initialState, DEFAULT_SETTINGS, canAccessPage, firstAllowedPage } from './core/state.js';
import { post } from './core/bridge.js';
import {
  createProject as newProject, createItem, cloneProject, validateProject, parseImport, errorText, LIMITS, newId,
} from './core/schema.js';
import { toast, copyWithFeedback } from './ui/components.js';
import { formatCoords } from './core/format.js';
import { t } from './core/i18n.js';

export const store = createStore(initialState());
export const get = () => store.get();

// ---------------------------------------------------------------- navigation
export function navigate(page) {
  const s = get();
  if (!canAccessPage(s, page)) { toast('error', t('toast.noPermission', 'You do not have permission for this page')); return; }
  store.set({ page });
}

export function closeDashboard() {
  if (!get().visible) return;
  store.set({ visible: false });
  post('close');
}

export function closePanel() {
  if (!get().panel) return;
  store.set({ panel: false });
  post('panel:close');
}

/** Start an in-world tool. The dashboard closes (Lua side) so the view is unobstructed. */
export async function startTool(name, opts = {}) {
  const res = await post('tool:start', { name, opts });
  if (res?.ok) store.set({ visible: false, panel: false });
  return res?.ok;
}
export const stopTool = () => post('tool:stop');

// ---------------------------------------------------------------- quick actions
/** Copy the player's current position in a coordinate format. */
export async function copyCurrent(format = 'vector4') {
  const r = await post('coords:get');
  if (!r?.ok) { toast('error', t('toast.noPermission', 'You do not have permission for this page')); return; }
  copyWithFeedback(formatCoords(r.coords, format, get().settings.precision), null, format);
}

/** Save the current position to the active project with an automatic name. */
export const quickSave = (name) => post('coords:quickSave', { name: name || '' });

/** Position of an item (zones use their center). */
export function itemPoint(it) {
  const d = it?.data || {};
  const c = it?.type === 'zone' ? d.center : d;
  return c && Number.isFinite(c.x) && Number.isFinite(c.y) ? c : null;
}

/** Put a GPS waypoint on the player's own map at an item. */
export async function setWaypoint(it) {
  const c = itemPoint(it);
  if (!c) return;
  const r = await post('world:setWaypoint', { x: c.x, y: c.y });
  if (r?.ok) toast('success', t('toast.waypoint', 'Waypoint set to "{name}"', { name: it.name }));
  else toast('error', t('toast.waypointFailed', 'Could not set the waypoint'));
}

/** Draw the active project (locations, props, entities as pins + zones) in the world. */
export async function syncShowInWorld(enabled = get().showInWorld) {
  const p = activeProject();
  const items = enabled && p ? p.items : [];
  const pins = items.filter((i) => i.type !== 'zone').map((i) => ({
    name: i.name, x: i.data.x, y: i.data.y, z: i.data.z,
    heading: i.type === 'prop' ? i.data.rotation?.z : i.data.heading,
  }));
  const zones = items.filter((i) => i.type === 'zone').map((i) => i.data);
  await Promise.all([
    post('locations:visualize', { enabled, pins }),
    post('zones:visualize', { enabled, zones }),
  ]);
}

export async function setShowInWorld(enabled) {
  store.set({ showInWorld: !!enabled });
  await syncShowInWorld(!!enabled);
  toast('info', enabled ? t('toast.showInWorldOn', 'Active project is shown in the world') : t('toast.showInWorldOff', 'World markers hidden'));
}

/** Remember a prop model in the recent list (persisted in settings). */
export function rememberModel(model) {
  const m = String(model || '').trim();
  if (!/^[\w-]{1,64}$/.test(m) || /^-?\d+$/.test(m)) return;
  const recent = [m, ...(get().settings.recentModels || []).filter((x) => x !== m)].slice(0, 12);
  saveSettings({ recentModels: recent });
}

// ---------------------------------------------------------------- settings
export function applySettings(settings) {
  const root = document.documentElement;
  root.style.setProperty('--ui-scale', String(settings.scale || 1));
  document.body.classList.toggle('reduced-motion', !!settings.reducedMotion);
}

export async function saveSettings(patch) {
  const settings = { ...get().settings, ...patch };
  store.set({ settings });
  applySettings(settings);
  const res = await post('settings:save', { settings });
  if (res?.ok && res.settings) store.set({ settings: { ...settings, ...res.settings } });
}

// ---------------------------------------------------------------- projects
export async function loadProjects() {
  const res = await post('projects:load');
  if (!res?.ok) return;
  const settings = { ...DEFAULT_SETTINGS, ...get().settings, ...(res.settings || {}) };
  // Lua serialises empty tables as {} or []; normalise both lists to arrays
  const projects = (Array.isArray(res.projects) ? res.projects : Object.values(res.projects || {}))
    .map((p) => ({ ...p, items: Array.isArray(p.items) ? p.items : Object.values(p.items || {}) }));
  if (settings.activeProject && !projects.some((p) => p.id === settings.activeProject)) settings.activeProject = null;
  if (!settings.activeProject && projects.length) settings.activeProject = projects[0].id;
  store.set({ projects, settings, projectsLoaded: true });
  applySettings(settings);
}

export const activeProject = () => get().projects.find((p) => p.id === get().settings.activeProject) || null;
export const findProject = (id) => get().projects.find((p) => p.id === id) || null;

function replaceProject(project) {
  const list = get().projects.slice();
  const i = list.findIndex((p) => p.id === project.id);
  if (i === -1) list.push(project); else list[i] = project;
  store.set({ projects: list });
}

/** Persist a project through Lua (validated there) and update the store. */
export async function saveProject(project, { quiet = false } = {}) {
  const local = validateProject(project);
  if (local.error) { toast('error', errorText(local.error)); return null; }
  const p = { ...local.value, updatedAt: Date.now() };
  const res = await post('projects:save', { project: p });
  if (!res?.ok) { toast('error', errorText(res?.error)); return null; }
  const saved = res.project || p;
  // Lua returns empty arrays as objects in some cases; normalise
  if (!Array.isArray(saved.items)) saved.items = Object.values(saved.items || {});
  replaceProject(saved);
  if (!quiet) toast('success', t('toast.projectSaved', 'Project saved'));
  return saved;
}

export async function createProject(name, description) {
  if (get().projects.length >= LIMITS.maxProjects) { toast('error', errorText('too_many_projects')); return null; }
  const p = await saveProject(newProject(name, description), { quiet: true });
  if (p) {
    await saveSettings({ activeProject: p.id });
    toast('success', t('toast.projectCreated', 'Project "{name}" created', { name: p.name }));
  }
  return p;
}

export async function updateProjectMeta(id, { name, description }) {
  const p = findProject(id);
  if (!p) return null;
  return saveProject({ ...p, name: name ?? p.name, description: description ?? p.description });
}

export async function duplicateProject(id) {
  const p = findProject(id);
  if (!p) return null;
  if (get().projects.length >= LIMITS.maxProjects) { toast('error', errorText('too_many_projects')); return null; }
  const copy = await saveProject(cloneProject(p), { quiet: true });
  if (copy) toast('success', t('toast.projectDuplicated', 'Project duplicated'));
  return copy;
}

export async function deleteProject(id) {
  const res = await post('projects:delete', { id });
  if (!res?.ok) { toast('error', errorText(res?.error)); return false; }
  const projects = get().projects.filter((p) => p.id !== id);
  store.set({ projects });
  if (get().settings.activeProject === id) await saveSettings({ activeProject: projects[0]?.id || null });
  toast('success', t('toast.projectDeleted', 'Project deleted'));
  return true;
}

export const setActiveProject = (id) => saveSettings({ activeProject: id });

/** Ensure there is an active project (creates "Unsorted" when none exists). */
async function ensureActiveProject() {
  let p = activeProject();
  if (p) return p;
  p = get().projects[0];
  if (p) { await setActiveProject(p.id); return p; }
  return createProject(t('projects.defaultName', 'Unsorted'), t('projects.defaultDesc', 'Created automatically for captured items.'));
}

export async function addItem(type, name, data, extra = {}) {
  const p = await ensureActiveProject();
  if (!p) return null;
  if (p.items.length >= LIMITS.maxItems) { toast('error', errorText('too_many_items')); return null; }
  const item = createItem(type, name, data, extra);
  const saved = await saveProject({ ...p, items: [...p.items, item] }, { quiet: true });
  if (saved) {
    if (saved.items.length === p.items.length) { toast('error', t('toast.itemRejected', 'The item was rejected by validation')); return null; }
    toast('success', t('toast.savedTo', 'Saved "{item}" to {project}', { item: item.name, project: saved.name }));
  }
  return saved ? item : null;
}

export async function updateItem(itemId, patch, projectId) {
  const p = projectId ? findProject(projectId) : get().projects.find((x) => x.items.some((i) => i.id === itemId));
  if (!p) return null;
  const items = p.items.map((it) => (it.id === itemId ? { ...it, ...patch, data: patch.data ? { ...patch.data } : it.data, updatedAt: Date.now() } : it));
  return saveProject({ ...p, items }, { quiet: true });
}

export async function removeItems(projectId, ids) {
  const p = findProject(projectId);
  if (!p) return null;
  const set = new Set(ids);
  return saveProject({ ...p, items: p.items.filter((it) => !set.has(it.id)) }, { quiet: true });
}

export async function duplicateItem(projectId, itemId) {
  const p = findProject(projectId);
  const it = p?.items.find((i) => i.id === itemId);
  if (!it) return null;
  const now = Date.now();
  const copy = { ...JSON.parse(JSON.stringify(it)), id: newId('i'), name: `${it.name} (copy)`.slice(0, LIMITS.name), createdAt: now, updatedAt: now };
  return saveProject({ ...p, items: [...p.items, copy] }, { quiet: true });
}

/** Import a project file. mode: 'new' (copy with fresh ids) | 'replace' (keep id, overwrite) */
export async function importProject(text, mode = 'new') {
  const parsed = parseImport(text);
  if (parsed.error) return { error: parsed.error };
  // Lua validates again (same rules) before anything is written
  const checked = await post('projects:validate', { project: parsed.value });
  if (checked && checked.ok === false) return { error: checked.error };
  let project = parsed.value;
  if (mode === 'new' || !findProject(project.id)) project = mode === 'new' ? cloneProject(project, project.name) : project;
  if (!findProject(project.id) && get().projects.length >= LIMITS.maxProjects) return { error: 'too_many_projects' };
  const saved = await saveProject(project, { quiet: true });
  if (!saved) return { error: 'project_invalid' };
  return { value: saved, warnings: parsed.warnings };
}

export async function resetAllData() {
  await post('data:reset');
  store.set({ projects: [], settings: { ...DEFAULT_SETTINGS } });
  applySettings(DEFAULT_SETTINGS);
}

export { firstAllowedPage };
