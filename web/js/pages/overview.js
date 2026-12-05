// SPS DEVKIT - Workspace landing page.
import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { timeAgo } from '../core/format.js';
import { canAccessPage } from '../core/state.js';
import { button, card, empty } from '../ui/components.js';
import { activeProject, copyCurrent, get, navigate, quickSave } from '../actions.js';

const tools = [
  ['coordinates', 'coordinates', 'Coordinates', 'Copy a position or save a named location.'],
  ['inspector', 'inspector', 'Entity Inspector', 'Find the model, position and details of an entity.'],
  ['zones', 'zones', 'Zone Builder', 'Draw a box, sphere or polygon in the world.'],
  ['props', 'props', 'Prop Placement', 'Preview a model and save its exact placement.'],
  ['world', 'world', 'World Tools', 'Measure distances and check map details.'],
];

const itemIcons = { location: 'location', entity: 'entity', zone: 'zones', prop: 'props' };

export default {
  id: 'overview',
  watch: ['projects', 'settings', 'perms', 'config'],
  render(root) {
    const state = get();
    const project = activeProject();
    const canSave = canAccessPage(state, 'projects');
    const canCopy = canAccessPage(state, 'coordinates');
    const available = tools.filter(([page]) => canAccessPage(state, page));
    const recent = (project?.items || []).slice().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4);

    const position = canCopy && h('section', { class: 'workspace-position' },
      h('div', { class: 'workspace-feature-icon' }, icon('coordinates', 24)),
      h('div', { class: 'workspace-summary' },
        h('h2', null, t('workspace.position', 'Your position')),
        h('p', null, t('workspace.positionHint', 'Copy XYZ and heading in one click.'))),
      h('div', { class: 'row wrap workspace-actions' },
        button(t('workspace.copy', 'Copy vector4'), { kind: 'primary', iconName: 'copy', onClick: () => copyCurrent('vector4') }),
        canSave && button(t('workspace.save', 'Save current location'), { iconName: 'pin', onClick: () => quickSave() })));

    const toolList = available.length && h('section', { class: 'stack', 'aria-labelledby': 'workspace-tools' },
      h('h2', { id: 'workspace-tools', class: 'workspace-section-title' }, t('workspace.tools', 'Choose a tool')),
      h('div', { class: 'workspace-tools' }, available.map(([page, glyph, label, description]) =>
        h('button', { type: 'button', class: 'workspace-tool', onClick: () => navigate(page) },
          h('span', { class: 'workspace-tool-icon' }, icon(glyph, 19)),
          h('span', { class: 'workspace-summary' },
            h('strong', null, t('nav.' + page, label)),
            h('span', null, t('workspace.tool.' + page, description))),
          icon('chevronRight', 15)))));

    const saved = canSave && card({
      title: t('workspace.recent', 'Recent saves'),
      sub: project?.name,
      iconName: 'projects',
      actions: button(t('workspace.projects', 'Open projects'), { size: 'sm', kind: 'ghost', onClick: () => navigate('projects') }),
      flush: true,
    },
    recent.length
      ? h('div', { class: 'list' }, recent.map((item) =>
        h('div', { class: 'list-item' },
          h('span', { class: 'list-icon' }, icon(itemIcons[item.type], 15)),
          h('div', { class: 'list-main' }, h('span', { class: 'list-title' }, item.name)),
          h('span', { class: 'muted workspace-time' }, timeAgo(item.updatedAt || item.createdAt)))))
      : empty('projects', t('workspace.noSaves', 'Nothing saved yet'), canCopy
        ? t('workspace.noSavesHint', 'Save a position to start your first project.')
        : t('workspace.noSavesGeneral', 'Items you save will appear here.')));

    root.append(h('div', { class: 'workspace stack' }, position, toolList, saved,
      !available.length && !canSave
        ? card({}, empty('shield', t('workspace.noTools', 'No tools available'), t('workspace.noToolsHint', 'Ask a server administrator for tool access.')))
        : null));
  },
};
