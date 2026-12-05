# Installation

## 1. Get the resource

- **Source ZIP** – download [the repository ZIP](https://github.com/SpartaStore/sps_devkit/archive/refs/heads/main.zip) and extract it; rename `sps_devkit-main` to `sps_devkit`.
  The archive contains a ready-to-use `sps_devkit` folder.
- **Git** – `git clone https://github.com/SpartaStore/sps_devkit.git`. The repository root *is* the
  resource; development-only folders (`tests/`, `tools/`, `.github/`, `web/dev/`) are not loaded by FiveM.

## 2. Place it

Put the folder in your server's `resources` directory. The folder **must** be named `sps_devkit`
(the server console prints a warning otherwise). Sub-folders in brackets are fine:

```
resources/
└── [dev]/
    └── sps_devkit/
        ├── fxmanifest.lua
        └── ...
```

## 3. server.cfg

```cfg
ensure sps_devkit
```

Existing QBCore `admin` and `god` roles and players with the server's full `command` permission
can use the Devkit automatically. See the [permissions guide](permissions.md) for granular access.

## 4. Start

Restart the server, or in the server console:

```
refresh
ensure sps_devkit
```

In game press **HOME** or type `/spsdevkit`. The first time, the client asks the server for its
permissions; if the dashboard does not open, check the server console for the
`[SPS DEVKIT] ... loaded` line and check your server admin role or Devkit grants.

## Updating

Replace the folder with the new version. Your projects are stored on each developer's PC (client KVP)
and are not affected. Project files use a versioned schema; older files are migrated automatically on
load/import (see [projects.md](projects.md#schema--versions)). Read `CHANGELOG.md` before updating.

## Uninstalling

Remove `ensure sps_devkit` and the folder. To also remove local data, use
**Settings → Manage local data → Delete all local data** in game before uninstalling.
