# Coordinate tool

Open with `/spscoords` or the **Coordinates** page.

The panel shows X, Y, Z, heading and street. It updates while the page or overlay is visible
and uses your vehicle's position when you are driving.

## Actions

- **Freeze** keeps the displayed position in place. **Resume live** follows you again.
- **Save location** opens a name field and saves the displayed position to the active project.
- **Live overlay** shows coordinates while you play. You can also use `/spsoverlay`.
- Use the waypoint button beside a saved location to find it on your map.

## Copy formats

Select a format, review the preview, and press **Copy**.

| Format | Example (2 decimals) |
| --- | --- |
| vector2 | `vector2(441.12, -982.05)` |
| vector3 | `vector3(441.12, -982.05, 30.68)` |
| vector4 | `vector4(441.12, -982.05, 30.68, 92.40)` |
| vec3 | `vec3(441.12, -982.05, 30.68)` |
| vec4 | `vec4(441.12, -982.05, 30.68, 92.40)` |
| Lua table | `{ x = 441.12, y = -982.05, z = 30.68, heading = 92.40 }` |
| JSON | `{"x": 441.12, "y": -982.05, "z": 30.68, "heading": 92.40}` |
| Plain XYZ | `441.12, -982.05, 30.68` |
| Heading | `92.40` |

Decimals (0–6) apply to every format. Numbers are rounded half away from
zero and `-0.00` is never produced.
