// SPS DEVKIT - Zone Builder page + shared zone editor (also used by the in-world tool panel)
import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { num } from '../core/format.js';
import { post } from '../core/bridge.js';
import { generateExport } from '../core/exporters.js';
import { errorText } from '../core/schema.js';
import {
  card, button, badge, empty, segmented, field, input, numberInput, iconButton, toggle, notice,
  confirmDialog, formDialog, copyWithFeedback, moreButton, kbd,
} from '../ui/components.js';
import { get, activeProject, startTool, stopTool, removeItems, duplicateItem, updateItem, navigate, setWaypoint, setShowInWorld } from '../actions.js';

const ZONE_ICON = { box: 'box', sphere: 'sphere', poly: 'polygon' };
let newType = 'box';
let newName = '';

const edit = (payload) => post('zone:edit', payload).then((r) => { if (r && r.ok === false && r.error) console.warn('[sps] zone edit', r.error); });

/** Editor for the zone currently being built (state.zone from Lua). */
export function renderZoneEditor(z, { compact = false } = {}) {
  const d = z.zone;
  const p = 3;
  const numField = (label, value, onCommit, step = 0.1) => field(label, numberInput(value, onCommit, { step, precision: p, key: `z-${label}` }));
  const setF = (f) => (v) => edit({ op: 'set', field: f, value: v });
  const setCenter = (axis) => (v) => edit({ op: 'center', center: { ...(d.center || { x: 0, y: 0, z: 0 }), [axis]: v } });

  const nameInput = input({ value: z.name || '', placeholder: t('zones.unnamed', 'Unnamed zone'), maxLength: 64, key: 'zone-name', onChange: (v) => edit({ op: 'rename', name: v }) });

  const shape = [];
  if (d.zoneType !== 'poly') {
    shape.push(h('div', { class: 'label' }, t('zones.center', 'Center')),
      d.center
        ? h('div', { class: 'fields-3' }, numField('X', d.center.x, setCenter('x')), numField('Y', d.center.y, setCenter('y')), numField('Z', d.center.z, setCenter('z')))
        : notice(t('zones.placeCenter', 'Aim at the ground and press LMB to place the center.')));
  }
  if (d.zoneType === 'box') {
    shape.push(h('div', { class: 'fields-3' },
      numField(t('zones.width', 'Width (X)'), d.width, setF('width')),
      numField(t('zones.length', 'Length (Y)'), d.length, setF('length')),
      numField(t('zones.heading', 'Heading'), d.heading, setF('heading'), 1)),
    h('div', { class: 'fields-3' },
      numField(t('zones.height', 'Height'), d.minZ != null ? d.maxZ - d.minZ : d.height, setF('height')),
      numField(t('zones.minZ', 'Min Z'), d.minZ, setF('minZ')),
      numField(t('zones.maxZ', 'Max Z'), d.maxZ, setF('maxZ'))));
  } else if (d.zoneType === 'sphere') {
    shape.push(h('div', { class: 'fields-3' }, numField(t('zones.radius', 'Radius'), d.radius, setF('radius'))));
  } else {
    shape.push(h('div', { class: 'fields-3' },
      numField(t('zones.height', 'Height'), d.minZ != null ? d.maxZ - d.minZ : d.height, setF('height')),
      numField(t('zones.minZ', 'Min Z'), d.minZ, setF('minZ')),
      numField(t('zones.maxZ', 'Max Z'), d.maxZ, setF('maxZ'))));
    shape.push(h('div', { class: 'row between' }, h('span', { class: 'label' }, t('zones.vertices', 'Vertices ({n}/{max})', { n: d.points.length, max: z.maxVertices || 64 }))));
    shape.push(d.points.length
      ? h('div', { class: 'vertex-list card', style: { background: 'var(--bg2)' } }, d.points.map((pt, i) => h('div', { class: 'vertex-row' },
        h('span', { class: 'idx' }, String(i + 1)),
        numberInput(pt.x, (v) => edit({ op: 'setPoint', index: i + 1, x: v, y: pt.y }), { step: 0.1, precision: p, key: `v${i}x` }),
        numberInput(pt.y, (v) => edit({ op: 'setPoint', index: i + 1, x: pt.x, y: v }), { step: 0.1, precision: p, key: `v${i}y` }),
        iconButton('trash', t('zones.removeVertex', 'Remove vertex'), () => edit({ op: 'removePoint', index: i + 1 })))))
      : notice(t('zones.addVertices', 'Aim at the ground and press LMB to add vertices. At least 3 are required.')));
  }

  const dims = z.dims || {};
  const dimText = [
    dims.area != null ? `${t('zones.area', 'Area')}: ${num(dims.area, 2)} m²` : null,
    dims.perimeter != null ? `${t('zones.perimeter', 'Perimeter')}: ${num(dims.perimeter, 2)} m` : null,
    dims.height != null ? `${t('zones.height', 'Height')}: ${num(dims.height, 2)} m` : null,
    dims.diameter != null ? `${t('zones.diameter', 'Diameter')}: ${num(dims.diameter, 2)} m` : null,
  ].filter(Boolean).join('  ·  ');

  return h('div', { class: 'col', style: { gap: '.7rem' } },
    h('div', { class: 'row' }, h('span', { class: 'list-icon' }, icon(ZONE_ICON[d.zoneType], 16)), h('div', { class: 'spacer' }, field(null, nameInput)),
      badge(z.valid ? t('zones.valid', 'VALID') : t('zones.incomplete', 'INCOMPLETE'), z.valid ? 'green' : 'red', true)),
    !z.valid && z.error ? notice(errorText(z.error), 'warn') : null,
    ...shape,
    dimText ? h('div', { class: 'muted mono', style: { fontSize: '.76rem' } }, dimText) : null,
    h('div', { class: 'row wrap' },
      button(t('common.undo', 'Undo'), { size: 'sm', iconName: 'undo', disabled: !z.canUndo, onClick: () => edit({ op: 'undo' }) }),
      button(t('common.redo', 'Redo'), { size: 'sm', iconName: 'redo', disabled: !z.canRedo, onClick: () => edit({ op: 'redo' }) }),
      h('span', { class: 'spacer' }),
      compact ? null : button(t('common.exit', 'Exit'), { size: 'sm', kind: 'ghost', onClick: () => stopTool() }),
      button(z.itemId ? t('zones.update', 'Update zone') : t('zones.save', 'Save zone'), { size: 'sm', kind: 'primary', iconName: 'check', disabled: !z.valid, onClick: () => edit({ op: 'save' }) })));
}

