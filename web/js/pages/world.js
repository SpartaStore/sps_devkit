// SPS DEVKIT - World Tools page
import { h } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { num, formatCoords, formatRotation, hashHex, hashSigned } from '../core/format.js';
import { distance2D, distance3D, headingBetween } from '../core/geometry.js';
import { post } from '../core/bridge.js';
import { card, button, badge, empty, kvRow, toggle, notice, copyWithFeedback, kbd } from '../ui/components.js';
import { get, store, addItem, startTool } from '../actions.js';

let timer = null;
let pointA = null;
let pointB = null;

async function refresh() {
  const r = await post('world:info');
  if (r?.ok) store.set({ world: r.info });
}

function measureLocal() {
  if (!pointA || !pointB) return null;
  return {
    distance3D: distance3D(pointA, pointB), distance2D: distance2D(pointA, pointB),
    heightDiff: pointB.z - pointA.z, heading: headingBetween(pointA.x, pointA.y, pointB.x, pointB.y),
  };
}

export default {
  id: 'world',
  watch: ['world', 'measure', 'settings', 'tool'],
  onShow() { refresh(); timer = setInterval(refresh, 1000); },
  onHide() { clearInterval(timer); timer = null; },
  render(root) {
    const s = get();
    const w = s.world;
    const p = s.settings.precision;
    if (!w) { root.append(card({}, empty('world', t('world.loading', 'Reading world data...'), null))); return; }

    const wp = w.waypoint;
    const m = s.measure && s.measure.distance3D != null ? s.measure : null;
    const local = measureLocal();

    root.append(h('div', { class: 'grid grid-3' },
      card({ title: t('world.location', 'Location'), iconName: 'location', flush: true },
        h('div', { class: 'kv' },
          kvRow(t('world.position', 'Position'), formatCoords({ ...w.position, heading: w.heading }, 'vector4', p)),
          kvRow(t('world.ground', 'Ground Z'), w.ground != null ? num(w.ground, p) : t('coords.groundUnknown', 'not found')),
          kvRow(t('world.heightAbove', 'Height above ground'), w.ground != null ? `${num(w.position.z - w.ground, 2)} m` : '-', { copy: false }),
          kvRow(t('world.street', 'Street'), w.street || '-'),
          kvRow(t('world.area', 'Zone name'), w.area || '-'),
          kvRow(t('world.areaCode', 'Zone code'), w.areaCode || '-'),
          kvRow(t('world.interior', 'Interior ID'), w.interior || 0))),
      card({ title: t('world.waypoint', 'Waypoint'), iconName: 'flag', flush: true,
        actions: wp ? button(t('coords.saveLocation', 'Save location'), { size: 'sm', iconName: 'pin', onClick: () => addItem('location', wp.street || t('world.waypoint', 'Waypoint'), { x: wp.x, y: wp.y, z: wp.z ?? 0, heading: 0, street: wp.street, area: wp.area, kind: 'waypoint' }) }) : null },
      wp ? h('div', { class: 'kv' },
        kvRow(t('world.wpCoords', 'Coordinates'), wp.groundKnown ? formatCoords(wp, 'vector3', p) : formatCoords(wp, 'vector2', p)),
        kvRow(t('world.wpGround', 'Ground Z'), wp.groundKnown ? num(wp.z, p) : t('world.wpUnknown', 'unknown (area not loaded)'), { copy: wp.groundKnown }),
        kvRow(t('world.wpDistance', 'Distance (2D)'), `${num(wp.distance2D, 1)} m`),
        kvRow(t('world.wpHeading', 'Heading to waypoint'), num(wp.heading, p)),
        kvRow(t('world.street', 'Street'), wp.street || '-'),
        kvRow(t('world.area', 'Zone name'), wp.area || '-'))
        : empty('flag', t('world.noWaypoint', 'No waypoint set'), t('world.noWaypointText', 'Set a waypoint on the map to inspect its coordinates.'))),
      card({ title: t('world.player', 'Player model'), iconName: 'user', flush: true },
        h('div', { class: 'kv' },
          kvRow(t('inspector.modelHash', 'Model hash'), hashSigned(w.model)),
          kvRow(t('inspector.modelHex', 'Model hash (hex)'), hashHex(w.model)),
          kvRow(t('inspector.modelName', 'Model name'), w.modelName || t('inspector.unresolved', 'not resolvable'), { copy: !!w.modelName }))),
      card({ title: t('world.measure', 'Distance & heading'), iconName: 'ruler', cls: 'span-2',
        sub: t('world.measureSub', 'Measure in the world with the aim tool, or store two positions here'),
        actions: s.tool === 'measure' ? badge(t('common.active', 'ACTIVE'), 'green', true) : button(t('world.measureWorld', 'Measure in world'), { size: 'sm', kind: 'primary', iconName: 'target', onClick: () => startTool('measure') }) },
      h('div', { class: 'row wrap' },
        button(t('world.setA', 'Set A = my position'), { size: 'sm', onClick: () => { pointA = { ...w.position }; this.rerender(); } }),
        button(t('world.setB', 'Set B = my position'), { size: 'sm', onClick: () => { pointB = { ...w.position }; this.rerender(); } }),
        h('span', { class: 'muted', style: { fontSize: '.78rem' } }, pointA ? `A ${formatCoords(pointA, 'vector3', 2)}` : 'A -', ' · ', pointB ? `B ${formatCoords(pointB, 'vector3', 2)}` : 'B -')),
      local ? resultRows(t('world.manual', 'Stored points'), local, p) : null,
      m ? resultRows(t('world.lastWorld', 'Last in-world measurement'), m, p) : null,
      !local && !m ? h('div', { class: 'hint' }, t('world.measureHint', 'In-world: LMB sets point A, then point B. C copies the distance.')) : null),
      card({ title: t('world.camera', 'Camera'), iconName: 'camera', flush: true },
        h('div', { class: 'kv' },
          kvRow(t('coords.camPos', 'Position'), formatCoords(w.camera.coords, 'vector3', p)),
          kvRow(t('coords.camRot', 'Rotation'), formatRotation(w.camera.rotation, p)),
          kvRow('FOV', num(w.camera.fov, 1)))),
      card({ title: t('world.visual', 'Visual aids'), iconName: 'grid' },
        toggle(t('world.grid', 'Coordinate grid around me'), w.grid, (v) => post('world:grid', { enabled: v }).then(refresh)),
        h('div', { class: 'hint' }, t('world.gridHint', 'Draws a 1 m grid on the ground. Only runs while enabled.'))),
      card({ title: t('world.speed', 'Movement speed'), iconName: 'speed', sub: t('world.speedSub', 'Local sprint/swim multiplier for faster previews') },
        w.allowSpeed ? speedControl(w.speed) : notice(t('world.speedDisabled', 'Disabled by the server configuration.'), 'warn')),
      card({ title: t('world.notes', 'Notes'), iconName: 'info' },
        h('div', { class: 'col', style: { fontSize: '.8rem' } },
          h('span', { class: 'muted' }, t('world.note1', 'World tools only read data or change your own local view.')),
          h('span', { class: 'muted' }, t('world.note2', 'Ground Z can only be resolved where the map is streamed in.')),
          h('div', { class: 'row' }, kbd('BACKSPACE'), h('span', { class: 'muted' }, t('world.note3', 'leaves any in-world tool'))))),
    ));
  },
};

