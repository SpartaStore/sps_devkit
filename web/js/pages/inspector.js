// SPS DEVKIT - Entity Inspector page
import { h } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { num, formatCoords, formatRotation, hashHex, hashSigned } from '../core/format.js';
import { post } from '../core/bridge.js';
import { card, button, badge, empty, kvRow, copyWithFeedback, notice, field, input, kbd } from '../ui/components.js';
import { get, store, addItem, startTool, stopTool } from '../actions.js';

let distance = null;

function entityExport(info, precision) {
  const out = {
    handle: info.handle, entityType: info.entityType, model: info.model, modelHex: info.modelHex,
    modelName: info.modelName ?? null, displayName: info.displayName ?? null,
    coords: { x: +num(info.x, precision), y: +num(info.y, precision), z: +num(info.z, precision) },
    heading: +num(info.heading, precision),
    rotation: { x: +num(info.rotation.x, precision), y: +num(info.rotation.y, precision), z: +num(info.rotation.z, precision) },
    dimensions: info.dimensions, health: info.health, maxHealth: info.maxHealth,
    networked: info.networked, netId: info.netId ?? null, ownerServerId: info.ownerServerId ?? null,
    plate: info.plate ?? null, props: info.props,
  };
  return JSON.stringify(out, null, 2);
}

