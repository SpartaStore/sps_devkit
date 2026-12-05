-- SPS DEVKIT - shared constants
SPS = SPS or {}

SPS.Name          = 'SPS DEVKIT'
SPS.Resource      = 'sps_devkit'
SPS.Version       = '1.2.0'
SPS.SchemaVersion = 1
SPS.Links = {
    website = 'https://spartastore.shop/',
    discord = 'https://discord.gg/33T4U3VeZT',
    github  = 'https://github.com/SpartaStore',
    youtube = 'https://www.youtube.com/@SpartaServices',
}

SPS.Events = {
    requestPerms = 'sps_devkit:server:requestPermissions',
    perms        = 'sps_devkit:client:permissions',
}

SPS.ItemTypes = { location = true, entity = true, zone = true, prop = true }
SPS.ZoneTypes = { box = true, sphere = true, poly = true }
SPS.EntityTypes = { [1] = 'ped', [2] = 'vehicle', [3] = 'object' }

-- Permission keys known to the client UI (module names, not ACE nodes)
SPS.Modules = { 'coordinates', 'inspector', 'zones', 'props', 'projects', 'world', 'export' }

-- Hard limits that apply regardless of configuration (defence in depth)
SPS.Limits = {
    nameLength        = 64,
    descriptionLength = 500,
    categoryLength    = 32,
    idLength          = 48,
    coordAbs          = 20000.0,  -- GTA map fits comfortably within +/- 20 km
    maxVertices       = 256,
    maxItems          = 5000,
    maxProjects       = 500,
    maxProjectBytes   = 4 * 1024 * 1024,
}
