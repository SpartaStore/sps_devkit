# Troubleshooting

| Problem | Fix |
| --- | --- |
| "You do not have permission" | Check your QBCore `admin` or `god` role, or check existing server command access with `test_ace player.<id> command`. For granular grants, see the [permissions guide](permissions.md). After a role change, open the dashboard to refresh permissions |
| "Checking permissions..." forever | The server did not answer. Is the resource started on the server (`ensure`)? Check the server console for errors. Requests are rate-limited (6 per 10 s); wait and retry |
| HOME does nothing | You may have rebound it. Use `/spsdevkit` or change the binding in Settings → Key Bindings → FiveM. Default keys only apply to players who never bound the command |
| Blank / white UI | The folder must be named `sps_devkit`. Open the F8 console and look for NUI errors. Clear the FiveM cache if you updated files while the client was running |
| Mouse stays visible / stuck | Press ESC. The resource releases focus on close, on tool stop and on resource stop. As a last resort `ensure sps_devkit` again |
| Copy does not work | FiveM's browser sometimes blocks the clipboard. SPS DEVKIT tries two methods; if both fail a toast says so and you can select the text manually |
| Zone cannot be saved | Read the badge/HUD message (e.g. *Polygon edges cross each other*). Use Z to undo or the editor panel to fix vertices |
| Prop model "does not exist" | The name must be a streamed object model. Vehicles are rejected on purpose. Add-on props need to be streamed by a running resource |
| Ground Z "not found" | The ground is not loaded at that position (far away or under the map). Move closer |
| Waypoint Z unknown | Same reason: the waypoint area is not streamed. Travel closer or use a stored location |
| Projects disappeared | Projects are stored per PC (client KVP). They are not shared between machines or players; export/import them to move them |
| Import rejected | The file must be JSON from SPS DEVKIT (or a raw project object). Newer schema versions require updating the resource |

Enable `Config.Debug = true` for extra console output.
