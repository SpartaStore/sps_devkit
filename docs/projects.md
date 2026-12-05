# Projects

A project groups everything you capture for one piece of work, for example:

```
Police Department
├── Reception NPC          (entity)
├── Armory location        (location)
├── Garage entrance        (location)
├── Evidence interaction   (zone, with target options)
└── Office props           (props)
```

## Active project

The project chip in the top bar shows the **active project**. Everything saved from the tools
(locations, inspected entities, zones, props) goes there. If no project exists, an *Unsorted* project
is created automatically.

## Managing projects

- **New** – name + description.
- Right-click a project (or the ⋯ menu) – *Set as active*, *Edit*, *Duplicate*, *Export project file*, *Delete*.
- Delete always asks for confirmation and states how many items will be lost.

## Items

- Tabs filter by type; the search box (`/`) matches name, description and category; the category
  dropdown appears when items have categories.
- Each item: copy `vector4`, edit (name, category, description, coordinates for locations/props/entities),
  duplicate, export, delete. Zones can be re-opened in the world builder.
- Select several items with the checkboxes to export or delete them together.

## Import / export

- **Export project file** produces JSON (`format: "sps_devkit.project"`). Copy it, or download it in the
  browser preview.
- **Import** – paste the JSON (or choose a file in the browser preview). Choose *Import as a new copy*
  (fresh ids) or *Replace the existing project* (asks for confirmation).
- Imports are validated twice (UI and Lua). Invalid items are skipped and listed; the import never
  executes anything and never trusts sizes, ids or strings from the file.

## Schema & versions

```jsonc
{
  "schema": 1,
  "id": "p18c9...",          // [A-Za-z0-9_-], max 48
  "name": "Police Department", // max 64, control characters and < > removed
  "description": "",           // max 500
  "createdAt": 0, "updatedAt": 0,
  "items": [
    { "id": "i...", "type": "location|entity|zone|prop", "name": "", "description": "", "category": null,
      "createdAt": 0, "updatedAt": 0, "data": { /* type specific */ } }
  ]
}
```

| Type | data fields |
| --- | --- |
| location | `x, y, z, heading, ground?, street?, area?, kind?, rotation?` |
| entity | `entityType (ped/vehicle/object), model (hash), modelName?, x, y, z, heading, rotation, plate?, props?` |
| zone | `zoneType (box/sphere/poly), center, width, length, heading, minZ, maxZ` · `radius` · `points[{x,y}]`, `target?` |
| prop | `model?, hash?, x, y, z, rotation, frozen, collision` |

Files without a `schema` field (pre-release drafts with `locations/zones/...` arrays) are migrated
automatically. Files with a **newer** schema than the installed version are rejected with a clear message
instead of being partially loaded.

## Storage

Client resource KVP on the developer's PC: `sps:index`, `sps:project:<id>`, `sps:settings`.
Limits: `Config.Projects.MaxProjects`, `MaxItemsPerProject`, `MaxProjectBytes`. Corrupt or missing
entries are skipped and removed from the index on load.
