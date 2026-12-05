// SPS DEVKIT - NUI state transitions (pure; unit-tested).
// Every message from Lua goes through reduce(state, action, data) → patch.

export const PAGES = ['overview', 'coordinates', 'inspector', 'zones', 'props', 'projects', 'world', 'export', 'settings'];

/** Which permission module gates each page (null = always visible with access). */
export const PAGE_MODULE = {
  overview: null, coordinates: 'coordinates', inspector: 'inspector', zones: 'zones', props: 'props',
  projects: 'projects', world: 'world', export: 'export', settings: null,
};

export const DEFAULT_SETTINGS = {
  scale: 1, precision: 2, hints: true, activeProject: null, exportIndent: 4, vectorStyle: 'vector', reducedMotion: false,
  onboarded: false, recentModels: [],
};

export function initialState() {
  return {
    ready: false,
    visible: false,       // dashboard visible
    panel: false,         // tool editor panel visible (dashboard hidden)
    page: 'overview',
    config: null,
    perms: null,
    settings: { ...DEFAULT_SETTINGS },
    projects: [],
    coords: null,
    coordsFrozen: null,   // frozen snapshot or null
    overlay: false,
    tool: null,           // active in-world tool
    hud: null,
    inspector: null,
    zone: null,
    prop: null,
    world: null,
    measure: null,
    showInWorld: false,   // active project pins + zones drawn in the world
  };
}

export function canAccessPage(state, page) {
  const p = state.perms;
  if (!p || !p.access) return false;
  const mod = PAGE_MODULE[page];
  if (!mod) return true;
  if (state.config?.modules && state.config.modules[mod] === false) return false;
  return !!p[mod];
}

/** First page the user may open (fallback when the requested page is not allowed). */
export function firstAllowedPage(state, preferred) {
  if (preferred && PAGES.includes(preferred) && canAccessPage(state, preferred)) return preferred;
  return PAGES.find((p) => canAccessPage(state, p)) || 'overview';
}

/** Reduce a Lua → NUI message into a state patch (or null if nothing changes). */
export function reduce(state, action, data) {
  switch (action) {
    case 'open': {
      const page = firstAllowedPage(state, data?.page || state.page);
      return { visible: true, panel: false, page };
    }
    case 'close':
      return { visible: false, panel: false };
    case 'panel':
      return { panel: !!data?.open, visible: false };
    case 'perms': {
      const next = { ...state, perms: data };
      const patch = { perms: data };
      if (!canAccessPage(next, state.page)) patch.page = firstAllowedPage(next);
      if (!data?.access) { patch.visible = false; patch.panel = false; }
      return patch;
    }
    case 'hud':
      return { hud: data || null };
    case 'tool':
      if (data?.active) return { tool: data.name };
      return state.tool === data?.name ? { tool: null, panel: false, hud: null } : null;
    case 'overlay':
      return { overlay: !!data?.enabled };
    case 'coords:live':
      return { coords: data };
    case 'inspector:target':
      return { inspector: data || null };
    case 'zone:state':
      return data?.active === false ? { zone: null } : { zone: data };
    case 'prop:state':
      return data?.active === false ? { prop: null } : { prop: data };
    case 'world:measure':
      return { measure: data };
    default:
      return null;
  }
}
