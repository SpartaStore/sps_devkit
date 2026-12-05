--[[
    SPS DEVKIT - General configuration
    Developed by SPARTA STORE - https://spartastore.shop/

    Every option below is documented. Defaults are chosen to be safe and
    useful on any server (QBCore, Qbox, ESX or standalone).
    Permission (ACE) configuration lives in config/permissions.lua (server only).
    Commands and key mappings live in config/keybinds.lua.
]]

Config = Config or {}

-- Language used by in-game messages and the NUI. A matching file must exist in
-- locales/<code>.lua (Lua strings) and web/locales/<code>.json (UI strings).
-- Missing keys fall back to English.
Config.Locale = 'en'

-- Prints verbose diagnostics to the F8 / server console. Keep false in production.
Config.Debug = false

-- Enable or disable whole modules. A disabled module is hidden in the UI and
-- refused by the server permission resolver, regardless of ACE permissions.
Config.Modules = {
    coordinates = true,
    inspector   = true,
    zones       = true,
    props       = true,
    projects    = true,
    world       = false, -- Optional World Tools page and /spsmeasure
    export      = true,
}

-- User interface defaults. Players can change scale/precision in Settings;
-- their choice is stored locally on their own machine (client KVP).
Config.UI = {
    DefaultScale = 1.0,        -- 0.75 .. 1.5
    ShowHints    = true,       -- on-screen key hints while an in-world tool is active
    -- Sparta theme colours (hex). Set a value to nil to use the stylesheet default.
    Theme = {
        bg        = '#100E13',
        bg2       = '#151219',
        card      = '#1B1720',
        accent    = '#C41E3A',
        gold      = '#D8B789',
        text      = '#F8F1F6',
        text2     = '#C9BEC8',
        border    = '#302732',
        success   = '#A6D7B3',
    },
}

Config.Coordinates = {
    DefaultPrecision   = 2,    -- decimals used by copy formats (0 .. 6)
    LiveUpdateInterval = 250,  -- ms between live updates while the Coordinates page or overlay is visible (min 100)
}

Config.Inspector = {
    DefaultDistance = 25.0,    -- metres
    MaxDistance     = 150.0,   -- hard cap for the adjustable distance
    MinDistance     = 2.0,
    HighlightColor  = { 196, 30, 58, 255 },
    -- Model names are NEVER guessed. A hash is only resolved to a name when it
    -- exactly matches GetHashKey(name) of a name listed here, a name typed in
    -- the prop tool during this session, or the vehicle display name native.
    KnownModels = {
        'mp_m_freemode_01', 'mp_f_freemode_01',
        'prop_bench_01a', 'prop_chair_01a', 'prop_table_03', 'prop_barrier_work05',
        'prop_mp_cone_01', 'prop_roadcone02a', 'prop_atm_01', 'prop_vend_soda_01',
        'prop_dumpster_01a', 'prop_bin_01a', 'v_med_cor_medstool', 'prop_cs_box_clothes',
    },
}

Config.Zones = {
    MaxVertices     = 64,      -- polygon vertex limit
    MaxHistory      = 100,     -- undo/redo steps kept in memory
    DefaultHeight   = 4.0,     -- default box/poly height (maxZ - minZ)
    DefaultSize     = 2.0,     -- default box width/length and sphere radius
    MaxSize         = 500.0,   -- max width/length/radius in metres
    VisualizeRange  = 200.0,   -- saved zones further than this are not drawn
    MaxVisualized   = 50,      -- max saved zones drawn at once
    Color           = { 196, 30, 58 },
    FillAlpha       = 40,
    LineAlpha       = 220,
}

Config.Props = {
    MaxPlaced        = 50,     -- max local preview props in one session
    MaxDistance      = 150.0,  -- max distance from the player a preview may be moved
    ModelLoadTimeout = 5000,   -- ms
    MoveSteps        = { 0.01, 0.05, 0.1, 0.25, 0.5, 1.0 },
    RotateSteps      = { 1.0, 5.0, 15.0, 45.0, 90.0 },
    PreviewAlpha     = 210,
}

Config.Projects = {
    MaxProjects        = 50,
    MaxItemsPerProject = 500,
    MaxProjectBytes    = 512 * 1024, -- serialized JSON size limit per project
    MaxNameLength      = 64,
    MaxDescriptionLength = 500,
}

Config.World = {
    AllowSpeedMultiplier = false,  -- local sprint/swim multiplier (1.0 .. 1.49, game limit)
    GridSize             = 1.0,    -- metres between grid lines
    GridRadius           = 10,     -- number of cells from the player in each direction
}
