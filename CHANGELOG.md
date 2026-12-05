# Changelog

All notable changes to SPS DEVKIT are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.2.0] - 2026-12-03

### Changed

- The workspace puts position copying, location saves, and the core development tools up front.
- The Sparta theme adds rounded surfaces and restrained crimson glow across the dashboard and in-world tools.
- Navigation, tool forms, and saved-work layouts adapt to 720p, 1080p, 1440p, and 4K at adjustable UI scales.
- Devkit access uses existing QBCore admin roles and full server command access. Granular Devkit ACE grants are still supported.
- World Tools is optional and disabled by default. Saved waypoints and previews remain available through the core tools.

### Fixed

- The FiveM NUI canvas stays transparent while the dashboard is closed and around open panels.
- ACE checks produce boolean permissions on server builds that return numeric permission results.
- Invalid prop models keep the dashboard open so the model name can be corrected.

## [1.1.0] - 2026-12-01

### Added
- Official SPARTA STORE logo in the sidebar, Overview, welcome guide, HUD, overlay and favicon.
- First-run **welcome guide** (can be reopened from Settings, the palette or Help).
- **Command palette** (CTRL+K / CTRL+P): fuzzy search over pages, actions, tools, projects and the
  active project's items; ENTER runs, SHIFT+ENTER sets a GPS waypoint for items.
- Contextual **help** for every page with steps, tips and keyboard shortcuts (F1 or the ? button).
- Overview hero with **quick actions** (copy vector4/vector3, save my position, inspect, new zone,
  measure, show in world) and a **getting-started checklist**.
- **Copy history** of everything copied this session, with one-click re-copy.
- **Show in world**: draw the active project's locations, props and entities as markers with labels and
  heading arrows, plus its zones; follows project changes automatically.
- **Set GPS waypoint** to any saved item (Projects, Zones, Coordinates, palette).
- **Recent prop models** remembered across sessions as one-click chips.
- New commands `/spscopy [format]`, `/spssave [name]` and `/spsmeasure` (bindable keys).
- `tools/serve.mjs` no-cache preview server.

### Changed
- Zone "Show in world" toggle now shares the project-wide visualisation.
- New **Sparta Courtroom** theme shared with `sps_restart_fx` and `sps_chat`: charcoal panels, crimson
  accents with a 2px top edge, gold status details, mono uppercase eyebrows ("01 / COORDINATES"),
  near-square corners, bundled DM Sans + JetBrains Mono fonts. HUD, overlay, palette, dialogs and
  in-world drawing colours follow the same palette.

## [1.0.0] - 2026-12-01

First public release.

### Added
- NUI dashboard with Overview, Coordinates, Entity Inspector, Zone Builder, Prop Placement, Projects,
  World Tools, Export Center and Settings; toasts, tooltips, context menus, confirmation dialogs,
  keyboard shortcuts, adjustable UI scale, resolution-aware sizing (720p–4K, ultrawide).
- Coordinate tool: live position/heading/rotation, ground Z, camera data, street/area/interior,
  freeze, capture, live overlay, 9 copy formats, configurable precision.
- Read-only entity inspector with raycast, outline, bounding box, world label, target lock, adjustable
  distance, network info, vehicle properties, per-value copy, JSON export and project saving.
- Visual zone builder for box, sphere and polygon zones with vertex editing, undo/redo, live
  dimensions, geometry validation, editor panel, target options and saved-zone visualisation.
- Prop placement with model validation, local non-networked previews, keyboard/aim movement,
  3-axis rotation, step sizes, ground snap, duplicate, undo/redo and guaranteed cleanup.
- Projects stored in client KVP with versioned schema (v1), validation, migration, search, filters,
  categories, multi-select, duplicate, import/export.
- World tools: waypoint inspection, ground detection, distance & heading measurement, grid,
  camera capture, player model hash, street/zone names, local sprint multiplier.
- Export Center: ox_lib zones, ox_target, qb-target, PolyZone, Lua, JSON, vector3, vector4,
  prop placements (+ spawn code) and project files, with syntax-highlighted preview.
- ACE permissions per module with server-side resolution and rate limiting; optional QBCore/ESX bridges.
- English localisation with generated UI dictionary.
- Automated tests (Lua via fengari, JavaScript via node:test), browser preview with mock backend,
  GitHub Actions validation and release packaging.
