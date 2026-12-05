// SPS DEVKIT - Projects page
import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { formatCoords, timeAgo, hashHex } from '../core/format.js';
import { exportProject, errorText, LIMITS } from '../core/schema.js';
import { IS_FIVEM } from '../core/bridge.js';
import {
  card, button, badge, empty, input, iconButton, tabs, select, notice, confirmDialog, formDialog, openModal,
  textarea, field, copyWithFeedback, contextMenu, moreButton, toast, toggle,
} from '../ui/components.js';
import {
  get, store, createProject, updateProjectMeta, duplicateProject, deleteProject, setActiveProject, findProject,
  removeItems, duplicateItem, updateItem, importProject, navigate, startTool, setWaypoint, setShowInWorld,
} from '../actions.js';

const TYPE_ICON = { location: 'location', entity: 'entity', zone: 'zones', prop: 'props' };
const ui = { selected: null, projectSearch: '', search: '', type: 'all', category: '', selection: new Set() };

function itemMeta(it) {
  const d = it.data;
  if (it.type === 'zone') return `${d.zoneType} · ${formatCoords(d.center, 'vector3', 2)}`;
  if (it.type === 'entity') return `${d.entityType} · ${d.modelName || hashHex(d.model)} · ${formatCoords(d, 'vector3', 2)}`;
  if (it.type === 'prop') return `${d.model || hashHex(d.hash)} · ${formatCoords(d, 'vector3', 2)}`;
  return formatCoords(d, 'vector4', 2);
}

async function newProjectDialog() {
  const v = await formDialog({
    title: t('projects.new', 'New project'), iconName: 'folderPlus',
    fields: [
      { name: 'name', label: t('common.name', 'Name'), maxLength: LIMITS.name, placeholder: t('projects.namePh', 'e.g. Police Department') },
      { name: 'description', label: t('common.description', 'Description'), multiline: true, maxLength: LIMITS.description },
    ],
    submitLabel: t('common.create', 'Create'),
    validate: (x) => (x.name.trim() ? null : t('common.nameRequired', 'A name is required')),
  });
  if (v) { const p = await createProject(v.name, v.description); if (p) ui.selected = p.id; }
}

async function editProjectDialog(p) {
  const v = await formDialog({
    title: t('projects.edit', 'Edit project'), iconName: 'edit',
    fields: [
      { name: 'name', label: t('common.name', 'Name'), value: p.name, maxLength: LIMITS.name },
      { name: 'description', label: t('common.description', 'Description'), value: p.description, multiline: true, maxLength: LIMITS.description },
    ],
    validate: (x) => (x.name.trim() ? null : t('common.nameRequired', 'A name is required')),
  });
  if (v) updateProjectMeta(p.id, v);
}

async function removeProject(p) {
  const ok = await confirmDialog({
    title: t('projects.deleteTitle', 'Delete project'),
    message: t('projects.deleteMsg', 'Delete "{name}" and its {n} items? This cannot be undone. Export it first if you may need it later.', { name: p.name, n: p.items.length }),
    confirmLabel: t('projects.deleteConfirm', 'Delete project'), danger: true,
  });
  if (ok && await deleteProject(p.id) && ui.selected === p.id) ui.selected = null;
}

