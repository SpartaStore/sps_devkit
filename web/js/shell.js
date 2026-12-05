// SPS DEVKIT - dashboard shell: sidebar, topbar, page lifecycle, keyboard shortcuts.
import { h, mount, preserveFocus } from './core/dom.js';
import { icon, brandMark } from './core/icons.js';
import { t } from './core/i18n.js';
import { PAGES, canAccessPage } from './core/state.js';
import { iconButton, contextMenu, hasOpenModal, hasContextMenu } from './ui/components.js';
import { store, get, navigate, closeDashboard, closePanel, activeProject, setActiveProject } from './actions.js';
import { openPalette, isPaletteOpen, closePalette } from './ui/palette.js';
import { openHelp } from './ui/help.js';

import overview from './pages/overview.js';
import coordinates from './pages/coordinates.js';
import inspector from './pages/inspector.js';
import zones from './pages/zones.js';
import props from './pages/props.js';
import projects from './pages/projects.js';
import world from './pages/world.js';
import exportPage from './pages/export.js';
import settings from './pages/settings.js';

export const PAGE_DEFS = {
  overview: { mod: overview, icon: 'overview', title: 'Workspace', sub: 'Capture positions and build in the world' },
  coordinates: { mod: coordinates, icon: 'coordinates', title: 'Coordinates', sub: 'Copy or save your current position' },
  inspector: { mod: inspector, icon: 'inspector', title: 'Entity Inspector', sub: 'Read-only entity data via camera raycast' },
  zones: { mod: zones, icon: 'zones', title: 'Zone Builder', sub: 'Box, sphere and polygon zones' },
  props: { mod: props, icon: 'props', title: 'Prop Placement', sub: 'Local, non-networked previews' },
  projects: { mod: projects, icon: 'projects', title: 'Projects', sub: 'Organise everything you capture' },
  world: { mod: world, icon: 'world', title: 'World Tools', sub: 'Measure, grid, waypoint and street data' },
  export: { mod: exportPage, icon: 'export', title: 'Export', sub: 'Generate code from your saved work' },
  settings: { mod: settings, icon: 'settings', title: 'Settings', sub: 'Interface and output preferences' },
};

const GROUPS = [
  { pages: ['overview'] },
  { label: 'Tools', key: 'tools', pages: ['coordinates', 'inspector', 'zones', 'props', 'world'] },
  { label: 'Saved work', key: 'saved', pages: ['projects', 'export'] },
  { pages: ['settings'] },
];

let els = null;
let shownPage = null;
let pointerDown = false;
let pendingRender = false;

export function initShell(root) {
  els = {
    root,
    nav: h('nav', { class: 'nav', 'aria-label': 'Main' }),
    title: h('h1', { class: 'page-title' }),
    sub: h('div', { class: 'page-sub' }),
    projectChip: h('div', { class: 'topbar-project' }),
    content: h('main', { class: 'content', tabindex: '-1' }),
  };
  const sidebar = h('aside', { class: 'sidebar' },
    h('div', { class: 'brand' }, brandMark(30), h('div', { class: 'brand-text' },
      h('span', { class: 'brand-name' }, h('b', null, 'SPS '), h('span', { class: 'red' }, 'DEVKIT')), h('span', { class: 'brand-sub' }, 'Sparta Store'))),
    els.nav);
  const main = h('div', { class: 'main' },
    h('header', { class: 'topbar' },
      h('div', { class: 'topbar-heading' }, els.title, els.sub),
      h('div', { class: 'topbar-actions' },
        h('button', { type: 'button', class: 'search-trigger', 'data-tip': t('topbar.paletteTip', 'Search pages, actions and saved items'),
          onClick: () => openPalette({ openHelp: () => openHelp() }) },
        icon('search', 14), h('span', null, t('topbar.search', 'Search…')), h('span', { class: 'kbd' }, 'CTRL K')),
        els.projectChip,
        iconButton('info', `${t('topbar.help', 'Help')} (F1)`, () => openHelp(), { size: '' }),
        iconButton('close', `${t('common.close', 'Close')} (ESC)`, () => closeDashboard(), { size: '' }))),
    els.content);
  mount(root, sidebar, main);

  // defer re-renders while the user is dragging/clicking so controls are not replaced mid-interaction
  document.addEventListener('mousedown', () => { pointerDown = true; }, true);
  document.addEventListener('mouseup', () => {
    pointerDown = false;
    if (pendingRender) { pendingRender = false; setTimeout(renderPage, 0); }
  }, true);

  store.subscribe(onState);
  document.addEventListener('keydown', onKey);
  // a message may have opened the dashboard before the shell existed
  if (get().visible) onState(get(), ['visible']);
}

