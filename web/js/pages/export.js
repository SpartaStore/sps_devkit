// SPS DEVKIT - Export Center
import { h } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { EXPORT_FORMATS, generateExport } from '../core/exporters.js';
import { exportProject } from '../core/schema.js';
import { IS_FIVEM } from '../core/bridge.js';
import { card, button, empty, segmented, select, toggle, codeBlock, copyWithFeedback, notice, field } from '../ui/components.js';
import { get, store, findProject, saveSettings } from '../actions.js';

const FORMAT_INFO = {
  lua: 'Generic Lua table grouped by type',
  json: 'Plain JSON data',
  vector3: 'Coordinate list (vector3)',
  vector4: 'Coordinate list with heading',
  ox_target: 'addBoxZone / addSphereZone / addPolyZone / addModel',
  qb_target: 'AddBoxZone / AddCircleZone / AddPolyZone / AddTargetModel',
  ox_lib: 'lib.zones.box / sphere / poly',
  polyzone: 'BoxZone / CircleZone / PolyZone:Create',
  props: 'Prop placement config (+ optional spawn code)',
  project: 'Complete project file for import',
};
const ui = { format: 'ox_lib', source: 'project', projectId: null, types: { location: true, entity: true, zone: true, prop: true }, handlers: true, spawnCode: false, header: true };
let showOptions = false;

