# Testing

SPS DEVKIT distinguishes clearly between what is verified automatically and what must be verified on
a running FiveM server.

## Automated tests (no FiveM required)

```sh
npm ci --prefix tests
npm test --prefix tests
```

| Stage | What it covers |
| --- | --- |
| Lua syntax | Every `.lua` file is parsed (Lua 5.3 grammar incl. bitwise operators) |
| `tests/lua/test_shared.lua` | Rounding, sanitisation (control chars, markup, UTF-8 safe truncation), ids, GTA heading maths, box corners, area/centroid/perimeter, polygon validation (too few, duplicate, self-intersection, no area, limits), zone/item/project validation, warnings for dropped items, item limits, schema migration, unsupported schema |
| `tests/lua/test_permissions.lua` | Automatic server and QBCore admin access, moderator denial, framework fallback, granular and hierarchical ACE, disabled modules, AllowEveryone, rate limiter window |
| `tests/lua/test_client.lua` | Loads every client script with mocked natives: command & key-mapping registration, permission gating before/after the server answer, malformed permission payloads, NUI focus on open/close/tool start/panel/tool stop, permission revocation stopping tools, zone builder edits + undo/redo + validation + save, invalid polygon refused, vehicle/malformed prop models rejected, **all preview entities deleted on tool exit and on resource stop**, project save/load/delete with index self-healing, settings clamping, quick copy/save commands (format whitelist, street-based names, permission check), GPS waypoint validation, world pin sanitisation, recent-model filtering |
| `tests/js/format.test.mjs` | All 9 coordinate formats, precision clamping, negative zero, JSON validity, hash helpers |
| `tests/js/geometry.test.mjs` | Heading convention, rotation, box corners, polygon validation incl. concave shapes |
| `tests/js/schema.test.mjs` | Sanitisation, item/zone/project validation, warnings, limits, migration, export→import round trip, malformed imports (empty, not JSON, too large, `__proto__`), cloning |
| `tests/js/exporters.test.mjs` | Every format produces balanced Lua / valid JSON; exact argument order for ox_lib, ox_target, qb-target, PolyZone; poly mid-Z/thickness; vector formats; props spawn code; indentation; escaping of hostile names; identifiers; invalid zones skipped |
| `tests/js/search.test.mjs` | Command palette fuzzy ranking, keyword matches and group ordering |
| `tests/js/state.test.mjs` | NUI state transitions (open/close/panel/tool/perms), stale tool messages, page access, store notifications, highlighter losslessness |
| `tests/js/nui.test.mjs` | Manifest entry point, version consistency, hidden startup panels, transparent NUI canvas configuration |
| Locale | `web/locales/en.json` matches every `t('key', 'text')` in the UI |

### Results (1.2.0, Node.js 24, Windows)

```
[1/4] Lua syntax            26 files parsed
[2/4] Lua tests             test_client 28/28 · test_permissions 13/13 · test_shared 29/29
[3/4] JavaScript tests      52/52
[4/4] Locale file           up to date (392 keys)
ALL TESTS PASSED
```

The GitHub Actions workflow (`.github/workflows/validate.yml`) runs the same suite on pull requests,
pushes to `main`, and version tags. It builds the install ZIP after the tests pass.

## Browser preview (UI testing without FiveM)

```bash
node tools/serve.mjs          # no-cache static server for web/
# open http://127.0.0.1:5179   (or http://127.0.0.1:5179/#zones to open a page directly)
```

`web/js/main.js` loads `web/dev/mock.js` only when `GetParentResourceName` does not exist, i.e. never
inside FiveM. The mock simulates the Lua side: permissions, live coordinates, a sample *Police
Department* project, the zone builder state machine, prop placement, inspector target, world data.
The banner at the top opens the dashboard, simulates TAB (tool panel) and exits tools.
`web/dev/` is not listed in `fxmanifest.lua`, so it is never sent to players.

The Chromium preview was checked at **1280 × 720**, **1920 × 1080**, **2560 × 1440**,
**3840 × 2160**, and **3440 × 1440** ultrawide. All eight default pages were checked at each
scale setting (75%, 85%, 100%, 115%, 130%, and 150%). The zone editor, clipboard, save dialog,
and export preview were also exercised.

## Manual FiveM runtime checklist

Run on a test server with OneSync. Tick each item; note the server artifact version.

