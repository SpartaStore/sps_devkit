// SPS DEVKIT - NUI bootstrap
import { $ } from './core/dom.js';
import { IS_FIVEM, post } from './core/bridge.js';
import { loadLocale, t } from './core/i18n.js';
import { reduce } from './core/state.js';
import { setLimits } from './core/schema.js';
import { formatCoords } from './core/format.js';
import { formatPropPlacement } from './core/exporters.js';
import { initToasts, initModals, initContextMenu, initTooltips, toast, copyWithFeedback } from './ui/components.js';
import { initHud } from './ui/hud.js';
import { initShell } from './shell.js';
import { store, get, loadProjects, addItem, updateItem, applySettings, syncShowInWorld } from './actions.js';

const SIDE_EFFECTS = {
  toast: (d) => toast(d?.kind || 'info', d?.message),
  copy: (d) => copyWithFeedback(d?.text ?? '', null, d?.label),
  copyFormat: (d) => {
    if (!d?.data) return;
    const p = get().settings.precision;
    const text = d.format === 'prop' ? formatPropPlacement(d.data, { precision: p }) : formatCoords(d.data, d.format, p);
    copyWithFeedback(text, null, d.format);
  },
  'project:addItem': (d) => {
    if (!d || !d.type || !d.data) return;
    addItem(d.type, d.name || d.type, d.data, { description: d.description, category: d.category });
  },
  'project:updateItem': async (d) => {
    if (!d?.id) return;
    const saved = await updateItem(d.id, { data: d.data, ...(d.name ? { name: d.name } : {}) });
    if (saved) toast('success', t('toast.zoneUpdated', 'Zone updated'));
  },
  open: () => { if (!get().projectsLoaded) loadProjects(); },
};

function onMessage(event) {
  const msg = event.data;
  if (!msg || typeof msg !== 'object' || typeof msg.action !== 'string') return;
  const patch = reduce(get(), msg.action, msg.data);
  if (patch) store.set(patch);
  const fx = SIDE_EFFECTS[msg.action];
  if (fx) {
    try { fx(msg.data); } catch (e) { console.error('[sps] message handler', msg.action, e); }
  }
}

async function boot() {
  if (!IS_FIVEM) {
    // Browser preview only. The mock module is not part of the FiveM resource files.
    const mock = await import('../dev/mock.js');
    mock.install();
  }

  initToasts($('#toasts'));
  initModals($('#modals'));
  initContextMenu($('#ctx'));
  initTooltips($('#tooltip'));
  window.addEventListener('message', onMessage);

  const config = await post('init');
  if (config && config.version) {
    setLimits(config);
    store.set({ config, perms: config.perms || get().perms });
    if (config.coordinates?.DefaultPrecision != null) store.set({ settings: { ...get().settings, precision: config.coordinates.DefaultPrecision, hints: config.ui?.ShowHints !== false, scale: config.ui?.DefaultScale || 1 } });
    applyTheme(config.ui?.Theme);
  }
  await loadLocale(config?.locale || 'en');
  applySettings(get().settings);

  initShell($('#shell'));
  initHud({ hud: $('#hud'), overlay: $('#overlay'), panel: $('#panel') });

  // Keep saved markers in sync with the active project.
  let syncTimer = null;
  store.subscribe((s, changed) => {
    if (s.showInWorld && (changed.includes('projects') || changed.includes('settings'))) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => syncShowInWorld(), 300);
    }
  });

  store.set({ ready: true });
  await post('ready');
  loadProjects();
}

/** Apply theme tokens from config (validated hex colours only). */
function applyTheme(theme) {
  if (!theme || typeof theme !== 'object') return;
  const map = { bg: '--bg', bg2: '--bg2', card: '--card', accent: '--accent', gold: '--gold', text: '--text', text2: '--text2', border: '--border', success: '--success' };
  const style = document.documentElement.style;
  for (const [key, cssVar] of Object.entries(map)) {
    const color = theme[key];
    if (typeof color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(color)) continue;
    style.setProperty(cssVar, color);
    if (key === 'accent') {
      const channels = color.slice(1).match(/../g).map((byte) => parseInt(byte, 16));
      style.setProperty('--accent-rgb', channels.join(', '));
    }
  }
}

boot().catch((e) => console.error('[sps] boot failed', e));
