# Prop placement

Position props precisely and save the placement as configuration. **Nothing is spawned for other
players**: every preview is a local, non-networked object (`CreateObjectNoOffset(..., isNetwork = false)`).

## Start

1. **Prop Placement** page → type a model name (e.g. `prop_bench_01a`) or a numeric hash.
2. Select **Start placing** or type `/spsprop prop_bench_01a`. The tool checks the model before
   creating a local preview. If the model fails validation, you can correct the name in the dashboard.

## Controls

| Key | Action |
| --- | --- |
| (aim) | The preview follows your aim point and sits on the surface |
| F | Freeze position / follow aim again |
| ↑ ↓ ← → | Move forward/back/left/right relative to the camera (freezes the preview) |
| PAGE UP / PAGE DOWN | Move up / down |
| Scroll, Q / E | Rotate on the selected axis |
| R | Cycle rotation axis: X (pitch) → Y (roll) → Z (yaw) |
| ALT | Cycle step size (0.01 m … 1 m / 1° … 90°) |
| SHIFT / CTRL | ×0.1 / ×10 on the current step |
| H | Snap to ground (`PlaceObjectOnGroundProperly`, with a ground-Z fallback) |
| LMB | Place: drop a copy at the preview transform |
| B | Duplicate: place a copy and shift the preview by its width |
| X | Remove the last placed copy |
| Z / Y | Undo / redo (moves, rotations, placements, removals) |
| C | Copy the current placement as Lua |
| TAB | Editor panel (exact position/rotation, axis, step, placed list) |
| ENTER | Save all placed copies (or the preview if none) to the active project |
| BACKSPACE / ESC | Exit – **all previews are deleted** |

## Limits & cleanup

- `Config.Props.MaxPlaced` previews per session, `Config.Props.MaxDistance` from the player.
- Every created entity is tracked. They are deleted when you exit the tool, when the resource stops
  (`onResourceStop` / `onClientResourceStop`) and, being local, they disappear when you disconnect.
- Models are released with `SetModelAsNoLongerNeeded` when no longer used.

## Export

Saved placements can be exported as a `local props = { ... }` table (Export Center → *Prop placements*),
optionally with a spawn loop and an `onResourceStop` cleanup handler. The generated spawner also
creates local objects; adapt it if you want server-side/networked spawning in your own resource.
