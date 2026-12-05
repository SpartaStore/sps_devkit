// SPS DEVKIT - custom line icon set (24x24, stroke based). Drawn for this project.
import { svg } from './dom.js';

const P = {
  overview: ['M4 4h7v7H4z', 'M13 4h7v4h-7z', 'M13 10h7v10h-7z', 'M4 13h7v7H4z'],
  coordinates: ['M12 3v4', 'M12 17v4', 'M3 12h4', 'M17 12h4', 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', 'M12 11.2v1.6'],
  inspector: ['M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z', 'M15.5 15.5L20 20', 'M8 10.5h5', 'M10.5 8v5'],
  zones: ['M5 7l6-3l8 3l-1 10l-7 3l-6-4z', 'M5 7l6 3l7-3', 'M11 10v10'],
  props: ['M12 3l8 4.5v9L12 21l-8-4.5v-9z', 'M4 7.5l8 4.5l8-4.5', 'M12 12v9'],
  projects: ['M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z'],
  world: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M3 12h18', 'M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9', 'M12 3c-2.5 2.6-3.7 5.6-3.7 9s1.2 6.4 3.7 9'],
  export: ['M12 4v11', 'M7.5 10.5L12 15l4.5-4.5', 'M5 19h14'],
  settings: ['M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z', 'M12 3v2.5', 'M12 18.5V21', 'M3 12h2.5', 'M18.5 12H21', 'M5.6 5.6l1.8 1.8', 'M16.6 16.6l1.8 1.8', 'M5.6 18.4l1.8-1.8', 'M16.6 7.4l1.8-1.8'],
  copy: ['M9 9h10v11H9z', 'M5 15V4h10'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  close: ['M6 6l12 12', 'M18 6L6 18'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6.5 7l1 13h9l1-13', 'M10 11v6', 'M14 11v6'],
  edit: ['M4 20h4L19 9l-4-4L4 16z', 'M13.5 6.5l4 4'],
  duplicate: ['M8 8h11v11H8z', 'M5 16V5h11', 'M13.5 11v5', 'M11 13.5h5'],
  search: ['M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z', 'M15.5 15.5L20 20'],
  play: ['M8 5l11 7l-11 7z'],
  stop: ['M7 7h10v10H7z'],
  pin: ['M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z', 'M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z'],
  camera: ['M4 8h3l2-2.5h6L17 8h3v11H4z', 'M12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z'],
  snowflake: ['M12 3v18', 'M4.2 7.5l15.6 9', 'M4.2 16.5l15.6-9', 'M9.5 4.5L12 7l2.5-2.5', 'M9.5 19.5L12 17l2.5 2.5'],
  ruler: ['M3 16.5L16.5 3L21 7.5L7.5 21z', 'M7 12.5l2 2', 'M10 9.5l2 2', 'M13 6.5l2 2'],
  grid: ['M4 4h16v16H4z', 'M4 9.3h16', 'M4 14.7h16', 'M9.3 4v16', 'M14.7 4v16'],
  flag: ['M5 21V4', 'M5 4h11l-2 4l2 4H5'],
  user: ['M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8z', 'M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5'],
  speed: ['M4 16a8 8 0 1 1 16 0', 'M12 16l4.5-5'],
  upload: ['M12 20V9', 'M7.5 13.5L12 9l4.5 4.5', 'M5 5h14'],
  download: ['M12 4v11', 'M7.5 10.5L12 15l4.5-4.5', 'M5 19h14'],
  undo: ['M9 7L4.5 11.5L9 16', 'M4.5 11.5H15a4.5 4.5 0 0 1 0 9h-3'],
  redo: ['M15 7l4.5 4.5L15 16', 'M19.5 11.5H9a4.5 4.5 0 0 0 0 9h3'],
  more: ['M5.5 12h.01', 'M12 12h.01', 'M18.5 12h.01'],
  info: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 11v6', 'M12 7.5h.01'],
  warning: ['M12 4l9 16H3z', 'M12 10v4.5', 'M12 17.5h.01'],
  box: ['M4 7h16v10H4z'],
  sphere: ['M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z', 'M4 12c2.5 2 13.5 2 16 0'],
  polygon: ['M6 5l11 2l3 8l-7 5l-9-6z'],
  entity: ['M12 3l8 4.5v9L12 21l-8-4.5v-9z', 'M12 8v8', 'M8 10l8 4'],
  location: ['M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z', 'M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z'],
  eye: ['M2.5 12S6 5.5 12 5.5S21.5 12 21.5 12S18 18.5 12 18.5S2.5 12 2.5 12z', 'M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z'],
  eyeOff: ['M3 3l18 18', 'M10.6 6c.5-.1.9-.1 1.4-.1c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.6 3.3', 'M6.6 7.4A17 17 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.4-1.1'],
  keyboard: ['M3 6h18v12H3z', 'M7 10h.01', 'M11 10h.01', 'M15 10h.01', 'M7.5 14h9'],
  link: ['M10 14l4-4', 'M8.5 11.5l-2 2a3 3 0 0 0 4.2 4.2l2-2', 'M15.5 12.5l2-2a3 3 0 0 0-4.2-4.2l-2 2'],
  discord: ['M7 7.5c3.3-1.3 6.7-1.3 10 0l1.8 8c-1.6 1.3-3.3 2-5 2.3l-.8-1.6', 'M7 7.5L5.2 15.5c1.6 1.3 3.3 2 5 2.3l.8-1.6', 'M9.5 12.5h.01', 'M14.5 12.5h.01'],
  github: ['M9 19c-4 1.3-4-2-6-2.5', 'M15 21v-3.5c0-1 .1-1.4-.5-2c2.8-.3 5.5-1.4 5.5-6a4.7 4.7 0 0 0-1.3-3.2a4.4 4.4 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6.2 0C6.6 2.8 5.6 3.1 5.6 3.1a4.4 4.4 0 0 0-.1 3.2A4.7 4.7 0 0 0 4.2 9.5c0 4.6 2.7 5.7 5.5 6c-.6.6-.6 1.2-.5 2V21'],
  youtube: ['M3 8.5c0-2 1.2-3 3-3.2c4-.4 8-.4 12 0c1.8.2 3 1.2 3 3.2v7c0 2-1.2 3-3 3.2c-4 .4-8 .4-12 0c-1.8-.2-3-1.2-3-3.2z', 'M10 9.5v5l4.5-2.5z'],
  globe: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M3 12h18', 'M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9', 'M12 3c-2.5 2.6-3.7 5.6-3.7 9s1.2 6.4 3.7 9'],
  chevronRight: ['M9 6l6 6l-6 6'],
  chevronDown: ['M6 9l6 6l6-6'],
  folderPlus: ['M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z', 'M12 10.5v5', 'M9.5 13h5'],
  target: ['M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z', 'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z', 'M12 2v3', 'M12 19v3', 'M2 12h3', 'M19 12h3'],
  layers: ['M12 4l9 4.5l-9 4.5l-9-4.5z', 'M3 13l9 4.5l9-4.5'],
  shield: ['M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5c-4.3-1.2-7.5-4.9-7.5-9.5V6z'],
};

/** Create an icon element. */
export function icon(name, size = 16, cls = '') {
  const paths = P[name] || P.info;
  const el = svg('svg', {
    viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.75, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    class: `icon ${cls}`.trim(), 'aria-hidden': 'true', focusable: 'false',
  });
  for (const d of paths) el.appendChild(svg('path', { d }));
  return el;
}

/** Brand mark: the official SPARTA STORE logo (bundled locally in web/assets). */
export function brandMark(size = 28, cls = '') {
  const img = document.createElement('img');
  img.src = size > 64 ? 'assets/sparta-logo.png' : 'assets/sparta-logo-64.png';
  img.alt = 'SPARTA STORE';
  img.width = size;
  img.height = size;
  img.className = `brand-mark ${cls}`.trim();
  img.draggable = false;
  return img;
}

export const ICON_NAMES = Object.keys(P);
