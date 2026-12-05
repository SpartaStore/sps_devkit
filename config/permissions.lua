--[[
    SPS DEVKIT - Permission configuration (SERVER ONLY - never sent to clients)

    Existing server command admins and QBCore admins get full access.
    For other players, grant granular access with ACE permissions in server.cfg:

        add_ace group.mapper sps_devkit.access allow
        add_ace group.mapper sps_devkit.zones allow
        add_ace group.mapper sps_devkit.coordinates allow
        add_principal identifier.license:xxxxxxxx group.mapper

    ACE is hierarchical: granting "sps_devkit" also grants every
    "sps_devkit.*" node. Every module node additionally requires
    "sps_devkit.access".
]]

Permissions = {}

-- ACE node per module. Granular grants require "access".
Permissions.Nodes = {
    access      = 'sps_devkit.access',
    coordinates = 'sps_devkit.coordinates',
    inspector   = 'sps_devkit.inspect',
    zones       = 'sps_devkit.zones',
    props       = 'sps_devkit.props',
    world       = 'sps_devkit.world',
    projects    = 'sps_devkit.projects',
    export      = 'sps_devkit.export',
}

-- Framework groups can grant full access to all enabled modules.
-- QBCore admin detection is enabled by default. ESX is opt-in.
Permissions.Bridges = {
    qbcore = {
        enabled  = true,
        resource = 'qb-core',
        groups   = { 'god', 'admin' },   -- QBCore ACE role names
    },
    esx = {
        enabled  = false,
        resource = 'es_extended',
        groups   = { 'superadmin', 'admin' }, -- compared with xPlayer.getGroup()
    },
}

-- DEVELOPMENT SERVERS ONLY: grants every player full access.
-- Never enable this on a public server.
Permissions.AllowEveryone = false

-- Permission request rate limit (per player).
Permissions.RateLimit = {
    maxRequests = 6,     -- requests allowed ...
    window      = 10000, -- ... per window (ms)
}
