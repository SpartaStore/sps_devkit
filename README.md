<div align="center">

<img src="web/assets/sparta-logo.png" width="96" alt="SPARTA STORE logo">

# SPS DEVKIT

**An all-in-one, standalone development toolkit for FiveM.**
Coordinates · Entity Inspector · Zone Builder · Prop Placement · Projects · Export

Developed by **[SPARTA STORE](https://spartastore.shop/)** · Free & open source · MIT License

[Website](https://spartastore.shop/) · [Discord](https://discord.gg/33T4U3VeZT) · [GitHub](https://github.com/SpartaStore) · [YouTube](https://www.youtube.com/@SpartaServices)

</div>

![SPS DEVKIT workspace showing quick actions, the tool launcher and recent saves](docs/images/workspace.png)

---

## Table of contents

- [What it is](#what-it-is)
- [Features](#features)
- [Requirements & compatibility](#requirements--compatibility)
- [Installation](#installation)
- [Permissions](#permissions)
- [Commands & key bindings](#commands--key-bindings)
- [Configuration](#configuration)
- [Tool guides](#tool-guides)
- [Export examples](#export-examples)
- [Data storage & privacy](#data-storage--privacy)
- [Community support](#community-support)
- [Troubleshooting](#troubleshooting)
- [Known limitations](#known-limitations)
- [Development & testing](#development--testing)
- [Releasing](docs/releasing.md)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## What it is

SPS DEVKIT is a single resource that replaces the handful of small scripts developers, mappers
and server administrators usually juggle while building a server: a coordinate grabber, an
entity info script, a zone creator, a prop placer and a pile of notes. Everything you capture is
organised into **projects** and can be exported as ready-to-use code for **ox_lib**, **ox_target**,
**qb-target**, **PolyZone**, plain **Lua** or **JSON**.

It has no dependencies, needs no database, sends no telemetry and is not obfuscated.

## Features

| Module | Highlights |
| --- | --- |
| **Workspace** | Copy your position, save a location, launch tools and see recent saves. Use **CTRL+K** to search and **F1** for page help. The UI has six scale settings from 75% to 150%. |
| **Coordinates** | Live X/Y/Z and heading, freeze, named locations, GPS waypoints, live overlay, and nine copy formats with adjustable precision |
| **Entity Inspector** | Camera raycast, outline + bounding box + world label, lock target, adjustable distance, handle / type / model hash (signed + hex) / model name (only when reliably known) / coords / heading / rotation / health / dimensions / network ID / owner / plate / vehicle properties, copy any value, JSON export, save to project. **Read-only.** |
| **Zone Builder** | Box, sphere and polygon zones placed in the world; add / move / remove vertices; width, length, radius, height, heading, min/max Z; undo/redo; live dimensions; validation (self-intersection, duplicates, zero area, limits); rename, duplicate, edit saved zones; target options; saved-zone visualisation |
| **Prop Placement** | Model name or hash, validation before loading, local non-networked previews, follow-aim or keyboard movement, rotation on all axes, step sizes, ground snap, freeze, duplicate, undo/redo, dimensions, save placements; every preview is deleted on exit / resource stop |
| **Projects** | Create, rename, describe, duplicate, delete (with confirmation), search and filter by type & category, edit items, multi-select, import / export project files, versioned schema with validation and migration |
| **Saved work** | Show saved markers and zones in the world, or set a GPS waypoint to a saved item |
| **Export Center** | ox_lib zones, ox_target, qb-target, PolyZone, generic Lua, JSON, vector3, vector4, prop placement config (+ optional spawn & cleanup code), complete project files; syntax-highlighted preview, decimals / indentation / vector style options |

## Requirements & compatibility

- A FiveM server (FXServer) with **OneSync** recommended (network IDs / ownership are only
  meaningful with OneSync).
- Works on servers running **QBCore**, **Qbox**, **ESX** or **no framework**. It automatically checks
  a running QBCore server for admin roles and supports an opt-in ESX bridge.
- No database, no external library, no build step.

> SPS DEVKIT has been checked with automated tests and a browser preview. Runtime behaviour inside
> the game must be verified on your server with the [manual checklist](docs/testing.md#manual-fivem-runtime-checklist).

## Installation

1. [Download ZIP (main branch)](https://github.com/SpartaStore/sps_devkit/archive/refs/heads/main.zip) and extract it, then rename the extracted folder to `sps_devkit`, or clone this repository.
2. Make sure the folder is named exactly **`sps_devkit`** and place it in your `resources` directory
   (any sub-folder such as `resources/[dev]/sps_devkit` works).
3. Add to `server.cfg`:

   ```cfg
   ensure sps_devkit
   ```

4. Restart the server (or `refresh` + `ensure sps_devkit`) and press **HOME** in game, or type `/spsdevkit`.

Full guide: [docs/installation.md](docs/installation.md)

## Permissions

Players with the server's full `command` permission or QBCore's `admin` or `god` role get access to
all enabled tools automatically. Other players need an explicit Devkit grant.

| Node | Grants |
| --- | --- |
| `sps_devkit.access` | Dashboard, overview and settings. Required for granular module grants |
| `sps_devkit.coordinates` | Coordinates page, overlay |
| `sps_devkit.inspect` | Entity inspector |
| `sps_devkit.zones` | Zone builder & zone visualisation |
| `sps_devkit.props` | Prop placement |
| `sps_devkit.world` | World tools (measure, grid, speed, waypoint) |
| `sps_devkit.projects` | Saving / loading / importing projects |
| `sps_devkit.export` | Export Center |

ACE is hierarchical, so `sps_devkit` grants all of the above:

```cfg
# a mapper group that can only build zones and read coordinates
add_ace group.mapper sps_devkit.access allow
add_ace group.mapper sps_devkit.coordinates allow
add_ace group.mapper sps_devkit.zones allow
add_ace group.mapper sps_devkit.projects allow
add_ace group.mapper sps_devkit.export allow
add_principal identifier.license:xxxxxxxx group.mapper
```

More examples, framework bridges and the security model: [docs/permissions.md](docs/permissions.md)

## Commands & key bindings

| Command | Default key | Action |
| --- | --- | --- |
| `/spsdevkit` | `HOME` | Open / close the dashboard |
| `/spscoords` | – | Open the Coordinates page |
| `/spsinspect` | – | Start the entity inspector |
| `/spszone [box\|sphere\|poly]` | – | Start the zone builder |
| `/spsprop [model]` | – | Start prop placement (opens the page when no model is given) |
| `/spsoverlay` | – | Toggle the live coordinate overlay |
| `/spscopy [format]` | – | Copy your position without opening the UI (default `vector4`) |
| `/spssave [name]` | – | Save your position to the active project (name defaults to the street) |

`/spsmeasure` is available when the optional World Tools module is enabled.

Keys are registered with `RegisterKeyMapping`, so every player can rebind them in
**Settings → Key Bindings → FiveM**. Commands, default keys and in-world tool controls are
configurable in [`config/keybinds.lua`](config/keybinds.lua).

**Dashboard shortcuts:** `CTRL+K` command palette · `F1` help · `ESC` close · `CTRL/ALT + 1–9` switch page · `/` focus search.

> Tip: bind `/spscopy` and `/spssave` to keys in FiveM's key binding settings to grab positions while you play.

## Configuration

| File | Purpose |
| --- | --- |
| [`config/config.lua`](config/config.lua) | Locale, debug, enabled modules, UI theme & scale, precision, inspector distance, zone & prop limits, project limits, world tools |
| [`config/keybinds.lua`](config/keybinds.lua) | Commands, default keys, in-world tool controls |
| [`config/permissions.lua`](config/permissions.lua) | ACE nodes, framework bridges, rate limit (**server only**) |

Every option is commented. Reference: [docs/configuration.md](docs/configuration.md)

## Tool guides

- [Coordinate tool](docs/coordinates.md)
- [Entity inspector](docs/inspector.md)
- [Zone builder](docs/zones.md)
- [Prop placement](docs/props.md)
- [Projects](docs/projects.md)
- [Optional world tools](docs/world.md)
- [Export Center](docs/export.md)

## Export examples

A box zone (2.2 m wide, 1.4 m long, 2 m high, heading 90°) exported to each format:

```lua
-- ox_lib
local evidence_room = lib.zones.box({
    coords = vec3(474.82, -990.15, 26.27),
    size = vec3(2.20, 1.40, 2.00),
    rotation = 90.00,
    debug = false,
})

-- ox_target
exports.ox_target:addBoxZone({
    name = 'evidence_room',
    coords = vec3(474.82, -990.15, 26.27),
    size = vec3(2.20, 1.40, 2.00),
    rotation = 90.00,
    debug = false,
    options = {
        { name = 'sps_evidence_room', label = 'Open evidence', icon = 'fa-solid fa-box-archive', distance = 2.00, event = 'police:client:evidence' },
    },
})

-- qb-target (length = local Y, width = local X)
exports['qb-target']:AddBoxZone('evidence_room', vector3(474.82, -990.15, 26.27), 1.40, 2.20, {
    name = 'evidence_room', heading = 90.00, debugPoly = false, minZ = 25.27, maxZ = 27.27,
}, {
    options = { { type = 'client', event = 'police:client:evidence', icon = 'fa-solid fa-box-archive', label = 'Open evidence' } },
    distance = 2.00,
})

-- PolyZone
local evidence_room = BoxZone:Create(vector3(474.82, -990.15, 26.27), 1.40, 2.20, {
    name = 'evidence_room', heading = 90.00, minZ = 25.27, maxZ = 27.27, debugPoly = false,
})
```

How each format maps the zone geometry is documented in [docs/export.md](docs/export.md).

## Data storage & privacy

- Projects and settings are stored **only on the developer's own PC** using FiveM's client-side
  resource KVP. They are never sent to the server or to any third party.
- The server only receives a permission request (no payload) and answers with booleans.
- There is no telemetry, analytics, update check, licensing or remote code.
- Project files can be exported/imported manually (copy & paste, or file download in the browser preview).

## Community support

Need help installing or using SPS DEVKIT? **[Join the SPARTA STORE Discord community](https://discord.gg/33T4U3VeZT)** for setup assistance, troubleshooting and discussions.

Joining Discord is completely optional. SPS DEVKIT remains free and open source, and downloading or using the resource does not require a Discord account.

## Troubleshooting

See [docs/troubleshooting.md](docs/troubleshooting.md). Most common issues:

- **"You do not have permission"** – check your server admin role or the Devkit grants listed in the [permissions guide](docs/permissions.md).
- **Nothing happens on HOME** – the key may already be bound by you in FiveM settings; use `/spsdevkit` or rebind it.
- **UI is blank** – the folder must be called `sps_devkit`; check the F8 console for NUI errors.

## Known limitations

Documented honestly in [docs/limitations.md](docs/limitations.md). Highlights:

- Model **names** cannot be read back from the game for arbitrary hashes. SPS DEVKIT shows a name
  only when it is reliably known (configured list, names you typed this session, vehicle display name).
- Ground Z (including for waypoints) can only be resolved where the map is streamed in.
- Client-side permission checks only hide tools; anyone with a mod menu can already read this kind
  of local data. All privileged decisions are made server-side, and the toolkit has no server-side
  powers that could be abused.
- Performance has not been measured on a live server yet; no ms figures are claimed.

## Development & testing

```sh
npm ci --prefix tests
npm test --prefix tests
```

The suite runs a Lua syntax check, Lua unit/integration tests in the fengari VM with mocked FiveM
natives, JavaScript unit tests and a locale check. The full UI can be previewed in a normal browser
with realistic mock data:

```bash
node tools/serve.mjs
```

Then open <http://127.0.0.1:5179>. Details, results and the manual in-game checklist:
[docs/testing.md](docs/testing.md). Architecture overview: [docs/architecture.md](docs/architecture.md).

To build the FiveM install ZIP, run `node tools/package.mjs` from the source checkout.
See the [release guide](docs/releasing.md) for the GitHub workflow.

## Contributing

Contributions are welcome — read [CONTRIBUTING.md](CONTRIBUTING.md).

## Security

Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).
A summary of the security review is in [docs/security-review.md](docs/security-review.md).

## License

[MIT](LICENSE) © SPARTA STORE

Bundled fonts: DM Sans and JetBrains Mono, both under the SIL Open Font License 1.1
(`web/fonts/*-OFL.txt`).
