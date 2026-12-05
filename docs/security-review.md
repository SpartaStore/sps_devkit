# Security review summary (1.0.0)

Scope: all Lua (client, server, shared), NUI (HTML/CSS/JS), configuration and generated code.

## Attack surface

| Surface | Exposure | Mitigation |
| --- | --- | --- |
| Server event `sps_devkit:server:requestPermissions` | Any client can trigger it | No payload is read; `source` comes from the runtime; per-player sliding-window rate limit; response contains only booleans for that player; bucket cleared on `playerDropped` |
| Client event `sps_devkit:client:permissions` | Server → client | Only strict `true` values accepted; malformed payloads ignored; revocation stops active tools and closes the UI |
| NUI callbacks | Local page → local Lua | Every callback is wrapped in `pcall`; each checks the module permission; every numeric input is type/range checked (`V.num`, `V.vec3`); unknown operations rejected; field names whitelisted |
| Project persistence | Local KVP | Full schema validation before write; size, count and item limits; ids restricted to `[A-Za-z0-9_-]`; corrupt entries skipped and removed from the index |
| Project import | User-provided JSON | Size limit (2 MB) before parsing; `JSON.parse` only (no eval); validation in JS and again in Lua; invalid items dropped with warnings; newer schemas rejected; `__proto__` keys have no effect (no merge into prototypes) |
| NUI rendering | User strings everywhere | No `innerHTML`/`insertAdjacentHTML`/`eval`/`new Function`; all text via `textContent`; syntax highlighter emits spans with `textContent`; CSP meta restricts scripts to `'self'`; no external CDN or font |
| External links | `openUrl` | Only the four official project links are rendered as buttons |
| Generated code | Pasted into other resources | Strings escaped as Lua literals; comments forced single-line; identifiers sanitised; event/icon fields restricted to safe character sets |
| Entities | Prop previews | Always local (`isNetwork = false`), tracked and deleted on exit/stop; model validated (`IsModelInCdimage`, `IsModelValid`, not a vehicle) and name pattern checked; per-session and distance limits |
| Inspector | Entity data | Read-only natives only; no `NetworkRequestControlOfEntity`, no deletion/freezing; only server IDs (no license/Steam/Discord/IP identifiers) |

## Things the resource deliberately does **not** do

- No networked entity spawning, teleporting, noclip, god mode, weapons, vehicles, money, items, bans or kicks.
- No server-side storage of player data; no identifiers collected.
- No telemetry, analytics, update checks, licensing, remote code or obfuscation.
- No hidden or undocumented commands. All commands are listed in `config/keybinds.lua`.

## Sensitive configuration

`config/permissions.lua` is loaded only as a `server_script`, so ACE node names, bridge groups and
`AllowEveryone` are never sent to clients. `Permissions.AllowEveryone` prints a warning at start-up.

## Residual risks / limits

- Client-side gating can be bypassed by a modified client. Impact is limited to running local tools
  that read data any client can already read. Documented in [permissions.md](permissions.md#limits-of-client-side-protection).
- Framework bridges trust the framework's own group data. QBCore is checked by default when running.
- The CSP allows `connect-src https:` because FiveM NUI callbacks use `https://<resource-name>/`,
  which depends on the folder name.

## Findings fixed during the review

- Exporter comments: an item name containing line breaks could end a Lua comment in generated code.
  Names are now forced onto one line in every comment (test: *generated code escapes user strings*).
- Polygon validation reported a bow-tie polygon as "no area" instead of "self-intersecting"; the order
  of checks was fixed in both Lua and JavaScript.
- The first permission request could be throttled if the game timer was low at start; the throttle
  now starts in the past.
