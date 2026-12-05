# Zone builder

Create zones visually in the world and export them for ox_lib, ox_target, qb-target, PolyZone,
Lua or JSON. The builder itself needs **no external library**.

## Start

- **Zone Builder → New zone**: choose *Box*, *Sphere* or *Polygon*, optionally a name, then **Start builder**.
- Or `/spszone box`, `/spszone sphere`, `/spszone poly`.
- To edit a saved zone: **Edit in world** in the saved-zone list or the project item menu. Saving then
  updates that item instead of creating a new one.

## In-world controls

| Key | Box / sphere | Polygon |
| --- | --- | --- |
| LMB | Place center at the aimed ground point | Add vertex (after the hovered vertex, or at the end) |
| G | Grab / drop the center (it follows your aim) | Grab / drop the hovered vertex |
| X | – | Remove the hovered (or last) vertex |
| Q / E | Select property | Select property |
| Scroll, ← → | Adjust selected property (SHIFT ×0.1, CTRL ×10) | Same |
| Z / Y | Undo / redo | Undo / redo |
| TAB | Editor panel (numeric fields, vertex list) | Same |
| ENTER | Save zone to the active project | Same |
| BACKSPACE / ESC | Exit without saving | Same |

Properties: box → heading, width, length, height, min Z, max Z · sphere → radius, center Z ·
polygon → height, min Z, max Z. The hovered vertex is highlighted white; vertices are numbered.

## Geometry conventions

- **Width** is the size along the zone's local X axis, **length** along local Y.
- **Heading** uses the GTA convention (degrees, counter-clockwise, 0 = north) — the same value
  `GetEntityHeading` returns.
- Box height is centred: `minZ = centerZ − height/2`, `maxZ = centerZ + height/2`.
- Polygon zones are extruded from `minZ` to `maxZ`; changing the height raises `maxZ`.

## Validation

A zone can only be saved when it is valid. The status badge and the HUD show the reason otherwise:

- polygon with fewer than 3 vertices, more than `Config.Zones.MaxVertices`;
- two consecutive vertices at the same position (< 1 cm);
- crossing edges (self-intersection);
- no area (collinear points);
- height below 0.1 m, max Z below min Z;
- sizes outside 0.1 m – `Config.Zones.MaxSize`;
- coordinates outside ±20 km or not numbers.

The same rules are applied again when a project is saved or imported (Lua and JavaScript share them).

## Saved zones

- **Show in world** draws the zones of the active project (only within `VisualizeRange`, max
  `MaxVisualized`, and with a slower loop when none are near).
- **Target options** (label, Font Awesome icon, client event, interaction distance) are used by the
  ox_target and qb-target exports. Without an event, an empty handler is generated.
- Duplicate, delete (with confirmation), copy ox_lib code directly, or open the Export Center.
