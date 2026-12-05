// SPS DEVKIT - Prop Placement page + shared prop editor (also used by the tool panel)
import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { num, hashHex, formatCoords } from '../core/format.js';
import { post } from '../core/bridge.js';
import { formatPropPlacement, generateExport } from '../core/exporters.js';
import {
  card, button, badge, empty, segmented, field, input, numberInput, iconButton, toggle, copyWithFeedback,
  confirmDialog, moreButton, kbd, toast,
} from '../ui/components.js';
import { get, activeProject, startTool, stopTool, removeItems, duplicateItem, navigate, rememberModel } from '../actions.js';

let model = '';

const QUICK = ['prop_bench_01a', 'prop_chair_01a', 'prop_table_03', 'prop_barrier_work05', 'prop_roadcone02a', 'prop_dumpster_01a', 'prop_bin_01a', 'prop_atm_01'];
const AXES = [{ value: 1, label: 'X' }, { value: 2, label: 'Y' }, { value: 3, label: 'Z' }];

const edit = (payload) => post('prop:edit', payload).then((r) => { if (r && r.ok === false && r.error) toast('error', r.error); return r; });

export function renderPropEditor(pr, { compact = false } = {}) {
  const precision = 3;
  const pos = pr.pos || { x: 0, y: 0, z: 0 };
  const rot = pr.rot || { x: 0, y: 0, z: 0 };
  const setPos = (axis) => (v) => edit({ op: 'transform', pos: { ...pos, [axis]: v } });
  const setRot = (axis) => (v) => edit({ op: 'transform', rot: { ...rot, [axis]: v } });
  const nf = (label, value, onCommit, step, key) => field(label, numberInput(value, onCommit, { step, precision, key }));
  const steps = (get().config?.props?.moveSteps || [0.01, 0.05, 0.1, 0.25, 0.5, 1]).map((m, i) => ({ value: i + 1, label: `${m}` }));
  const stepIndex = steps.findIndex((s) => +s.label === pr.moveStep) + 1 || 1;

  return h('div', { class: 'col', style: { gap: '.7rem' } },
    h('div', { class: 'row' }, h('span', { class: 'list-icon' }, icon('props', 16)),
      h('div', { class: 'list-main' }, h('span', { class: 'list-title mono' }, pr.model || hashHex(pr.hash)), h('span', { class: 'list-meta' }, pr.dims ? `${num(pr.dims.x, 2)} × ${num(pr.dims.y, 2)} × ${num(pr.dims.z, 2)} m` : '')),
      badge(pr.following ? t('props.following', 'FOLLOWING AIM') : t('props.frozen', 'FROZEN'), pr.following ? 'green' : '', true)),
    h('div', { class: 'label' }, t('props.position', 'Position')),
    h('div', { class: 'fields-3' }, nf('X', pos.x, setPos('x'), 0.01, 'pp-x'), nf('Y', pos.y, setPos('y'), 0.01, 'pp-y'), nf('Z', pos.z, setPos('z'), 0.01, 'pp-z')),
    h('div', { class: 'label' }, t('props.rotation', 'Rotation (pitch / roll / yaw)')),
    h('div', { class: 'fields-3' }, nf('X', rot.x, setRot('x'), 1, 'pr-x'), nf('Y', rot.y, setRot('y'), 1, 'pr-y'), nf('Z', rot.z, setRot('z'), 1, 'pr-z')),
    h('div', { class: 'row wrap' },
      h('span', { class: 'label' }, t('props.axis', 'Axis')), segmented(AXES, pr.axis, (v) => edit({ op: 'axis', value: v })),
      h('span', { class: 'label' }, t('props.step', 'Step')), segmented(steps, stepIndex, (v) => edit({ op: 'step', value: v }))),
    h('div', { class: 'row wrap' },
      toggle(t('props.follow', 'Follow aim'), pr.following, (v) => edit({ op: 'follow', value: v })),
      h('span', { class: 'spacer' }),
      button(t('props.snap', 'Snap to ground'), { size: 'sm', iconName: 'download', onClick: () => edit({ op: 'snap' }) }),
      button(null, { size: 'sm', iconName: 'copy', tip: t('props.copySnippet', 'Copy placement code'), onClick: (e) => copyWithFeedback(formatPropPlacement({ model: pr.model, hash: pr.hash, x: pos.x, y: pos.y, z: pos.z, rotation: rot }, { precision: get().settings.precision }), e.currentTarget) })),
    h('div', { class: 'row wrap' },
      button(t('common.undo', 'Undo'), { size: 'sm', iconName: 'undo', disabled: !pr.canUndo, onClick: () => edit({ op: 'undo' }) }),
      button(t('common.redo', 'Redo'), { size: 'sm', iconName: 'redo', disabled: !pr.canRedo, onClick: () => edit({ op: 'redo' }) }),
      h('span', { class: 'spacer' }),
      button(t('props.place', 'Place'), { size: 'sm', iconName: 'plus', onClick: () => edit({ op: 'place' }) }),
      button(t('props.duplicate', 'Duplicate'), { size: 'sm', iconName: 'duplicate', onClick: () => edit({ op: 'duplicate' }) })),
    h('div', { class: 'row between' }, h('span', { class: 'label' }, t('props.placed', 'Placed previews ({n}/{max})', { n: pr.placed?.length || 0, max: pr.maxPlaced || 50 }))),
    pr.placed?.length
      ? h('div', { class: 'card list', style: { background: 'var(--bg2)', maxHeight: '12rem', overflowY: 'auto' } }, pr.placed.map((pl, i) => h('div', { class: 'list-item', style: { padding: '.35rem .7rem' } },
        h('span', { class: 'idx mono dim' }, String(i + 1)),
        h('div', { class: 'list-main' }, h('span', { class: 'list-meta mono' }, formatCoords(pl, 'vector3', 2))),
        iconButton('trash', t('common.remove', 'Remove'), () => edit({ op: 'remove', index: i + 1 })))))
      : h('div', { class: 'hint' }, t('props.noPlaced', 'Press LMB in the world (or Place) to drop a copy of the preview here.')),
    h('div', { class: 'row wrap' },
      compact ? null : button(t('props.exit', 'Exit & remove previews'), { size: 'sm', kind: 'ghost', onClick: () => stopTool() }),
      h('span', { class: 'spacer' }),
      button(t('props.saveAll', 'Save to project'), { size: 'sm', kind: 'primary', iconName: 'check', onClick: () => edit({ op: 'save' }) })));
}

