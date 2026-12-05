# Permissions

## Model

1. When a player joins (and at most every few seconds when they open the dashboard), the client
   triggers `sps_devkit:server:requestPermissions` **without any payload**.
2. The server rate-limits the request (default 6 per 10 s per player), then checks existing admin
   permissions and Devkit ACE grants. It answers with a table of booleans.
3. The client only accepts strict `true` values and hides or blocks everything else.

`source` is set by the FiveM runtime and cannot be spoofed. The server never trusts a permission
claim coming from a client, and there are no hidden commands, bypasses or backdoors.

## Automatic admin access

The Devkit grants all enabled modules to players with the full `command` ACE or a QBCore `admin`
or `god` role. A permission for an individual command or the QBCore `mod` role leaves access
subject to the Devkit ACE grants below.

## Granular ACE grants

| Module key | ACE node | Notes |
| --- | --- | --- |
| access | `sps_devkit.access` | Required for granular module grants |
| coordinates | `sps_devkit.coordinates` | |
| inspector | `sps_devkit.inspect` | |
| zones | `sps_devkit.zones` | |
| props | `sps_devkit.props` | |
| world | `sps_devkit.world` | |
| projects | `sps_devkit.projects` | Saving/loading local projects |
| export | `sps_devkit.export` | Export Center |

Node names can be changed in `config/permissions.lua` (`Permissions.Nodes`).
A module that is disabled in `Config.Modules` is denied even when the ACE is granted.

## Examples

```cfg
# Read-only helpers: coordinates + inspector
add_ace group.helper sps_devkit.access allow
add_ace group.helper sps_devkit.coordinates allow
add_ace group.helper sps_devkit.inspect allow

# Mappers
add_ace group.mapper sps_devkit.access allow
add_ace group.mapper sps_devkit.zones allow
add_ace group.mapper sps_devkit.props allow
add_ace group.mapper sps_devkit.projects allow
add_ace group.mapper sps_devkit.export allow

# One specific developer
add_ace identifier.license:xxxxxxxxxxxxxxxx sps_devkit allow

# Exclude a module from a developer group's Devkit grant
add_ace group.developer sps_devkit allow
add_ace group.developer sps_devkit.world deny
```

Check with `test_ace player.<id> sps_devkit.zones` in the server console.

## Framework bridges

For a running `qb-core` resource, the Devkit checks QBCore's existing ACE role names. Enable the ESX bridge in
`config/permissions.lua` to use ESX's `superadmin` and `admin` groups on an ESX server:

```lua
Permissions.Bridges.esx.enabled = true
```

A player matched by a bridge receives **full** access to all enabled modules. If the ESX export fails,
the other permission checks still apply.

## Development servers

`Permissions.AllowEveryone = true` grants everyone full access and prints a warning at start-up.
Never enable it on a public server.

## Limits of client-side protection

The tools themselves run on the client: they read data that the game already exposes to every
client (coordinates, entity models, health…) and create **local, non-networked** preview props.
A player using a cheat/mod menu can read the same data without this resource, so client-side checks
are a usability gate, not a security boundary. What matters is that SPS DEVKIT adds **no server-side
capability** that could be abused: it never spawns networked entities, never teleports or modifies
other players, never touches inventories, money, weapons or databases, and never runs code received
from the network.
