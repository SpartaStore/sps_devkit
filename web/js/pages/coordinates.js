// SPS DEVKIT - Live coordinates and saved locations.
import { h, $$ } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { COORD_FORMATS, formatCoords, num } from '../core/format.js';
import { post } from '../core/bridge.js';
import { canAccessPage } from '../core/state.js';
import { card, button, toggle, select, field, empty, copyWithFeedback, formDialog, iconButton } from '../ui/components.js';
import { store, get, addItem, saveSettings, activeProject, navigate, setWaypoint } from '../actions.js';

let format = 'vector4';
const current = () => get().coordsFrozen || get().coords;

async function saveLocation(coords) {
  if (!coords) return;
  const name = coords.street?.split(' / ')[0] || t('coords.defaultName', 'Location');
  const values = await formDialog({
    title: t('coords.saveTitle', 'Save location'), iconName: 'location',
    fields: [{ name: 'name', label: t('common.name', 'Name'), value: name, maxLength: 64 }],
    submitLabel: t('coords.saveToProject', 'Save to project'),
    validate: (value) => value.name.trim() ? null : t('common.nameRequired', 'A name is required'),
  });
  if (!values) return;
  await addItem('location', values.name, {
    x: coords.x, y: coords.y, z: coords.z, heading: coords.heading ?? 0,
    ground: coords.ground, street: coords.street, area: coords.area, rotation: coords.rotation, kind: 'player',
  });
}

export default {
  id: 'coordinates',
  watch: ['coordsFrozen', 'settings', 'overlay', 'projects', 'perms', 'config'],
  liveKeys: ['coords'],
  onShow() {
    post('coords:live', { enabled: true });
    if (!get().coords) post('coords:get').then((result) => result?.ok && store.set({ coords: result.coords }));
  },
  onHide() { post('coords:live', { enabled: false }); },

  render(root) {
    const state = get();
    const frozen = !!state.coordsFrozen;
    const canSave = canAccessPage(state, 'projects');
    const project = activeProject();
    const saved = (project?.items || []).filter((item) => item.type === 'location').slice(-8).reverse();
    const precision = state.settings.precision;

    const cell = (label, key) => h('div', { class: 'coord-cell' },
      h('div', { class: 'axis' }, label),
      h('div', { class: 'val', dataset: { live: key } }, '—'));

    const copy = button(t('common.copy', 'Copy'), {
      kind: 'primary', iconName: 'copy', disabled: !current(), key: 'copy-position',
      onClick: (event) => {
        const coords = current();
        if (coords) copyWithFeedback(formatCoords(coords, format, get().settings.precision), event.currentTarget, format);
      },
    });
    const save = canSave && button(t('coords.saveLocation', 'Save location'), {
      iconName: 'pin', disabled: !current(), key: 'save-position', onClick: () => saveLocation(current()),
    });
    const freeze = button(frozen ? t('coords.unfreeze', 'Resume live') : t('coords.freeze', 'Freeze'), {
      iconName: 'snowflake', disabled: !current(), key: 'freeze-position',
      onClick: () => store.set({ coordsFrozen: frozen ? null : current() }),
    });

    const position = card({
      title: t('coords.position', 'Player position'), iconName: 'coordinates',
      sub: frozen ? t('coords.frozenHint', 'Showing a frozen position') : t('coords.positionHint', 'Updates as you move'),
    },
    h('div', { class: 'coord-big' },
      h('div', { class: 'coord-pair' }, cell('X', 'x'), cell('Y', 'y')),
      h('div', { class: 'coord-pair' }, cell('Z', 'z'), cell(t('coords.heading', 'Heading'), 'heading'))),
    h('div', { class: 'coords-preview mono', dataset: { live: 'format' } }, t('coords.waiting', 'Waiting for position…')),
    h('div', { class: 'row wrap coords-controls' },
      field(t('coords.format', 'Copy format'), select(COORD_FORMATS.map(({ id, label }) => ({ value: id, label })), format,
        (value) => { format = value; this.live(root, get()); }, { key: 'coord-format' })),
      field(t('coords.precision', 'Decimals'), select([0, 1, 2, 3, 4, 5, 6].map((value) => ({ value, label: String(value) })),
        precision, (value) => saveSettings({ precision: +value }), { key: 'coord-decimals' })),
      copy, save),
    h('div', { class: 'coords-secondary row wrap' }, freeze,
      toggle(t('coords.overlay', 'Live overlay'), state.overlay, (enabled) => post('coords:overlay', { enabled })),
      h('span', { class: 'spacer' }),
      h('span', { class: 'muted coords-street', dataset: { live: 'street' } })));

    const locations = canSave && card({
      title: t('coords.saved', 'Saved locations'), iconName: 'pin', flush: true, sub: project?.name,
      actions: button(t('workspace.projects', 'Open projects'), { size: 'sm', kind: 'ghost', onClick: () => navigate('projects') }),
    },
    saved.length ? h('div', { class: 'list' }, saved.map((item) =>
      h('div', { class: 'list-item' },
        h('div', { class: 'list-main' },
          h('span', { class: 'list-title' }, item.name),
          h('span', { class: 'list-meta mono' }, formatCoords(item.data, 'vector3', precision))),
        h('div', { class: 'list-actions' },
          iconButton('flag', t('common.waypoint', 'Set GPS waypoint'), () => setWaypoint(item)),
          iconButton('copy', t('coords.copySaved', 'Copy saved position'), (event) => copyWithFeedback(
            formatCoords(item.data, format, get().settings.precision), event.currentTarget, format))))))
      : empty('pin', t('coords.noSaved', 'No saved locations'), t('coords.noSavedHint', 'Save a position to find it here again.')));

    root.append(h('div', { class: canSave ? 'grid grid-main workspace-layout' : 'workspace-layout' }, position, locations));
    this.live(root, state);
  },

  live(root, state) {
    const coords = state.coordsFrozen || state.coords;
    if (!coords) return;
    const precision = state.settings.precision;
    const values = {
      x: num(coords.x, precision), y: num(coords.y, precision), z: num(coords.z, precision),
      heading: num(coords.heading, precision), street: coords.street || '', format: formatCoords(coords, format, precision),
    };
    for (const element of $$('[data-live]', root)) {
      const value = values[element.dataset.live];
      if (element.textContent !== value) element.textContent = value;
    }
    for (const control of $$('button[data-key][disabled]', root)) control.disabled = false;
  },
};