function zoneMeta(d) {
  if (d.zoneType === 'box') return `${num(d.width, 1)} × ${num(d.length, 1)} × ${num(d.maxZ - d.minZ, 1)} m · ${num(d.heading, 0)}°`;
  if (d.zoneType === 'sphere') return `r ${num(d.radius, 2)} m`;
  return `${d.points.length} ${t('zones.verticesShort', 'vertices')} · ${num(d.maxZ - d.minZ, 1)} m`;
}

async function editTarget(project, it) {
  const tg = it.data.target || {};
  const v = await formDialog({
    title: t('zones.targetTitle', 'Target options'), iconName: 'target',
    fields: [
      { name: 'label', label: t('zones.tLabel', 'Label'), value: tg.label || '', maxLength: 64, placeholder: it.name },
      { name: 'icon', label: t('zones.tIcon', 'Icon (Font Awesome)'), value: tg.icon || '', maxLength: 64, placeholder: 'fa-solid fa-hand' },
      { name: 'event', label: t('zones.tEvent', 'Client event (optional)'), value: tg.event || '', maxLength: 96, placeholder: 'myresource:client:interact', hint: t('zones.tEventHint', 'Letters, numbers and _ - . : only. Leave empty to export an empty handler.') },
      { name: 'distance', label: t('zones.tDistance', 'Interaction distance'), value: String(tg.distance ?? 2.0), maxLength: 5 },
    ],
    validate: (x) => {
      if (x.event && !/^[\w\-.:]+$/.test(x.event)) return t('zones.tEventInvalid', 'Invalid event name');
      if (x.icon && !/^[\w\s-]+$/.test(x.icon)) return t('zones.tIconInvalid', 'Invalid icon name');
      const dist = parseFloat(x.distance);
      if (!(dist >= 0.1 && dist <= 50)) return t('zones.tDistInvalid', 'Distance must be between 0.1 and 50');
      return null;
    },
  });
  if (!v) return;
  await updateItem(it.id, { data: { ...it.data, target: { label: v.label || null, icon: v.icon || null, event: v.event || null, distance: parseFloat(v.distance) } } }, project.id);
}