function renderNav() {
  const s = get();
  const items = [];
  for (const g of GROUPS) {
    const pages = g.pages.filter((id) => canAccessPage(s, id));
    if (!pages.length) continue;
    if (g.label) items.push(h('div', { class: 'nav-label' }, t(`nav.group.${g.key}`, g.label)));
    for (const id of pages) {
      const def = PAGE_DEFS[id];
      const label = t(`nav.${id}`, def.title);
      items.push(h('button', {
        type: 'button', class: ['nav-item', s.page === id && 'active', id === 'settings' && 'nav-settings'],
        'aria-current': s.page === id ? 'page' : null,
        'aria-label': label,
        title: label,
        onClick: () => navigate(id),
      }, icon(def.icon, 17), h('span', null, label)));
    }
  }
  mount(els.nav, items);
}

function renderTopbar() {
  const s = get();
  const def = PAGE_DEFS[s.page];
  els.title.textContent = t(`nav.${s.page}`, def.title);
  els.sub.textContent = t(`nav.sub.${s.page}`, def.sub);
  if (!canAccessPage(s, 'projects')) { mount(els.projectChip); return; }
  const p = activeProject();
  const chip = h('button', { type: 'button', class: 'project-chip', 'data-tip': t('topbar.activeProject', 'Active project - new items are saved here') },
    icon('projects', 14), h('span', null, p ? p.name : t('topbar.noProject', 'No active project')), icon('chevronDown', 12));
  chip.addEventListener('click', () => {
    const r = chip.getBoundingClientRect();
    const list = get().projects.map((x) => ({ label: x.name, icon: x.id === p?.id ? 'check' : 'projects', onClick: () => setActiveProject(x.id) }));
    contextMenu(r.left, r.bottom + 4, [...list, ...(list.length ? ['sep'] : []), { label: t('topbar.manage', 'Manage projects'), icon: 'edit', onClick: () => navigate('projects') }]);
  });
  mount(els.projectChip, chip);
}

function renderPage() {
  const s = get();
  const def = PAGE_DEFS[s.page];
  if (!def) return;
  const mod = def.mod;
  mod.rerender = () => renderPage();
  preserveFocus(els.content, () => {
    els.content.replaceChildren();
    try {
      mod.render(els.content);
    } catch (e) {
      console.error('[sps] render error', e);
      els.content.append(h('div', { class: 'notice error' }, `Render error: ${e.message}`));
    }
  });
}

function showPage() {
  const s = get();
  if (shownPage && shownPage !== s.page) PAGE_DEFS[shownPage]?.mod.onHide?.();
  const changed = shownPage !== s.page;
  shownPage = s.page;
  if (changed) {
    PAGE_DEFS[s.page].mod.onShow?.();
    els.content.scrollTop = 0;
    els.content.classList.remove('content-enter');
    void els.content.offsetWidth;
    els.content.classList.add('content-enter');
  }
  renderNav();
  renderTopbar();
  renderPage();
}

function hidePage() {
  if (shownPage) PAGE_DEFS[shownPage]?.mod.onHide?.();
  shownPage = null;
}

function onState(s, changed) {
  if (changed.includes('visible')) {
    els.root.hidden = !s.visible;
    if (s.visible) { showPage(); setTimeout(() => els.content.focus({ preventScroll: true }), 0); } else { closePalette(); hidePage(); }
    return;
  }
  if (!s.visible) return;
  if (changed.includes('page')) { showPage(); return; }
  if (changed.some((k) => ['perms', 'config'].includes(k))) renderNav();
  if (changed.some((k) => ['projects', 'settings', 'config', 'perms'].includes(k))) renderTopbar();
  const mod = PAGE_DEFS[s.page]?.mod;
  if (!mod) return;
  if (mod.liveKeys && changed.some((k) => mod.liveKeys.includes(k)) && mod.live) mod.live(els.content, s);
  if (mod.watch && changed.some((k) => mod.watch.includes(k))) {
    if (pointerDown) pendingRender = true; else renderPage();
  }
}

function onKey(e) {
  const s = get();
  if (e.key === 'Escape') {
    if (hasOpenModal() || hasContextMenu()) return; // handled by the dialog / menu
    if (s.panel) { e.preventDefault(); closePanel(); return; }
    if (s.visible) { e.preventDefault(); closeDashboard(); }
    return;
  }
  if (!s.visible || hasOpenModal() || isPaletteOpen()) return;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.key === 'p' || e.key === 'P')) {
    e.preventDefault();
    openPalette({ openHelp: () => openHelp() });
    return;
  }
  if (e.key === 'F1' || (e.key === '?' && !typing)) {
    e.preventDefault();
    openHelp();
    return;
  }
  if ((e.ctrlKey || e.altKey) && /^[1-9]$/.test(e.key)) {
    e.preventDefault();
    const page = PAGES[Number(e.key) - 1];
    if (page && canAccessPage(s, page)) navigate(page);
    return;
  }
  if (e.key === '/' && !typing) {
    const search = els.content.querySelector('.input-icon .input');
    if (search) { e.preventDefault(); search.focus(); }
  }
}