function exportProjectFile(p) {
  const json = exportProject(p, get().config?.version);
  const body = [
    notice(t('projects.exportNote', 'This file contains the complete project and can be imported again on any server running SPS DEVKIT.')),
    h('pre', { class: 'code rounded', style: { maxHeight: '18rem' } }, json),
  ];
  openModal({
    title: t('projects.exportTitle', 'Export "{name}"', { name: p.name }), iconName: 'download', wide: true, body,
    footer: (close) => [
      !IS_FIVEM ? button(t('projects.download', 'Download .json'), { iconName: 'download', onClick: () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        a.download = `${p.name.replace(/[^\w-]+/g, '_').toLowerCase() || 'project'}.sps.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } }) : null,
      button(t('common.close', 'Close'), { kind: 'ghost', onClick: () => close() }),
      button(t('common.copy', 'Copy'), { kind: 'primary', iconName: 'copy', onClick: (e) => copyWithFeedback(json, e.currentTarget, 'project JSON') }),
    ],
  });
}

function importDialog() {
  let text = '';
  let mode = 'new';
  const status = h('div');
  const ta = textarea({ cls: 'code-input', placeholder: t('projects.importPh', 'Paste a project file (.sps.json) here'), onInput: (v) => { text = v; } });
  const fileInput = !IS_FIVEM ? h('input', { type: 'file', accept: '.json,application/json', class: 'input' }) : null;
  fileInput?.addEventListener('change', async () => {
    const f = fileInput.files?.[0];
    if (!f) return;
    if (f.size > LIMITS.maxImportBytes) { status.replaceChildren(notice(errorText('import_too_large'), 'error')); return; }
    text = await f.text();
    ta.value = text;
  });
  openModal({
    title: t('projects.import', 'Import project'), iconName: 'upload', wide: true,
    body: [ta, fileInput ? field(t('projects.orFile', 'Or choose a file'), fileInput) : null,
      field(t('projects.importMode', 'If a project with the same id exists'), select([
        { value: 'new', label: t('projects.modeNew', 'Import as a new copy') },
        { value: 'replace', label: t('projects.modeReplace', 'Replace the existing project') },
      ], mode, (v) => { mode = v; })), status],
    footer: (close) => [
      button(t('common.cancel', 'Cancel'), { kind: 'ghost', onClick: () => close() }),
      button(t('projects.importBtn', 'Import'), { kind: 'primary', iconName: 'upload', onClick: async () => {
        if (mode === 'replace') {
          try {
            const raw = JSON.parse(text);
            const id = (raw.project || raw).id;
            if (id && findProject(id) && !(await confirmDialog({ title: t('projects.replaceTitle', 'Replace project'), message: t('projects.replaceMsg', 'The existing project with this id will be overwritten.'), danger: true, confirmLabel: t('projects.replace', 'Replace') }))) return;
          } catch { /* parse error reported below */ }
        }
        const r = await importProject(text, mode);
        if (r.error) { status.replaceChildren(notice(errorText(r.error), 'error')); return; }
        ui.selected = r.value.id;
        close();
        toast('success', t('projects.imported', 'Imported "{name}" ({n} items)', { name: r.value.name, n: r.value.items.length }));
        if (r.warnings?.length) {
          openModal({ title: t('projects.importWarnings', 'Some items were skipped'), iconName: 'warning',
            body: h('div', { class: 'col' }, r.warnings.slice(0, 50).map((w) => h('div', { class: 'mono', style: { fontSize: '.78rem' } }, `#${w.index + 1}${w.name ? ` ${w.name}` : ''}: ${errorText(w.error)}`))) });
        }
      } }),
    ],
  });
}

async function editItemDialog(p, it) {
  const d = it.data;
  const fields = [
    { name: 'name', label: t('common.name', 'Name'), value: it.name, maxLength: LIMITS.name },
    { name: 'category', label: t('common.category', 'Category (optional)'), value: it.category || '', maxLength: LIMITS.category },
    { name: 'description', label: t('common.description', 'Description'), value: it.description || '', multiline: true, maxLength: LIMITS.description },
  ];
  const coordEditable = it.type === 'location' || it.type === 'prop' || it.type === 'entity';
  if (coordEditable) {
    fields.push({ name: 'x', label: 'X', value: String(d.x) }, { name: 'y', label: 'Y', value: String(d.y) }, { name: 'z', label: 'Z', value: String(d.z) });
    if (it.type !== 'prop') fields.push({ name: 'heading', label: t('coords.heading', 'Heading'), value: String(d.heading ?? 0) });
  }
  const v = await formDialog({
    title: t('projects.editItem', 'Edit item'), iconName: 'edit', fields,
    validate: (x) => {
      if (!x.name.trim()) return t('common.nameRequired', 'A name is required');
      if (coordEditable) for (const k of ['x', 'y', 'z', 'heading']) if (k in x && !Number.isFinite(parseFloat(x[k]))) return t('projects.numInvalid', '{k} must be a number', { k: k.toUpperCase() });
      return null;
    },
  });
  if (!v) return;
  const data = { ...d };
  if (coordEditable) {
    data.x = parseFloat(v.x); data.y = parseFloat(v.y); data.z = parseFloat(v.z);
    if ('heading' in v) data.heading = parseFloat(v.heading);
  }
  await updateItem(it.id, { name: v.name, category: v.category || null, description: v.description, data }, p.id);
}

