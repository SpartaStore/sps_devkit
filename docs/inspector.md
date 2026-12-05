# Entity inspector

Start with `/spsinspect` or **Entity Inspector → Start inspecting**. The dashboard closes and a HUD
card + key hints appear.

## Controls

| Key | Action |
| --- | --- |
| Aim (camera) | The entity under the screen centre is highlighted (outline + bounding box + label) |
| LMB | Lock / unlock the target (locked targets stay selected when you look away) |
| Scroll / ←→ | Raycast distance (SHIFT fine, CTRL coarse; limited by config) |
| C | Copy the model hash |
| ENTER | Save the entity to the active project |
| TAB | Open the full details page (game keeps running) |
| BACKSPACE / ESC | Exit |

The raycast runs **only** while the inspector is active and uses asynchronous shape tests
(one probe in flight at a time).

## Data

General: handle, type (ped / vehicle / object), model hash (signed integer and `0x` hex), model name,
coordinates (`vector3` and `vector4`), heading, rotation, distance, health / max health, dimensions
(from `GetModelDimensions`).

Network: networked or local, network ID, owner server ID (and whether it is you), mission entity,
player server ID for player peds. No license, Steam, Discord or IP identifiers are ever read.

Vehicle properties: plate, class, colours (primary, secondary, pearlescent, wheels), livery, plate
style, engine / body / tank health, fuel, dirt, lock status, seats, window tint, speed.

Every row has a copy button, **Copy JSON** exports everything, **Save to project** stores type, model,
position, rotation, plate and properties.

## Model names

GTA does not provide a native that turns an arbitrary hash back into its model name. To avoid
inventing names, SPS DEVKIT shows a name only when it is certain:

- the hash equals `GetHashKey(name)` for a name in `Config.Inspector.KnownModels`,
- or a name you typed in the prop tool during this session,
- for vehicles, the game's display name (`GetDisplayNameFromVehicleModel`) is shown separately and
  labelled as such, because it is not always identical to the spawn name.

Otherwise the UI says *not resolvable* and you can rely on the exact hash.

## Read-only guarantee

The inspector never deletes, freezes, moves, repairs or requests control of an entity. The only
visual change is a local outline (`SetEntityDrawOutline`) that is removed when the target changes,
when you exit, and when the resource stops.
