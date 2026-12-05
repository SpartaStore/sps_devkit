// SPS DEVKIT - Contextual help and keyboard shortcuts.
import { h } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { openModal, button, kbd } from './components.js';
import { get } from '../actions.js';

// Step-by-step help per page: { intro, steps: [], tips: [] }
const HELP = {
  overview: {
    intro: 'Copy your position, open a tool or see the latest items in your active project.',
    steps: ['Use Copy vector4 for your position and heading.', 'Use Save current location to save with the street name.', 'Choose a tool to capture something else.'],
    tips: ['Press CTRL+K anywhere to search every page, action and saved item.', 'Bind /spscopy and /spssave to keys in FiveM settings to copy or save positions without opening the UI.'],
  },
  coordinates: {
    intro: 'Copy your position in the format your script needs or save it with a name.',
    steps: ['Stand or park where you want to capture a location.', 'Choose a format and click Copy.', 'Use Freeze to keep that position while you move.', 'Use Save location to name it and add it to your project.'],
    tips: ['Turn on Live overlay to see your coordinates while you play.', 'Use the waypoint button to return to a saved location.'],
  },
  inspector: {
    intro: 'Aim at any ped, vehicle or object to read its data. Nothing is ever modified.',
    steps: ['Click Start inspecting (the dashboard closes).', 'Aim at an entity - it gets a red outline and box.', 'Press LMB to lock it, ENTER to save it, TAB to see all details here.', 'Press BACKSPACE to leave.'],
    tips: ['Scroll changes the reach. SHIFT/CTRL make the step finer/coarser.', 'Model names are shown only when they can be known for sure; hashes are always exact.'],
  },
  zones: {
    intro: 'Draw box, sphere or polygon zones directly in the world and export them for ox_lib, ox_target, qb-target or PolyZone.',
    steps: ['Choose a shape, type a name and click Start builder.', 'Aim at the ground and press LMB to place the center or add polygon corners.', 'Q / E selects a property (width, height, heading…), scroll changes it.', 'Press TAB to type exact values, ENTER to save.'],
    tips: ['G grabs a vertex or the center so you can move it; X removes a vertex.', 'Z / Y undo and redo every change.', 'Crossing polygon edges are rejected - the HUD tells you why.', 'Set target options (label, icon, event) from the zone menu before exporting.'],
  },
  props: {
    intro: 'Preview any object model locally, place it precisely and save the placement as config. Other players never see the previews.',
    steps: ['Type a model name or choose a recent one.', 'Click Start placing. The preview follows your aim.', 'Press F to freeze it, then nudge with the arrow keys and PAGE UP / DOWN.', 'LMB places a copy, ENTER saves all placements.'],
    tips: ['R changes the rotation axis, ALT the step size.', 'H snaps the prop to the ground.', 'Every preview is deleted when you exit the tool.'],
  },
  projects: {
    intro: 'Projects keep everything you capture organised - one project per job, MLO or script.',
    steps: ['Create a project and set it as active (new items go there).', 'Use the type tabs, search and categories to find items.', 'Tick items to export or delete several at once.', 'Export the project file to back it up or share it.'],
    tips: ['Right-click a project or item for more actions.', 'Set GPS waypoint puts the item on your map.', 'Show in world draws the project\'s points and zones around you.'],
  },
  world: {
    intro: 'Helpers for reading the world around you: waypoint data, distances, headings, ground height and a grid.',
    steps: ['Set a waypoint on the map to read its coordinates.', 'Click Measure in world, then LMB on two points.', 'Turn on the grid to line things up.'],
    tips: ['Ground Z only resolves where the map is loaded.', 'The speed multiplier is local and resets when the resource stops.'],
  },
  export: {
    intro: 'Turn your project into ready-to-paste code.',
    steps: ['Pick the project (or a selection from the Projects page).', 'Pick the format of the library you use.', 'Adjust decimals, indentation and options.', 'Click Copy and paste it into your resource.'],
    tips: ['Items a format cannot express are listed as skipped.', 'Saved locations become small zones in zone formats.', 'Project file exports everything for import elsewhere.'],
  },
  settings: {
    intro: 'Adjust the interface or look up a Devkit command.',
    steps: ['Change the UI scale if text is too small or large.', 'Use Reduce motion to turn off interface animations.'],
    tips: ['Key bindings can be changed in FiveM: Settings → Key Bindings → FiveM.'],
  },
};

const SHORTCUTS = [
  [['CTRL', 'K'], 'Command palette - search pages, actions and items'],
  [['F1'], 'Help for the current page'],
  [['CTRL', '1-9'], 'Switch page'],
  [['/'], 'Focus the search field'],
  [['ESC'], 'Close dialog / panel / dashboard'],
];

function list(items, ordered) {
  return h(ordered ? 'ol' : 'ul', { class: 'help-list' }, items.map((x) => h('li', null, x)));
}

export function shortcutsBlock() {
  return h('div', { class: 'col', style: { gap: '.4rem' } }, SHORTCUTS.map(([keys, text]) => h('div', { class: 'row' },
    h('span', { class: 'row', style: { gap: '.25rem', minWidth: '7rem' } }, keys.map((k) => kbd(k))),
    h('span', { class: 'muted' }, t(`help.sc.${keys.join('')}`, text)))));
}

export function openHelp(page = get().page) {
  const help = HELP[page] || HELP.overview;
  openModal({
    title: t('help.title', 'Help'), iconName: 'info', wide: true,
    body: [
      h('p', { class: 'help-intro' }, t(`help.${page}.intro`, help.intro)),
      h('div', { class: 'help-grid' },
        h('div', null, h('div', { class: 'help-h' }, icon('play', 14), t('help.how', 'How to use it')), list(help.steps.map((x, i) => t(`help.${page}.step${i}`, x)), true)),
        h('div', null, h('div', { class: 'help-h' }, icon('flag', 14), t('help.tips', 'Tips')), list(help.tips.map((x, i) => t(`help.${page}.tip${i}`, x))))),
      h('div', { class: 'help-h' }, icon('keyboard', 14), t('help.shortcuts', 'Keyboard shortcuts')),
      shortcutsBlock(),
    ],
    footer: (close) => button(t('common.close', 'Close'), { kind: 'primary', onClick: () => close() }),
  });
}