function itemMenu(p, it) {
  const items = [
    { label: t('common.edit', 'Edit'), icon: 'edit', onClick: () => editItemDialog(p, it) },
    { label: t('projects.copyV4', 'Copy vector4'), icon: 'copy', onClick: () => copyWithFeedback(formatCoords(it.type === 'zone' ? it.data.center : it.data, 'vector4', get().settings.precision), null, 'vector4') },
  ];
  items.push({ label: t('common.waypoint', 'Set GPS waypoint'), icon: 'flag', onClick: () => setWaypoint(it) });
  if (it.type === 'zone') items.push({ label: t('zones.editWorld', 'Edit in world'), icon: 'zones', onClick: () => startTool('zone', { zoneType: it.data.zoneType, zone: it.data, itemId: it.id, name: it.name }) });
  items.push(
    { label: t('projects.exportItem', 'Export'), icon: 'export', onClick: () => { store.set({ exportSelection: { projectId: p.id, ids: [it.id] } }); navigate('export'); } },
    { label: t('common.duplicate', 'Duplicate'), icon: 'duplicate', onClick: () => duplicateItem(p.id, it.id) },
    'sep',
    { label: t('common.delete', 'Delete'), icon: 'trash', danger: true, onClick: async () => {
      if (await confirmDialog({ title: t('projects.deleteItem', 'Delete item'), message: t('zones.deleteMsg', 'Delete "{name}"? This cannot be undone.', { name: it.name }), confirmLabel: t('common.delete', 'Delete'), danger: true })) {
        ui.selection.delete(it.id);
        removeItems(p.id, [it.id]);
      }
    } });
  return items;
}

