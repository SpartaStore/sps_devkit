# World tools

Set `Config.Modules.world = true` in `config/config.lua` to enable **World Tools** and
`/spsmeasure`. Project waypoints and saved markers are available with World Tools disabled.
The page refreshes once per second while it is open.

| Tool | Details |
| --- | --- |
| Location | Position + heading, ground Z, height above ground, street/crossing, zone name & code, interior ID |
| Waypoint | Coordinates of the map waypoint, ground Z when the area is streamed (otherwise shown as unknown), 2D distance, heading from you, street & zone; *Save location* |
| Player model | Your ped's model hash (signed + hex) and name when reliably known |
| Distance & heading | **Measure in world**: LMB sets point A, LMB again sets point B; the line, 3D/2D distance, height difference and heading A→B are drawn and shown; C copies the distance. Or store A/B from your own position on the page |
| Camera | Rendered camera position, rotation and FOV |
| Grid | 1 m grid on the ground around you (`Config.World.GridSize/GridRadius`); the draw loop only runs while enabled |
| Show in world | Toggle on Overview, Projects, Zones or the palette: markers + labels (within 30 m) + heading arrows for locations, props and entities of the active project, and its zones. Range `Config.Zones.VisualizeRange`, max 100 markers; sleeps when nothing is near |
| GPS waypoint | *Set GPS waypoint* on any saved item puts a waypoint on your own map (`SetNewWaypoint`) |
| Movement speed | Local sprint/swim multiplier 1.00–1.49 (game limit). Reset on resource stop. Can be disabled with `Config.World.AllowSpeedMultiplier` |

None of these tools affect other players. There is intentionally no teleport, god mode, noclip,
weapon, vehicle spawning or economy feature.