function resultRows(title, r, p) {
  return h('div', { class: 'card', style: { background: 'var(--bg2)' } },
    h('div', { class: 'card-head' }, h('span', { class: 'card-title' }, title),
      h('div', { class: 'card-actions' }, button(null, { size: 'sm', kind: 'ghost', iconName: 'copy', tip: 'Copy', onClick: (e) => copyWithFeedback(`distance3D=${num(r.distance3D, 3)} distance2D=${num(r.distance2D, 3)} heightDiff=${num(r.heightDiff, 3)} heading=${num(r.heading, 2)}`, e.currentTarget) }))),
    h('div', { class: 'kv' },
      kvRow(t('world.d3', 'Distance 3D'), `${num(r.distance3D, 3)} m`, { copyValue: num(r.distance3D, 3) }),
      kvRow(t('world.d2', 'Distance 2D'), `${num(r.distance2D, 3)} m`, { copyValue: num(r.distance2D, 3) }),
      kvRow(t('world.dz', 'Height difference'), `${num(r.heightDiff, 3)} m`, { copyValue: num(r.heightDiff, 3) }),
      kvRow(t('world.heading', 'Heading A → B'), num(r.heading, p))));
}

function speedControl(value) {
  const label = h('span', { class: 'mono' }, `×${num(value, 2)}`);
  const range = h('input', { type: 'range', class: 'range', min: '1', max: '1.49', step: '0.01', value: String(value) });
  range.addEventListener('input', () => { label.textContent = `×${num(range.value, 2)}`; });
  range.addEventListener('change', () => post('world:speed', { value: parseFloat(range.value) }));
  return h('div', { class: 'col' }, h('div', { class: 'row' }, range, label),
    h('div', { class: 'row' }, button('Reset', { size: 'sm', kind: 'ghost', onClick: () => { range.value = '1'; label.textContent = '×1.00'; post('world:speed', { value: 1 }); } }),
      h('span', { class: 'hint' }, 'GTA limits this multiplier to 1.49. Reset automatically when the resource stops.')));
}
