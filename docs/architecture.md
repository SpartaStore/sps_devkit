# Architecture

```
sps_devkit/
├── fxmanifest.lua
├── config/            config.lua (shared) · keybinds.lua (shared) · permissions.lua (server only)
├── shared/            constants · utils · geometry · validation   (pure Lua, unit-tested)
├── locales/           locale.lua (_L helper) · en.lua
├── server/            permissions.lua (ACE + bridges + rate limiter) · main.lua (one event)
├── client/
│   ├── nui.lua        message queue, focus management, safe callback registration
│   ├── main.lua       permissions, dashboard, commands/keys, tool manager, input helpers, cleanup
│   ├── draw.lua       world drawing helpers (lines, prisms, boxes, markers, 3D text, gizmo)
│   ├── raycast.lua    asynchronous camera shape tests
│   ├── projects.lua   client KVP persistence + validation gate
│   ├── coordinates.lua · inspector.lua · zones.lua · props.lua · world.lua
├── web/
│   ├── index.html · css/app.css · assets/logo.svg · locales/en.json
│   ├── js/core/       dom · icons · store · state · format · geometry · schema · exporters · highlight · clipboard · bridge · i18n
│   ├── js/ui/         components (buttons, cards, forms, toasts, modals, context menu, tooltips) · hud
│   ├── js/pages/      overview · coordinates · inspector · zones · props · projects · world · export · settings
│   ├── js/            actions.js (store + project actions) · shell.js (layout, routing, shortcuts) · main.js (boot)
│   └── dev/mock.js    browser-preview backend (not shipped)
├── tests/             Lua + JS automated tests (dev only)
└── tools/             extract-locale.mjs · package.mjs
```

## Data flow

```
          RegisterKeyMapping / commands
                     │
     ┌───────────── client/main.lua ──────────────┐
     │  Devkit.can(module) ◄── perms (server)     │
     │  Devkit.startTool(name) → Tools[name]       │
     └──────┬───────────────────────────┬────────┘
            │ SendNUIMessage            │ RegisterNUICallback (pcall, validated)
            ▼                           │
   web/js/main.js ── reduce() ──► store ─┴─► shell / pages / hud
            ▲                               │
            └──────── post('…') ◄───────────┘
```

- **One source of truth per concern.** Lua owns in-world tool state (zone geometry, preview entities)
  and pushes snapshots (`zone:state`, `prop:state`, `hud`) only when they change, throttled to 10/s.
  The NUI owns project data and settings, and persists them through Lua (`projects:save`), which
  validates them again before writing KVP.
- **Event-driven.** No thread runs while the dashboard is closed and no tool is active. Each tool
  starts its own `Wait(0)` loop and ends it when stopped. The coordinate loop runs only while the
  Coordinates page or overlay is visible (default 4 Hz). Saved-zone drawing sleeps 500 ms when no
  zone is nearby. The grid loop exists only while enabled.
- **Focus.** The dashboard takes focus; in-world tools release it. TAB opens a side panel with focus
  while the world stays visible; ESC returns to the tool. Focus is released on close, tool stop,
  permission loss, callback errors and resource stop.
- **Validation everywhere.** Shared Lua validation is used by persistence, the zone builder and
  saved-zone visualisation; the JS schema mirrors it for the UI and imports.

## Adding a module

1. Add the module key to `SPS.Modules`, `Config.Modules` and `Permissions.Nodes`.
2. Create `client/<module>.lua`, register NUI callbacks with `NUI.on` and, for in-world tools,
   `Devkit.registerTool(name, { module, start, stop })`.
3. Add a page in `web/js/pages/` and register it in `PAGE_DEFS` (`shell.js`) and `PAGES`/`PAGE_MODULE`
   (`core/state.js`).
4. Add tests and run `node tools/extract-locale.mjs`.