export default {
  id: 'export',
  watch: ['projects', 'settings', 'exportSelection'],
  onShow() { if (get().exportSelection) ui.source = 'selection'; },
  render(root) {
    const s = get();
    const rerender = () => this.rerender();
    const sel = s.exportSelection;
    if (!ui.projectId || !findProject(ui.projectId)) ui.projectId = s.settings.activeProject || s.projects[0]?.id || null;
    if (ui.source === 'selection' && !sel) ui.source = 'project';

    const project = ui.source === 'selection' && sel ? findProject(sel.projectId) : findProject(ui.projectId);
    let items = project ? project.items : [];
    if (ui.source === 'selection' && sel) { const ids = new Set(sel.ids); items = items.filter((i) => ids.has(i.id)); }
    items = items.filter((i) => ui.types[i.type]);

    const formats = [...EXPORT_FORMATS, { id: 'project', label: 'Project file', lang: 'json' }];
    const fmt = formats.find((f) => f.id === ui.format) || formats[0];

    const opts = {
      precision: s.settings.precision, indent: s.settings.exportIndent, vectorStyle: s.settings.vectorStyle,
      handlers: ui.handlers, spawnCode: ui.spawnCode, header: ui.header, projectName: project?.name, version: s.config?.version,
    };
    let result = null;
    if (project) {
      if (fmt.id === 'project') {
        const full = ui.source === 'selection' && sel ? { ...project, items } : project;
        result = { code: exportProject(full, s.config?.version), lang: 'json', count: full.items.length, skipped: [] };
      } else {
        result = generateExport(items, fmt.id, opts);
      }
    }

    const sourceCard = card({ title: t('export.source', 'Source'), iconName: 'projects' },
      sel ? segmented([
        { value: 'project', label: t('export.wholeProject', 'Project') },
        ...(sel ? [{ value: 'selection', label: t('export.selection', 'Selection ({n})', { n: sel.ids.length }) }] : []),
      ], ui.source, (v) => { ui.source = v; rerender(); }) : null,
      ui.source === 'project'
        ? (s.projects.length ? field(t('export.wholeProject', 'Project'), select(s.projects.map((p) => ({ value: p.id, label: `${p.name} (${p.items.length})` })), ui.projectId, (v) => { ui.projectId = v; rerender(); }, { key: 'export-project' })) : null)
        : h('div', { class: 'row' }, h('span', { class: 'muted', style: { fontSize: '.8rem' } }, project?.name || '-'), h('span', { class: 'spacer' }),
          button(t('export.clearSelection', 'Clear'), { size: 'sm', kind: 'ghost', onClick: () => { store.set({ exportSelection: null }); ui.source = 'project'; } })),
      field(t('export.format', 'Format'), select(formats.map(({ id, label }) => ({ value: id, label })), fmt.id,
        (value) => { ui.format = value; rerender(); }, { key: 'export-format' }), t(`export.info.${fmt.id}`, FORMAT_INFO[fmt.id])));

    const optionsCard = card({}, h('details', {
      class: 'devkit-details', open: showOptions,
      onToggle: (event) => { if (event.currentTarget.isConnected) showOptions = event.currentTarget.open; },
    }, h('summary', null, t('export.moreOptions', 'More export options')), h('div', { class: 'stack' },
      fmt.id !== 'project' || ui.source === 'selection' ? h('div', { class: 'row wrap' }, ['location', 'entity', 'zone', 'prop'].map((ty) =>
        toggle(t(`export.type.${ty}`, ty), ui.types[ty], (v) => { ui.types[ty] = v; rerender(); }))) : null,
      h('div', { class: 'fields-2' },
        field(t('export.decimals', 'Decimals'), select([0, 1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) })), s.settings.precision, (v) => saveSettings({ precision: +v }))),
        field(t('export.indent', 'Indentation'), select([{ value: 2, label: '2 spaces' }, { value: 4, label: '4 spaces' }, { value: 0, label: 'Tab' }], s.settings.exportIndent, (v) => saveSettings({ exportIndent: +v })))),
      field(t('export.vectors', 'Vector style'), segmented([{ value: 'vector', label: 'vector3()' }, { value: 'vec', label: 'vec3()' }], s.settings.vectorStyle, (v) => saveSettings({ vectorStyle: v }))),
      toggle(t('export.handlers', 'Include handler stubs'), ui.handlers, (v) => { ui.handlers = v; rerender(); }),
      toggle(t('export.header', 'Include header comment'), ui.header, (v) => { ui.header = v; rerender(); }),
      fmt.id === 'props' ? toggle(t('export.spawn', 'Include spawn + cleanup code'), ui.spawnCode, (v) => { ui.spawnCode = v; rerender(); }) : null,
      ['ox_lib', 'ox_target'].includes(fmt.id) ? h('div', { class: 'hint' }, t('export.oxNote', 'ox_lib / ox_target always use vec3() as in their documentation.')) : null)));

    let preview;
    if (!project) preview = card({}, empty('projects', t('export.noProject', 'No project to export'), t('export.noProjectText', 'Create a project and save some items first.')));
    else {
      preview = card({
        title: t('export.preview', 'Preview'), iconName: 'layers', flush: true,
        sub: t('export.previewSub', '{n} items · {f}', { n: result.count, f: fmt.label }),
        actions: [
          !IS_FIVEM ? button(t('export.download', 'Download'), { size: 'sm', iconName: 'download', onClick: () => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([result.code], { type: 'text/plain' }));
            a.download = `${(project.name || 'export').replace(/[^\w-]+/g, '_').toLowerCase()}_${fmt.id}.${result.lang === 'json' ? 'json' : 'lua'}`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          } }) : null,
          button(t('export.copy', 'Copy export'), { kind: 'primary', iconName: 'copy', disabled: !result.count && fmt.id !== 'project', onClick: (e) => copyWithFeedback(result.code, e.currentTarget, fmt.label) }),
        ],
      },
      result.skipped.length ? h('div', { style: { padding: '.6rem .9rem' } }, notice(t('export.skipped', '{n} items skipped: {list}', {
        n: result.skipped.length,
        list: result.skipped.slice(0, 6).map((x) => `${x.name} (${x.reason === 'unsupported_type' ? t('export.unsupported', 'not supported by this format') : x.reason})`).join(', ') + (result.skipped.length > 6 ? '…' : ''),
      }), 'warn')) : null,
      result.count || fmt.id === 'project' ? codeBlock(result.code, result.lang) : empty('export', t('export.nothing', 'Nothing to export'), t('export.nothingText', 'No items of a type supported by this format.')));
    }

    root.append(h('div', { class: 'grid grid-split' },
      h('div', { class: 'stack' }, sourceCard, optionsCard), preview));
  },
};