### Startup & permissions
- [ ] Server console shows the installed Devkit version followed by `by SPARTA STORE loaded`.
- [ ] A regular player without a Devkit grant gets "You do not have permission" using HOME or `/spsdevkit`, and no mouse cursor appears.
- [ ] An existing QBCore `admin` or `god`, or a player with full `command` permission, can open all enabled tools without a Devkit grant.
- [ ] An account with only `sps_devkit.access` sees Workspace and Settings.
- [ ] With `sps_devkit` (all): every page is available.
- [ ] Remove a node, `refresh`, reopen the dashboard: the page disappears within a few seconds; an active tool of that module stops.
- [ ] Spam `/spsdevkit` 20×: no errors; the server log (Debug on) shows rate-limited requests.

### Dashboard & NUI
- [ ] Starting the resource, opening the dashboard, and closing it all leave the game visible outside the Devkit panels.
- [ ] ESC closes the dashboard and returns full game control.
- [ ] CTRL+1…9 switch pages; `/` focuses search on Projects.
- [ ] UI scale 75 %–150 % applies instantly and persists after reconnect.
- [ ] Tooltips, toasts, context menus (right-click a project), confirmation dialogs work.
- [ ] `ensure sps_devkit` while the dashboard is open: the cursor is released.

### Coordinates
- [ ] Values update while the page is open and stop updating when closed (check with `resmon`).
- [ ] Freeze, Resume live, and Save location work. All nine copy formats paste correctly in a text editor.
- [ ] Driving: coordinates and heading come from the vehicle.
- [ ] `/spsoverlay` shows/hides the overlay; it hides while the dashboard is open.

### Inspector
- [ ] Peds, vehicles and objects are outlined with a bounding box and label.
- [ ] LMB locks/unlocks; scroll changes distance (HUD shows it).
- [ ] Vehicle: plate, display name, colours, health values are plausible.
- [ ] Networked vehicle of another player: net ID and owner server ID shown.
- [ ] C copies the hash; ENTER saves to the active project; TAB opens details without stopping the tool.
- [ ] After exit, no outline remains on any entity.

### Zone builder
- [ ] Box: place, grab (G) and move, adjust each property with Q/E + scroll (+SHIFT/CTRL), heading arrow follows.
- [ ] Sphere: radius & center Z.
- [ ] Polygon: add 5+ vertices, insert after a hovered vertex, grab, remove (X), crossing edges show *INCOMPLETE* and block saving.
- [ ] Undo/redo restore every change.
- [ ] TAB panel edits values numerically; ESC returns to the world.
- [ ] ENTER saves; "Edit in world" updates the same item.
- [ ] *Show in world* draws saved zones only nearby.
- [ ] Exported ox_lib / ox_target / qb-target / PolyZone code matches the drawn zone in game with `debug = true` / `debugPoly = true`.

### Prop placement
- [ ] Invalid name and a vehicle model are rejected with a message.
- [ ] Preview follows aim; F freezes; arrows / PGUP / PGDN move; R / scroll rotate; ALT changes step.
- [ ] H snaps to ground; B duplicates; X removes last; Z/Y undo/redo.
- [ ] A second player does **not** see any preview.
- [ ] BACKSPACE removes every preview; `ensure sps_devkit` during placement removes every preview.
- [ ] ENTER saves placements; exported spawn code recreates them.

### Workspace and shortcuts
- [ ] First open shows the workspace with copy, save, and the available tools.
- [ ] CTRL+K opens the palette; typing finds pages, actions, projects and items; ENTER runs, SHIFT+ENTER sets a waypoint for items.
- [ ] F1 opens help for the current page.
- [ ] Overview quick actions copy/save the position; `/spscopy` and `/spssave` work with the dashboard closed.
- [ ] *Show in world* draws markers, labels and zones of the active project and follows project switches.
- [ ] *Set GPS waypoint* puts the item on your own map.

### Projects & export
- [ ] Create, rename, duplicate, delete (confirm) projects; items survive reconnect.
- [ ] Search, type tabs, category filter, multi-select export/delete.
- [ ] Export a project, delete it, import it again (new copy and replace).
- [ ] Import a corrupted JSON and a file with a few invalid items: clear errors, invalid items listed.
- [ ] Export Center: each format copies; decimals/indent/vector style options change the output.

### World tools (optional module)
- [ ] Waypoint values appear after setting a waypoint; ground Z shown when near.
- [ ] Measure in world: A/B points, line, distance and heading; C copies.
- [ ] Grid draws only while enabled.
- [ ] With `Config.World.AllowSpeedMultiplier` enabled, the multiplier changes sprint speed and resets after `ensure sps_devkit`.

### Performance
- [ ] `resmon` with the dashboard closed and no tool active: note the value (expected to be near idle).
- [ ] `resmon` during each tool: note values. Record results before publishing any number.
