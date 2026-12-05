# Configuration reference

All configuration is plain Lua with comments. Defaults are safe for production.

## config/config.lua (shared)

| Option | Default | Description |
| --- | --- | --- |
| `Config.Locale` | `'en'` | Language. Needs `locales/<code>.lua` and `web/locales/<code>.json`; missing keys fall back to English |
| `Config.Debug` | `false` | Extra console output (permission resolution, NUI errors) |
| `Config.Modules.<name>` | `true` except `world` | Disabled modules are hidden in the dashboard and their commands are skipped |
| `Config.UI.DefaultScale` | `1.0` | Initial UI scale (players can change it: 75 %–150 %) |
| `Config.UI.ShowHints` | `true` | On-screen key hints during in-world tools (player setting overrides) |
| `Config.UI.Theme` | Sparta | Hex colour tokens (`bg`, `bg2`, `card`, `accent`, `gold`, `text`, `text2`, `border`, `success`). Use `#RRGGBB` values. The accent also colours the glow effects. |
| `Config.Coordinates.DefaultPrecision` | `2` | Decimals for copy formats (0–6) |
| `Config.Coordinates.LiveUpdateInterval` | `250` | ms between live updates while the Coordinates page or overlay is visible (min 100) |
| `Config.Inspector.DefaultDistance` | `25.0` | Raycast distance in metres |
| `Config.Inspector.MinDistance` / `MaxDistance` | `2.0` / `150.0` | Range for the adjustable distance |
| `Config.Inspector.HighlightColor` | `{229,57,53,255}` | Outline and bounding box colour |
| `Config.Inspector.KnownModels` | list | Model names that may be shown for matching hashes (exact `GetHashKey` match only) |
| `Config.Zones.MaxVertices` | `64` | Polygon vertex limit (hard cap 256) |
| `Config.Zones.MaxHistory` | `100` | Undo/redo depth |
| `Config.Zones.DefaultHeight` / `DefaultSize` | `4.0` / `2.0` | Defaults for new zones |
| `Config.Zones.MaxSize` | `500.0` | Max width/length/radius |
| `Config.Zones.VisualizeRange` / `MaxVisualized` | `200.0` / `50` | Saved-zone drawing distance and count |
| `Config.Zones.Color`, `FillAlpha`, `LineAlpha` | red | Zone drawing style |
| `Config.Props.MaxPlaced` | `50` | Max local previews per session |
| `Config.Props.MaxDistance` | `150.0` | Max distance between the player and a preview |
| `Config.Props.ModelLoadTimeout` | `5000` | ms before a model load is abandoned |
| `Config.Props.MoveSteps` / `RotateSteps` | lists | Step presets cycled with ALT |
| `Config.Props.PreviewAlpha` | `210` | Transparency of the preview |
| `Config.Projects.MaxProjects` | `50` | Per player (hard cap 500) |
| `Config.Projects.MaxItemsPerProject` | `500` | Hard cap 5000 |
| `Config.Projects.MaxProjectBytes` | `524288` | Serialized size per project (hard cap 4 MB) |
| `Config.Projects.MaxNameLength` / `MaxDescriptionLength` | `64` / `500` | Text limits |
| `Config.World.AllowSpeedMultiplier` | `false` | Allow the optional local sprint/swim multiplier (1.0–1.49) |
| `Config.World.GridSize` / `GridRadius` | `1.0` / `10` | Grid spacing (m) and cells per direction |

## config/keybinds.lua (shared)

- `Keybinds.Commands.<action>` – `command` name, default `key` (`false` for none) and `description`
  shown in FiveM's key binding settings. Actions: `dashboard`, `coords`, `inspect`, `zone`, `prop`, `overlay`, `quickcopy`, `quicksave`, `measure`.
- `Keybinds.Tool.<action>` – GTA control IDs read while an in-world tool is active, plus the label shown
  in the hints. Control reference: <https://docs.fivem.net/docs/game-references/controls/>.

Default tool controls:

| Action | Key | Used by |
| --- | --- | --- |
| primary | LMB | place / add vertex / lock target / set measure point |
| exit, exitAlt | BACKSPACE, ESC | leave the tool |
| confirm | ENTER | save to project |
| panel | TAB | open the editor panel (focus) |
| undo / redo | Z / Y | zones, props |
| grab | G | move zone center or vertex |
| delete | X | remove vertex / last placed prop |
| prevProp / nextProp | Q / E | select zone property, rotate prop |
| increase / decrease | scroll, ←/→ | adjust value / inspector distance |
| fine / coarse | SHIFT / CTRL | ×0.1 / ×10 modifiers |
| forward / backward / up / down | ↑ ↓ PGUP PGDN | move prop |
| axis | R | rotation axis |
| snap | H | ground snap |
| freeze | F | toggle follow-aim |
| duplicate | B | duplicate prop |
| step | ALT | cycle step size |
| copy | C | copy value |

## config/permissions.lua (server only)

See [permissions.md](permissions.md). This file is listed only under `server_scripts` and is never
sent to clients.

## Localisation

- Lua strings: `locales/en.lua` (`Locales.en = { key = 'text' }`). Add `locales/de.lua` with
  `Locales.de = {...}` and list it in `fxmanifest.lua`.
- UI strings: `web/locales/en.json` is generated from the source by `node tools/extract-locale.mjs`.
  Copy it to `web/locales/<code>.json`, translate the values, and set `Config.Locale`.
