// SPS DEVKIT - command palette (CTRL+K): search pages, actions, projects and saved items.
import { h, clear } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { searchCommands, groupResults } from '../core/search.js';
import { formatCoords } from '../core/format.js';
import { PAGES, canAccessPage } from '../core/state.js';
import { post } from '../core/bridge.js';
import { kbd, copyWithFeedback } from './components.js';
import {
  get, navigate, startTool, setActiveProject, copyCurrent, quickSave, setWaypoint, setShowInWorld, activeProject,
} from '../actions.js';

const PAGE_TITLES = {
  overview: ['Workspace', 'overview'], coordinates: ['Coordinates', 'coordinates'], inspector: ['Entity Inspector', 'inspector'],
  zones: ['Zone Builder', 'zones'], props: ['Prop Placement', 'props'], projects: ['Projects', 'projects'],
  world: ['World Tools', 'world'], export: ['Export', 'export'], settings: ['Settings', 'settings'],
};
const TYPE_ICON = { location: 'location', entity: 'entity', zone: 'zones', prop: 'props' };

let openState = null;
export const isPaletteOpen = () => !!openState;

function buildCommands(extra) {
  const s = get();
  const can = (m) => !!s.perms?.[m];
  const cmds = [];
  const add = (c) => cmds.push(c);

  for (const p of PAGES) {
    if (!canAccessPage(s, p)) continue;
    add({ id: `page:${p}`, group: t('palette.pages', 'Pages'), title: t(`nav.${p}`, PAGE_TITLES[p][0]), icon: PAGE_TITLES[p][1], keywords: `go open ${p}`, run: () => navigate(p) });
  }
  if (can('coordinates')) {
    add({ id: 'copy:v4', group: t('palette.actions', 'Actions'), title: t('palette.copyV4', 'Copy my position (vector4)'), icon: 'copy', keywords: 'coords coordinates clipboard', run: () => copyCurrent('vector4') });
    add({ id: 'copy:v3', group: t('palette.actions', 'Actions'), title: t('palette.copyV3', 'Copy my position (vector3)'), icon: 'copy', keywords: 'coords coordinates clipboard', run: () => copyCurrent('vector3') });
    add({ id: 'copy:h', group: t('palette.actions', 'Actions'), title: t('palette.copyHeading', 'Copy my heading'), icon: 'copy', keywords: 'rotation direction', run: () => copyCurrent('heading') });
    if (canAccessPage(s, 'projects')) add({ id: 'save:loc', group: t('palette.actions', 'Actions'), title: t('palette.quickSave', 'Save my position to the active project'), icon: 'pin', keywords: 'location quick', run: () => quickSave() });
    add({ id: 'overlay', group: t('palette.actions', 'Actions'), title: t('palette.overlay', 'Toggle live coordinate overlay'), icon: 'eye', keywords: 'hud', run: () => post('coords:overlay', { enabled: !get().overlay }) });
  }
  if (can('inspector')) add({ id: 'tool:inspect', group: t('palette.tools', 'Tools'), title: t('palette.inspect', 'Start entity inspector'), icon: 'inspector', keywords: 'raycast entity model', run: () => startTool('inspector') });
  if (can('zones')) {
    add({ id: 'tool:box', group: t('palette.tools', 'Tools'), title: t('palette.box', 'New box zone'), icon: 'box', keywords: 'zone builder', run: () => startTool('zone', { zoneType: 'box' }) });
    add({ id: 'tool:sphere', group: t('palette.tools', 'Tools'), title: t('palette.sphere', 'New sphere zone'), icon: 'sphere', keywords: 'zone builder circle', run: () => startTool('zone', { zoneType: 'sphere' }) });
    add({ id: 'tool:poly', group: t('palette.tools', 'Tools'), title: t('palette.poly', 'New polygon zone'), icon: 'polygon', keywords: 'zone builder polyzone', run: () => startTool('zone', { zoneType: 'poly' }) });
  }
  if (can('props')) add({ id: 'tool:prop', group: t('palette.tools', 'Tools'), title: t('palette.prop', 'Place a prop'), icon: 'props', keywords: 'object model spawn preview', run: () => navigate('props') });
  if (can('world')) {
    add({ id: 'tool:measure', group: t('palette.tools', 'Tools'), title: t('palette.measure', 'Measure distance'), icon: 'ruler', keywords: 'distance heading', run: () => startTool('measure') });
    add({ id: 'grid', group: t('palette.actions', 'Actions'), title: t('palette.grid', 'Toggle coordinate grid'), icon: 'grid', keywords: 'world', run: () => post('world:grid', { enabled: !get().world?.grid }) });
  }
  if (activeProject()) {
    add({ id: 'world:show', group: t('palette.actions', 'Actions'), title: s.showInWorld ? t('palette.hideWorld', 'Hide project markers in the world') : t('palette.showWorld', 'Show active project in the world'), icon: 'eye', keywords: 'markers pins visualize zones', run: () => setShowInWorld(!get().showInWorld) });
  }
  add({ id: 'help', group: t('palette.help', 'Help'), title: t('palette.openHelp', 'Help for this page'), icon: 'info', keywords: 'guide how ? f1', run: () => extra.openHelp?.() });

  for (const p of s.projects) {
    if (p.id !== s.settings.activeProject) {
      add({ id: `proj:${p.id}`, group: t('palette.projects', 'Projects'), title: t('palette.switchTo', 'Switch to project: {name}', { name: p.name }), icon: 'projects', keywords: `project active ${p.description}`, run: () => setActiveProject(p.id) });
    }
  }
  const ap = activeProject();
  for (const it of ap?.items || []) {
    add({
      id: `item:${it.id}`, group: ap.name, title: it.name, icon: TYPE_ICON[it.type], keywords: `${it.type} ${it.category || ''} ${it.description || ''}`,
      hint: t('palette.itemHint', 'copy vector4'), item: it,
      run: () => copyWithFeedback(formatCoords(it.type === 'zone' ? it.data.center : it.data, 'vector4', get().settings.precision), null, it.name),
      alt: () => setWaypoint(it),
    });
  }
  return cmds;
}

