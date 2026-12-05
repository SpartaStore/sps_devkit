// SPS DEVKIT - Interface preferences and registered commands.
import { h } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { card, button, segmented, toggle, field, kbd, confirmDialog, toast } from '../ui/components.js';
import { get, saveSettings, resetAllData } from '../actions.js';

const commandOrder = ['dashboard', 'coords', 'quickcopy', 'quicksave', 'overlay', 'inspect', 'zone', 'prop', 'measure'];

export default {
  id: 'settings',
  watch: ['settings', 'config'],
  render(root) {
    const { settings, config } = get();
    const commands = commandOrder.map((key) => config?.commands?.[key]).filter(Boolean);

    const interfaceCard = card({ title: t('settings.interface', 'Interface'), iconName: 'settings' },
      field(t('settings.scale', 'UI scale'), segmented([0.75, 0.85, 1, 1.15, 1.3, 1.5].map((value) => ({
        value, label: Math.round(value * 100) + '%',
      })), settings.scale, (scale) => saveSettings({ scale }))),
      toggle(t('settings.hints', 'Show key hints while a tool is active'), settings.hints, (hints) => saveSettings({ hints })),
      toggle(t('settings.motion', 'Reduce motion'), settings.reducedMotion, (reducedMotion) => saveSettings({ reducedMotion })));

    const dataCard = card({ title: t('settings.data', 'Data'), iconName: 'shield' },
      h('details', { class: 'devkit-details' },
        h('summary', null, t('settings.manageData', 'Manage local data')),
        h('p', { class: 'muted' }, t('settings.localDataHint', 'Projects and preferences are stored on this PC. Export projects before deleting them.')),
        button(t('settings.reset', 'Delete all local data'), { kind: 'danger', iconName: 'trash', onClick: async () => {
          const confirmed = await confirmDialog({
            title: t('settings.resetTitle', 'Delete all local data'),
            message: t('settings.resetMsg', 'This permanently deletes every project and setting stored by SPS DEVKIT on this PC. Export projects you want to keep first.'),
            confirmLabel: t('settings.resetConfirm', 'Delete everything'),
            danger: true,
          });
          if (confirmed) {
            await resetAllData();
            toast('success', t('settings.resetDone', 'All local data deleted'));
          }
        } })));

    const commandCard = card({
      title: t('settings.commands', 'Commands'), iconName: 'keyboard', flush: true,
      sub: t('settings.commandsSub', 'Rebind in Settings → Key Bindings → FiveM'),
    }, h('div', { class: 'list' }, commands.map((definition) =>
      h('div', { class: 'list-item' },
        h('div', { class: 'list-main' },
          h('span', { class: 'list-title mono' }, '/' + definition.command),
          h('span', { class: 'list-meta' }, definition.description?.replace(/^SPS DEVKIT:\s*/, ''))),
        definition.key ? kbd(definition.key) : null))));

    root.append(h('div', { class: 'grid grid-main workspace-layout' },
      h('div', { class: 'stack' }, interfaceCard, dataCard), commandCard));
  },
};
