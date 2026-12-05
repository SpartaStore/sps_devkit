# Export Center

Choose a **source** (a project, or a selection made on the Projects page), filter item types, pick a
**format**, adjust formatting, then **Copy** (or **Download** in the browser preview).

## Formats & supported items

| Format | Zones | Locations | Entities | Props |
| --- | --- | --- | --- | --- |
| Lua table | ✔ | ✔ | ✔ | ✔ |
| JSON | ✔ | ✔ | ✔ | ✔ |
| vector3 | center | ✔ | ✔ | ✔ |
| vector4 | – | ✔ | ✔ | ✔ (yaw) |
| ox_target | box/sphere/poly zone | sphere zone (r = 1.5 m) | `addModel` | – |
| qb-target | box/circle/poly zone | circle zone (r = 1.5 m) | `AddTargetModel` | – |
| ox_lib zones | box/sphere/poly | sphere | – | – |
| PolyZone | BoxZone/CircleZone/PolyZone | CircleZone | – | – |
| Prop placements | – | – | – | ✔ (+ optional spawn code) |
| Project file | complete project JSON for import |

Unsupported items are listed as *skipped* above the preview, as are zones that fail validation.

## Geometry mapping (verified against each library's documentation/source)

| SPS zone | ox_lib / ox_target | qb-target / PolyZone |
| --- | --- | --- |
| box center | `coords = vec3(x, y, (minZ+maxZ)/2)` | `center = vector3(x, y, (minZ+maxZ)/2)` |
| width (local X) | `size.x` | `width` (4th argument) |
| length (local Y) | `size.y` | `length` (3rd argument) |
| height | `size.z` (centred on coords.z) | `minZ`, `maxZ` (absolute) |
| heading | `rotation` (degrees) | `heading` (degrees) |
| sphere | `coords`, `radius` | `CircleZone`/`AddCircleZone` with `useZ = true` |
| polygon | `points = { vec3(x, y, midZ) }`, `thickness = maxZ - minZ` (centred on the points' Z) | `{ vector2(x, y) }`, `minZ`, `maxZ` |

ox_lib/ox_target exports always use `vec3()`, as in their documentation. Other formats follow the
*vector style* option (`vector3()` or `vec3()`).

## Options

- **Decimals** 0–6 · **Indentation** 2 spaces / 4 spaces / tab · **Vector style**
- **Handler stubs** – empty `onEnter/onExit`, `onSelect`, `action` and `onPlayerInOut` functions so the
  code runs as-is.
- **Header comment** – generator, version and project name.
- **Spawn + cleanup code** (props) – loads each model with a timeout, creates the objects, applies
  rotation/freeze/collision and deletes them on `onResourceStop`.

## Safety of generated code

- Every string is emitted as an escaped Lua literal (`'`, `\`, newlines, control characters).
- Comments are forced onto a single line, so a name can never break out of a comment.
- Variable names are lower-case identifiers made unique per export and never Lua keywords.
- Events and icons from target options are restricted to `[A-Za-z0-9_-.:]` / `[A-Za-z0-9 _-]`.