export function openPalette(extra = {}) {
  if (openState) return;
  const root = document.getElementById('modals');
  const prevFocus = document.activeElement;
  const commands = buildCommands(extra);
  let results = commands;
  let active = 0;

  const inp = h('input', { class: 'palette-input', placeholder: t('palette.placeholder', 'Type a command, page, project or saved item…'), spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Search' });
  const list = h('div', { class: 'palette-list', role: 'listbox' });
  const footer = h('div', { class: 'palette-foot' },
    h('span', null, kbd('↑'), kbd('↓'), ' ', t('palette.navigate', 'navigate')),
    h('span', null, kbd('ENTER'), ' ', t('palette.run', 'run')),
    h('span', null, kbd('SHIFT'), '+', kbd('ENTER'), ' ', t('palette.waypoint', 'GPS waypoint (items)')),
    h('span', null, kbd('ESC'), ' ', t('common.close', 'Close')));
  const box = h('div', { class: 'palette', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'palette-search' }, icon('search', 18), inp), list, footer);
  const backdrop = h('div', { class: 'modal-backdrop palette-backdrop' }, box);

  const close = () => {
    if (!openState) return;
    openState = null;
    backdrop.remove();
    document.removeEventListener('keydown', onKey, true);
    try { prevFocus?.focus?.({ preventScroll: true }); } catch { /* ignore */ }
  };
  const run = (c, alt) => {
    close();
    if (!c) return;
    if (alt && c.alt) c.alt(); else c.run();
  };

  const render = () => {
    clear(list);
    if (!results.length) {
      list.append(h('div', { class: 'palette-empty' }, t('palette.none', 'No results')));
      return;
    }
    let lastGroup = null;
    results.forEach((c, i) => {
      if (c.group !== lastGroup) { list.append(h('div', { class: 'palette-group' }, c.group)); lastGroup = c.group; }
      const row = h('div', { class: ['palette-item', i === active && 'active'], role: 'option', 'aria-selected': String(i === active),
        onMousemove: () => { if (active !== i) { active = i; render(); } },
        onClick: (e) => run(c, e.shiftKey) },
      h('span', { class: 'list-icon' }, icon(c.icon || 'chevronRight', 15)),
      h('span', { class: 'palette-title' }, c.title),
      c.hint ? h('span', { class: 'palette-hint' }, c.hint) : null);
      list.append(row);
    });
    list.querySelector('.palette-item.active')?.scrollIntoView({ block: 'nearest' });
  };

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(results.length - 1, active + 1); render(); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); render(); return; }
    if (e.key === 'Enter') { e.preventDefault(); run(results[active], e.shiftKey); }
  };
  inp.addEventListener('input', () => { results = groupResults(searchCommands(commands, inp.value)); active = 0; render(); });
  backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
  document.addEventListener('keydown', onKey, true);
  root.append(backdrop);
  openState = { close };
  render();
  setTimeout(() => inp.focus(), 0);
}

export function closePalette() { openState?.close(); }