export default {
  id: 'zones',
  watch: ['zone', 'projects', 'settings', 'tool', 'showInWorld'],
  render(root) {
    const s = get();
    const z = s.zone;
    const project = activeProject();
    const zones = (project?.items || []).filter((i) => i.type === 'zone');

    const builder = z
      ? card({ title: t('zones.building', 'Zone in progress'), iconName: 'zones', sub: t('zones.buildingSub', 'Edit values here or in the world (TAB opens this editor in-game)') }, renderZoneEditor(z))
      : card({ title: t('zones.new', 'New zone'), iconName: 'plus', sub: t('zones.newSub', 'Choose a shape, then place it in the world') },
        h('div', { class: 'row wrap' },
          segmented([
            { value: 'box', label: t('zones.box', 'Box'), icon: 'box' },
            { value: 'sphere', label: t('zones.sphere', 'Sphere'), icon: 'sphere' },
            { value: 'poly', label: t('zones.poly', 'Polygon'), icon: 'polygon' },
          ], newType, (v) => { newType = v; this.rerender(); }),
          h('div', { class: 'spacer', style: { minWidth: '10rem' } }, input({ value: newName, placeholder: t('zones.namePh', 'Zone name (optional)'), maxLength: 64, key: 'new-zone-name', onInput: (v) => { newName = v; } })),
          button(t('zones.start', 'Start builder'), { kind: 'primary', iconName: 'play', onClick: () => startTool('zone', { zoneType: newType, name: newName }) })),
        h('div', { class: 'row wrap', style: { fontSize: '.78rem', gap: '.4rem .9rem' } },
          hint('LMB', newType === 'poly' ? t('zones.hAdd', 'Add vertex') : t('zones.hPlace', 'Place center')),
          hint('G', t('zones.hGrab', 'Grab / move')), newType === 'poly' ? hint('X', t('zones.hRemove', 'Remove vertex')) : null,
          hint('Q / E', t('zones.hProp', 'Select property')), hint('SCROLL', t('zones.hAdjust', 'Adjust')),
          hint('Z / Y', t('zones.hUndo', 'Undo / redo')), hint('TAB', t('zones.hPanel', 'Editor')), hint('ENTER', t('zones.hSave', 'Save'))));

    const list = card({
      title: t('zones.saved', 'Saved zones'), iconName: 'layers', flush: true, sub: project ? project.name : t('overview.noActive', 'No active project'),
      actions: toggle(t('zones.visualize', 'Show in world'), s.showInWorld, (v) => setShowInWorld(v)),
    },
    zones.length ? h('div', { class: 'list' }, zones.map((it) => {
      const d = it.data;
      const quick = () => generateExport([it], 'ox_lib', { precision: s.settings.precision, indent: s.settings.exportIndent, header: false }).code;
      return h('div', { class: 'list-item' },
        h('span', { class: 'list-icon' }, icon(ZONE_ICON[d.zoneType], 15)),
        h('div', { class: 'list-main' }, h('span', { class: 'list-title' }, it.name), h('span', { class: 'list-meta' }, `${d.zoneType} · ${zoneMeta(d)}${d.target?.event ? ` · ${d.target.event}` : ''}`)),
        h('div', { class: 'list-actions' },
          iconButton('edit', t('zones.editWorld', 'Edit in world'), () => startTool('zone', { zoneType: d.zoneType, zone: d, itemId: it.id, name: it.name })),
          iconButton('copy', t('zones.copyOx', 'Copy ox_lib code'), (e) => copyWithFeedback(quick(), e.currentTarget, 'ox_lib')),
          moreButton(() => [
            { label: t('zones.targetOptions', 'Target options'), icon: 'target', onClick: () => editTarget(project, it) },
            { label: t('common.waypoint', 'Set GPS waypoint'), icon: 'flag', onClick: () => setWaypoint(it) },
            { label: t('common.duplicate', 'Duplicate'), icon: 'duplicate', onClick: () => duplicateItem(project.id, it.id) },
            { label: t('zones.exportMore', 'More export formats'), icon: 'export', onClick: () => navigate('export') },
            'sep',
            { label: t('common.delete', 'Delete'), icon: 'trash', danger: true, onClick: async () => {
              if (await confirmDialog({ title: t('zones.deleteTitle', 'Delete zone'), message: t('zones.deleteMsg', 'Delete "{name}"? This cannot be undone.', { name: it.name }), confirmLabel: t('common.delete', 'Delete'), danger: true })) {
                await removeItems(project.id, [it.id]);
              }
            } },
          ])));
    })) : empty('zones', t('zones.none', 'No zones yet'), t('zones.noneText', 'Zones you save from the builder are stored in the active project.')));

    root.append(h('div', { class: 'grid grid-main' }, h('div', { class: 'stack' }, builder), h('div', { class: 'stack' }, list,
      notice(t('zones.libNote', 'The builder works without any external library. Exports are generated for ox_lib, ox_target, qb-target, PolyZone, Lua and JSON in the Export Center.')))));
  },
};

function hint(key, text) { return h('span', { class: 'row', style: { gap: '.35rem' } }, kbd(key), h('span', { class: 'muted' }, text)); }
