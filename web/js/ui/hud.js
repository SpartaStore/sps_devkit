// SPS DEVKIT - in-world HUD (no NUI focus), live coordinate overlay and the tool editor panel.
import { h, mount } from '../core/dom.js';
import { icon, brandMark } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { num } from '../core/format.js';
import { errorText } from '../core/schema.js';
import { badge, kbd, button, iconButton } from './components.js';
import { store, get, closePanel, stopTool } from '../actions.js';
import { renderZoneEditor } from '../pages/zones.js';
import { renderPropEditor } from '../pages/props.js';

let hudEl, overlayEl, panelEl, panelBody;

export function initHud({ hud, overlay, panel }) {
  hudEl = hud; overlayEl = overlay; panelEl = panel;
  panelBody = h('div', { class: 'content' });
  mount(panelEl,
    h('header', { class: 'topbar' },
      h('div', { class: 'col', style: { gap: 0 } }, h('div', { class: 'page-title', dataset: { panelTitle: '1' } }), h('div', { class: 'page-sub' }, t('panel.sub', 'The world stays visible. ESC returns to the tool.'))),
      h('div', { class: 'topbar-actions' }, iconButton('close', t('panel.back', 'Back to world (ESC)'), () => closePanel(), { size: '' }))),
    panelBody);
  store.subscribe(onState);
  onState(get(), ['hud', 'overlay', 'panel']);
}

function renderHud(s) {
  const d = s.hud;
  // hide the HUD while the dashboard or panel covers the screen
  hudEl.hidden = !d || s.visible || s.panel;
  if (hudEl.hidden) return;
  const info = (d.info || []).map(([k, v]) => h('div', { class: 'kv-row' }, h('span', { class: 'kv-key' }, k), h('span', { class: 'kv-val' }, v)));
  mount(hudEl,
    h('div', { class: 'hud-card' },
      h('div', { class: 'hud-head' }, brandMark(18), icon(d.tool === 'zone' ? 'zones' : d.tool === 'prop' ? 'props' : d.tool === 'measure' ? 'ruler' : 'inspector', 16),
        h('span', { class: 'hud-title' }, d.title), h('span', { class: 'hud-status' }, badge(d.status || '', d.status === 'VALID' || d.status === 'LOCKED' ? 'green' : 'red'))),
      h('div', { class: 'hud-info' }, info),
      d.error ? h('div', { class: 'hud-error' }, errorText(d.error)) : null),
    d.tool !== 'prop' ? h('div', { class: 'hud-crosshair' }) : null,
    d.hints && d.hints.length ? h('div', { class: 'hud-hints' }, d.hints.map((x) => h('span', { class: 'hud-hint' }, kbd(x.key), x.text))) : null);
}

function renderOverlay(s) {
  overlayEl.hidden = !s.overlay || s.visible;
  if (overlayEl.hidden || !s.coords) return;
  const c = s.coords;
  const p = s.settings.precision;
  const row = (k, v) => h('div', { class: 'row' }, h('span', { class: 'k' }, k), h('span', null, v));
  mount(overlayEl,
    h('div', { class: 'title' }, brandMark(16), 'SPS DEVKIT'),
    row('X', num(c.x, p)), row('Y', num(c.y, p)), row('Z', num(c.z, p)), row('H', num(c.heading, p)),
    c.ground != null ? row('GZ', num(c.ground, p)) : null,
    c.street ? h('div', { class: 'k', style: { marginTop: '.25rem', fontFamily: 'var(--font)', fontSize: '.72rem' } }, c.street) : null);
}

function renderPanel(s) {
  const tool = s.tool;
  const open = s.panel && (tool === 'zone' || tool === 'prop');
  panelEl.hidden = !open;
  if (!open) return;
  const title = panelEl.querySelector('[data-panel-title]');
  title.textContent = tool === 'zone' ? t('panel.zone', 'Zone editor') : t('panel.prop', 'Prop editor');
  const active = document.activeElement;
  const key = active && panelBody.contains(active) ? active.dataset.key : null;
  if (tool === 'zone' && s.zone) mount(panelBody, renderZoneEditor(s.zone, { compact: true }));
  else if (tool === 'prop' && s.prop) mount(panelBody, renderPropEditor(s.prop, { compact: true }));
  else mount(panelBody, h('div', { class: 'muted' }, '...'));
  panelBody.append(h('div', { class: 'row', style: { marginTop: '1rem' } },
    button(t('panel.back', 'Back to world (ESC)'), { kind: 'ghost', iconName: 'chevronRight', onClick: () => closePanel() }),
    h('span', { class: 'spacer' }),
    button(t('panel.exitTool', 'Exit tool'), { kind: 'danger', size: 'sm', onClick: () => { closePanel(); stopTool(); } })));
  if (key) panelBody.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
}

function onState(s, changed) {
  if (changed.some((k) => ['hud', 'visible', 'panel'].includes(k))) renderHud(s);
  if (changed.some((k) => ['overlay', 'coords', 'visible', 'settings'].includes(k))) renderOverlay(s);
  if (changed.some((k) => ['panel', 'zone', 'prop', 'tool'].includes(k))) renderPanel(s);
}

export const getState = get;