export default {
  id: 'projects',
  watch: ['projects', 'settings', 'showInWorld'],
  render(root) {
    const s = get();
    const rerender = () => this.rerender();
    if (!ui.selected || !findProject(ui.selected)) ui.selected = s.settings.activeProject || s.projects[0]?.id || null;
    const p = ui.selected ? findProject(ui.selected) : null;

    const pq = ui.projectSearch.trim().toLowerCase();
    const plist = s.projects.filter((x) => !pq || x.name.toLowerCase().includes(pq) || x.description.toLowerCase().includes(pq));

    const left = card({
      title: t('projects.title', 'Projects'), iconName: 'projects', flush: true, sub: t('projects.count', '{n} of {max}', { n: s.projects.length, max: LIMITS.maxProjects }),
      actions: [iconButton('upload', t('projects.import', 'Import project'), importDialog), button(t('common.new', 'New'), { size: 'sm', kind: 'primary', iconName: 'plus', onClick: newProjectDialog })],
    },
    h('div', { style: { padding: '.6rem .9rem', borderBottom: '1px solid var(--border)' } },
      h('div', { class: 'input-icon' }, icon('search', 15), input({ value: ui.projectSearch, placeholder: t('projects.searchProjects', 'Search projects'), key: 'proj-search', onInput: (v) => { ui.projectSearch = v; rerender(); } }))),
    plist.length ? h('div', { class: 'list', style: { maxHeight: '100%', overflowY: 'auto' } }, plist.map((x) => {
      const row = h('div', { class: ['list-item', 'clickable', x.id === ui.selected && 'selected'], tabindex: '0',
        onClick: () => { ui.selected = x.id; ui.selection.clear(); rerender(); },
        onKeydown: (e) => { if (e.key === 'Enter') { ui.selected = x.id; rerender(); } } },
      h('span', { class: 'list-icon' }, icon('projects', 15)),
      h('div', { class: 'list-main' }, h('span', { class: 'list-title' }, x.name), h('span', { class: 'list-meta' }, t('projects.itemsUpdated', '{n} items · {ago}', { n: x.items.length, ago: timeAgo(x.updatedAt || x.createdAt) }))),
      x.id === s.settings.activeProject ? badge(t('projects.active', 'ACTIVE'), 'red') : null);
      row.addEventListener('contextmenu', (e) => { e.preventDefault(); contextMenu(e.clientX, e.clientY, projectMenu(x)); });
      return row;
    })) : empty('projects', s.projects.length ? t('projects.noMatch', 'No matching projects') : t('projects.none', 'No projects yet'),
      s.projects.length ? null : t('projects.noneText', 'Projects group locations, entities, zones and props. They are stored only on your PC.'),
      s.projects.length ? null : button(t('projects.new', 'New project'), { kind: 'primary', iconName: 'plus', onClick: newProjectDialog })));

    const projectMenu = (x) => [
      { label: t('projects.setActive', 'Set as active'), icon: 'check', onClick: () => setActiveProject(x.id) },
      { label: t('common.edit', 'Edit'), icon: 'edit', onClick: () => editProjectDialog(x) },
      { label: t('common.duplicate', 'Duplicate'), icon: 'duplicate', onClick: () => duplicateProject(x.id) },
      { label: t('projects.exportFile', 'Export project file'), icon: 'download', onClick: () => exportProjectFile(x) },
      'sep',
      { label: t('common.delete', 'Delete'), icon: 'trash', danger: true, onClick: () => removeProject(x) },
    ];

    let right;
    if (!p) {
      right = card({}, empty('folderPlus', t('projects.selectOne', 'Select or create a project'), null));
    } else {
      const counts = { all: p.items.length, location: 0, entity: 0, zone: 0, prop: 0 };
      for (const it of p.items) counts[it.type]++;
      const categories = [...new Set(p.items.map((i) => i.category).filter(Boolean))].sort();
      const q = ui.search.trim().toLowerCase();
      const items = p.items.filter((it) => (ui.type === 'all' || it.type === ui.type)
        && (!ui.category || it.category === ui.category)
        && (!q || it.name.toLowerCase().includes(q) || (it.description || '').toLowerCase().includes(q) || (it.category || '').toLowerCase().includes(q)));
      for (const id of [...ui.selection]) if (!p.items.some((i) => i.id === id)) ui.selection.delete(id);
      const selCount = ui.selection.size;

      right = card({
        title: p.name, iconName: 'projects', flush: true, sub: p.description || t('projects.noDesc', 'No description'),
        actions: [
          p.id !== s.settings.activeProject
            ? button(t('projects.setActive', 'Set as active'), { size: 'sm', iconName: 'check', onClick: () => setActiveProject(p.id) })
            : toggle(t('projects.showInWorld', 'Show in world'), s.showInWorld, (v) => setShowInWorld(v)),
          moreButton(() => projectMenu(p)),
        ],
      },
      tabs([
        { value: 'all', label: t('projects.all', 'All'), count: counts.all },
        { value: 'location', label: t('projects.locations', 'Locations'), icon: 'location', count: counts.location },
        { value: 'entity', label: t('projects.entities', 'Entities'), icon: 'entity', count: counts.entity },
        { value: 'zone', label: t('projects.zones', 'Zones'), icon: 'zones', count: counts.zone },
        { value: 'prop', label: t('projects.props', 'Props'), icon: 'props', count: counts.prop },
      ], ui.type, (v) => { ui.type = v; rerender(); }),
      h('div', { class: 'row', style: { padding: '.6rem .9rem', borderBottom: '1px solid var(--border)' } },
        h('div', { class: 'spacer input-icon' }, icon('search', 15), input({ value: ui.search, placeholder: t('projects.searchItems', 'Search items  ( / )'), key: 'item-search', onInput: (v) => { ui.search = v; rerender(); } })),
        categories.length ? h('div', { style: { width: '11rem' } }, select([{ value: '', label: t('projects.allCategories', 'All categories') }, ...categories.map((c) => ({ value: c, label: c }))], ui.category, (v) => { ui.category = v; rerender(); })) : null),
      selCount ? h('div', { class: 'row', style: { padding: '.45rem .9rem', background: 'var(--accent-soft)', borderBottom: '1px solid var(--border)' } },
        h('span', { style: { fontSize: '.82rem' } }, t('projects.selected', '{n} selected', { n: selCount })),
        h('span', { class: 'spacer' }),
        button(t('projects.exportSelected', 'Export selected'), { size: 'sm', iconName: 'export', onClick: () => { store.set({ exportSelection: { projectId: p.id, ids: [...ui.selection] } }); navigate('export'); } }),
        button(t('projects.deleteSelected', 'Delete selected'), { size: 'sm', kind: 'danger', iconName: 'trash', onClick: async () => {
          if (await confirmDialog({ title: t('projects.deleteItems', 'Delete items'), message: t('projects.deleteItemsMsg', 'Delete {n} items? This cannot be undone.', { n: selCount }), confirmLabel: t('common.delete', 'Delete'), danger: true })) {
            await removeItems(p.id, [...ui.selection]);
            ui.selection.clear();
            rerender();
          }
        } }),
        iconButton('close', t('projects.clearSelection', 'Clear selection'), () => { ui.selection.clear(); rerender(); })) : null,
      items.length ? h('div', { class: 'list' }, items.map((it) => {
        const cb = h('input', { type: 'checkbox', class: 'check', checked: ui.selection.has(it.id), 'aria-label': t('projects.select', 'Select') });
        cb.addEventListener('change', () => { if (cb.checked) ui.selection.add(it.id); else ui.selection.delete(it.id); rerender(); });
        const row = h('div', { class: ['list-item', ui.selection.has(it.id) && 'selected'] },
          cb,
          h('span', { class: 'list-icon' }, icon(TYPE_ICON[it.type], 15)),
          h('div', { class: 'list-main' },
            h('span', { class: 'list-title' }, it.name, it.category ? h('span', { class: 'badge', style: { marginLeft: '.45rem' } }, it.category) : null),
            h('span', { class: 'list-meta mono' }, itemMeta(it)),
            it.description ? h('span', { class: 'list-meta' }, it.description) : null),
          h('div', { class: 'list-actions' },
            iconButton('copy', t('projects.copyV4', 'Copy vector4'), (e) => copyWithFeedback(formatCoords(it.type === 'zone' ? it.data.center : it.data, 'vector4', get().settings.precision), e.currentTarget, 'vector4')),
            iconButton('edit', t('common.edit', 'Edit'), () => editItemDialog(p, it)),
            moreButton(() => itemMenu(p, it))));
        row.addEventListener('contextmenu', (e) => { e.preventDefault(); contextMenu(e.clientX, e.clientY, itemMenu(p, it)); });
        return row;
      })) : empty('search', p.items.length ? t('projects.noItemsMatch', 'No items match the filter') : t('projects.empty', 'This project is empty'),
        p.items.length ? null : t('projects.emptyText', 'Use the Coordinates, Inspector, Zone and Prop tools to add items. They go into the active project.')));
    }

    root.append(h('div', { class: 'grid grid-split' }, left, right));
  },
};
