# Known limitations

These are documented instead of being hidden or faked.

1. **Model names** – GTA V offers no native to convert an arbitrary model hash back to its name.
   Names are shown only for exact matches (configured list, names typed in the prop tool this session)
   and, for vehicles, the game's display name, which is labelled separately because it can differ from
   the spawn name.
2. **Ground Z** – `GetGroundZFor_3dCoord` only works where collision is streamed. Far waypoints and
   points under bridges/interiors may report "not found" or the wrong surface.
3. **Client-side gating** – permissions are resolved on the server, but the tools run on the client.
   A modified client can bypass the UI gate; it gains nothing it could not already do with a mod menu,
   because SPS DEVKIT has no server-side actions to abuse. See [permissions.md](permissions.md#limits-of-client-side-protection).
4. **Clipboard** – FiveM's CEF may block both clipboard APIs in some environments. A toast reports
   failures; text remains selectable.
5. **Network ownership** – owner / network ID are only meaningful with OneSync and for networked
   entities. Local entities report "no (local)".
6. **Prop placement** – previews have collision disabled while editing; placed copies have collision.
   `PlaceObjectOnGroundProperly` may behave unexpectedly on very steep or complex surfaces; adjust
   manually afterwards. Only object models are supported (no peds/vehicles).
7. **Zones** – polygons are treated as flat 2D shapes extruded between min Z and max Z (the same model
   PolyZone and ox_lib use). Sloped polygons are not supported.
8. **ox_lib poly thickness** – exported with all points at the mid Z and `thickness = maxZ − minZ`,
   matching ox_lib's centred extrusion. If you edit the points' Z values manually, ox_lib will flatten
   them to the most common Z.
9. **Projects are per PC** – there is no server-side sharing. Use export/import to share.
10. **Performance** – the resource is designed to be idle when no tool is open (no permanent per-frame
    threads), but no `resmon` figures are claimed until measured on a live server.
11. **Localisation** – only English ships with 1.0.0.
12. **Lua version** – written for FiveM's Lua 5.4 runtime; tests run on a Lua 5.3 VM (fengari), so the
    code avoids 5.4-only syntax.