export default {
  id: 'props',
  watch: ['prop', 'projects', 'settings', 'tool'],
  render(root) {
    const s = get();
    const pr = s.prop;
    const project = activeProject();
    const saved = (project?.items || []).filter((i) => i.type === 'prop');
    const rerender = () => this.rerender();

    let starting = false;
    const start = async () => {
      const selected = model.trim();
      if (!selected || starting) return;
      starting = true;
      startButton.disabled = true;
      const started = pr ? (await edit({ op: 'model', model: selected }))?.ok : await startTool('prop', { model: selected });
      if (started) rememberModel(selected);
      starting = false;
      startButton.disabled = !model.trim();
    };
    const startButton = button(pr ? t('props.swap', 'Swap model') : t('props.startPlacing', 'Start placing'), {
      kind: 'primary', iconName: 'play', disabled: !model.trim(), onClick: start,
    });
    const picker = card({ title: pr ? t('props.changeModel', 'Change model') : t('props.new', 'Start placement'), iconName: 'props' },
      h('div', { class: 'row wrap coords-controls' },
        h('div', { class: 'spacer' }, field(t('props.modelField', 'Model name or hash'),
          input({ value: model, placeholder: 'prop_bench_01a', maxLength: 64, key: 'prop-model',
            onInput: (value) => { model = value; startButton.disabled = starting || !value.trim(); }, onEnter: start }))),
        startButton),
      modelChips(t('props.recent', 'Recent'), s.settings.recentModels || [], rerender, true),
      modelChips(t('props.popular', 'Common props'), QUICK.filter((m) => !(s.settings.recentModels || []).includes(m)), rerender));

    const editor = pr
      ? card({ title: t('props.active', 'Active placement'), iconName: 'target', sub: t('props.activeSub', 'Local preview only - not networked, removed on exit') }, renderPropEditor(pr))
      : card({}, h('details', { class: 'devkit-details' },
        h('summary', null, t('props.controls', 'In-world controls')),
        h('div', { class: 'col', style: { gap: '.35rem', fontSize: '.8rem' } },
          hint('LMB', t('props.hPlace', 'Place a copy at the preview')), hint('ARROWS', t('props.hMove', 'Move (camera relative)')),
          hint('PGUP / PGDN', t('props.hZ', 'Move up / down')), hint('SCROLL / Q / E', t('props.hRot', 'Rotate on the selected axis')),
          hint('R', t('props.hAxis', 'Cycle rotation axis')), hint('ALT', t('props.hStep', 'Cycle step size')),
          hint('SHIFT / CTRL', t('props.hMod', 'Fine (×0.1) / coarse (×10)')), hint('F', t('props.hFreeze', 'Freeze / follow aim')),
          hint('H', t('props.hSnap', 'Snap to ground')), hint('B', t('props.hDup', 'Duplicate')),
          hint('Z / Y', t('props.hUndo', 'Undo / redo')), hint('ENTER', t('props.hSave', 'Save placements')),
          hint('BACKSPACE', t('props.hExit', 'Exit (removes previews)')))));

    const list = card({ title: t('props.saved', 'Saved placements'), iconName: 'layers', flush: true, sub: project ? project.name : t('overview.noActive', 'No active project'),
      actions: saved.length ? button(t('props.copyAll', 'Copy all'), { size: 'sm', iconName: 'copy', onClick: (e) => copyWithFeedback(generateExport(saved, 'props', { precision: s.settings.precision, indent: s.settings.exportIndent, projectName: project.name }).code, e.currentTarget, 'props') }) : null },
    saved.length ? h('div', { class: 'list' }, saved.map((it) => h('div', { class: 'list-item' },
      h('span', { class: 'list-icon' }, icon('props', 15)),
      h('div', { class: 'list-main' }, h('span', { class: 'list-title' }, it.name), h('span', { class: 'list-meta mono' }, `${it.data.model || hashHex(it.data.hash)} · ${formatCoords(it.data, 'vector3', 2)}`)),
      h('div', { class: 'list-actions' },
        iconButton('copy', t('props.copySnippet', 'Copy placement code'), (e) => copyWithFeedback(formatPropPlacement(it.data, { precision: get().settings.precision }), e.currentTarget)),
        moreButton(() => [
          { label: t('props.loadModel', 'Use this model'), icon: 'props', onClick: () => { model = it.data.model || String(it.data.hash); rerender(); } },
          { label: t('common.duplicate', 'Duplicate'), icon: 'duplicate', onClick: () => duplicateItem(project.id, it.id) },
          { label: t('zones.exportMore', 'More export formats'), icon: 'export', onClick: () => navigate('export') },
          'sep',
          { label: t('common.delete', 'Delete'), icon: 'trash', danger: true, onClick: async () => {
            if (await confirmDialog({ title: t('props.deleteTitle', 'Delete placement'), message: t('zones.deleteMsg', 'Delete "{name}"? This cannot be undone.', { name: it.name }), confirmLabel: t('common.delete', 'Delete'), danger: true })) removeItems(project.id, [it.id]);
          } },
        ])))))
      : empty('props', t('props.none', 'No saved placements'), t('props.noneText', 'Placements are saved as configuration only. Nothing is spawned for other players.')));

    root.append(h('div', { class: 'grid grid-main' }, h('div', { class: 'stack' }, picker, editor), h('div', { class: 'stack' }, list)));
  },
};

function modelChips(label, models, rerender, accent = false) {
  if (!models.length) return null;
  return h('div', { class: 'row wrap', style: { gap: '.3rem' } },
    h('span', { class: 'label', style: { minWidth: '6.5rem' } }, label),
    models.map((m) => h('button', { type: 'button', class: ['badge', 'chip', accent && 'badge-red'], 'data-tip': 'Use this model',
      onClick: () => { model = m; rerender(); } }, m)));
}

function hint(key, text) { return h('div', { class: 'row' }, h('span', { style: { minWidth: '8.5rem' } }, kbd(key)), h('span', { class: 'muted' }, text)); }