export default {
  id: 'inspector',
  watch: ['inspector', 'tool', 'settings'],
  onShow() {
    post('inspector:get').then((r) => {
      if (r?.ok) { distance = r.distance; if (r.info && !get().inspector) store.set({ inspector: r.info }); }
    });
  },
  render(root) {
    const s = get();
    const info = s.inspector;
    const active = s.tool === 'inspector';
    const p = s.settings.precision;
    const cfg = s.config?.inspector || { min: 2, max: 150, default: 25 };
    if (distance == null) distance = cfg.default;

    const controls = card({ title: t('inspector.title', 'Inspection mode'), iconName: 'target',
      sub: t('inspector.sub', 'Read-only. Nothing is modified, frozen or deleted.'),
      actions: badge(active ? t('common.active', 'ACTIVE') : t('common.idle', 'IDLE'), active ? 'green' : '', true) },
    h('div', { class: 'row wrap' },
      active
        ? button(t('inspector.stop', 'Stop inspecting'), { iconName: 'stop', kind: 'danger', onClick: () => stopTool() })
        : button(t('inspector.start', 'Start inspecting'), { iconName: 'play', kind: 'primary', onClick: () => startTool('inspector', { distance }) }),
      h('div', { style: { width: '9rem' } }, field(null, input({ type: 'number', value: distance, min: cfg.min, max: cfg.max, step: 1, key: 'insp-dist', onChange: (v) => {
        const d = Math.min(cfg.max, Math.max(cfg.min, parseFloat(v) || cfg.default));
        distance = d;
        post('inspector:setDistance', { distance: d });
      } }))),
      h('span', { class: 'muted', style: { fontSize: '.8rem' } }, t('inspector.distance', 'Max distance (m)'))),
    h('div', { class: 'row wrap', style: { fontSize: '.78rem', gap: '.4rem .9rem' } },
      hint('LMB', t('inspector.hLock', 'Lock / unlock target')), hint('SCROLL', t('inspector.hDist', 'Distance')),
      hint('C', t('inspector.hCopy', 'Copy hash')), hint('ENTER', t('inspector.hSave', 'Save to project')),
      hint('TAB', t('inspector.hPanel', 'Open this page')), hint('BACKSPACE', t('common.exit', 'Exit'))));

    if (!info) {
      root.append(h('div', { class: 'stack' }, controls,
        card({}, empty('inspector', t('inspector.none', 'No entity inspected'), t('inspector.noneText', 'Start inspection mode and aim at a ped, vehicle or object. Its data appears here.')))));
      return;
    }

    const name = info.modelName || info.displayName;
    const general = [
      kvRow(t('inspector.type', 'Type'), info.entityType),
      kvRow(t('inspector.handle', 'Entity handle'), info.handle),
      kvRow(t('inspector.modelHash', 'Model hash'), hashSigned(info.model)),
      kvRow(t('inspector.modelHex', 'Model hash (hex)'), hashHex(info.model)),
      kvRow(t('inspector.modelName', 'Model name'), info.modelName || t('inspector.unresolved', 'not resolvable'), { copy: !!info.modelName }),
      info.entityType === 'vehicle' ? kvRow(t('inspector.displayName', 'Display name (game)'), info.displayName || '-') : null,
      info.label ? kvRow(t('inspector.label', 'Label'), info.label) : null,
      kvRow(t('inspector.coords', 'Coordinates'), formatCoords(info, 'vector3', p)),
      kvRow(t('inspector.coords4', 'With heading'), formatCoords(info, 'vector4', p)),
      kvRow(t('inspector.heading', 'Heading'), num(info.heading, p)),
      kvRow(t('inspector.rotation', 'Rotation'), formatRotation(info.rotation, p)),
      kvRow(t('inspector.distanceVal', 'Distance'), `${num(info.distance, 2)} m`),
      kvRow(t('inspector.health', 'Health'), `${info.health} / ${info.maxHealth}`),
      kvRow(t('inspector.dimensions', 'Dimensions (W×L×H)'), `${num(info.dimensions.x, 2)} × ${num(info.dimensions.y, 2)} × ${num(info.dimensions.z, 2)} m`),
    ];
    const network = [
      kvRow(t('inspector.networked', 'Networked'), info.networked ? 'yes' : 'no (local)', { copy: false }),
      info.networked ? kvRow(t('inspector.netId', 'Network ID'), info.netId) : null,
      info.networked ? kvRow(t('inspector.owner', 'Owner (server ID)'), info.ownerServerId != null ? `${info.ownerServerId}${info.ownedByMe ? ' (you)' : ''}` : '-') : null,
      kvRow(t('inspector.mission', 'Mission entity'), info.missionEntity ? 'yes' : 'no', { copy: false }),
      info.playerServerId != null ? kvRow(t('inspector.player', 'Player server ID'), info.playerServerId) : null,
      info.plate ? kvRow(t('inspector.plate', 'Plate'), info.plate.trim()) : null,
    ];
    const props = Object.entries(info.props || {}).map(([k, v]) => kvRow(k, typeof v === 'number' ? (Number.isInteger(v) ? v : num(v, 2)) : String(v)));

    const save = () => addItem('entity', name || `${info.entityType} ${hashHex(info.model)}`, {
      entityType: info.entityType, model: info.model, modelName: info.modelName ?? null,
      x: info.x, y: info.y, z: info.z, heading: info.heading, rotation: info.rotation, plate: info.plate ?? null, props: info.props,
    });

    root.append(h('div', { class: 'grid grid-main' },
      h('div', { class: 'stack' },
        card({ title: name || t('inspector.unknownModel', 'Unknown model'), iconName: 'entity', sub: `${info.entityType} · ${hashHex(info.model)}`, flush: true,
          actions: [
            button(t('inspector.exportJson', 'Copy JSON'), { size: 'sm', iconName: 'copy', onClick: (e) => copyWithFeedback(entityExport(info, p), e.currentTarget, 'JSON') }),
            button(t('inspector.save', 'Save to project'), { size: 'sm', kind: 'primary', iconName: 'pin', onClick: save }),
          ] },
        h('div', { class: 'kv' }, general)),
        !info.modelName ? notice(t('inspector.nameNote', 'Model names are only shown when they can be resolved reliably (known names, models typed in the prop tool, or the vehicle display name). Hashes are always exact.')) : null),
      h('div', { class: 'stack' },
        card({ title: t('inspector.network', 'Network'), iconName: 'link', flush: true }, h('div', { class: 'kv' }, network)),
        props.length ? card({ title: info.entityType === 'vehicle' ? t('inspector.vehicleProps', 'Vehicle properties') : t('inspector.properties', 'Properties'), iconName: 'info', flush: true }, h('div', { class: 'kv' }, props)) : null,
        controls)));
  },
};

function hint(key, text) { return h('span', { class: 'row', style: { gap: '.35rem' } }, kbd(key), h('span', { class: 'muted' }, text)); }
