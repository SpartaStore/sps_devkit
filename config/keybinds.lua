--[[
    SPS DEVKIT - Commands and key mappings

    Key mappings use FiveM's RegisterKeyMapping, so every player can rebind
    them in Settings > Key Bindings > FiveM. The "key" values below are only
    the defaults for players who have never changed them.
    Key names: https://docs.fivem.net/docs/game-references/input-mapper-parameter-ids/keyboard/

    Set key = false to register the command without a default key mapping.
]]

Keybinds = {}

Keybinds.Commands = {
    dashboard = { command = 'spsdevkit',  key = 'HOME', description = 'SPS DEVKIT: Open dashboard' },
    coords    = { command = 'spscoords',  key = false, module = 'coordinates', description = 'SPS DEVKIT: Open Coordinates' },
    inspect   = { command = 'spsinspect', key = false, module = 'inspector',   description = 'SPS DEVKIT: Start the entity inspector' },
    zone      = { command = 'spszone',    key = false, module = 'zones',       description = 'SPS DEVKIT: Start the zone builder' },
    prop      = { command = 'spsprop',    key = false, module = 'props',       description = 'SPS DEVKIT: Place a prop' },
    overlay   = { command = 'spsoverlay', key = false, module = 'coordinates', description = 'SPS DEVKIT: Toggle live coordinates' },
    -- Quick actions: work without opening the dashboard
    quickcopy = { command = 'spscopy',    key = false, module = 'coordinates', description = 'SPS DEVKIT: Copy your position (vector4)' },
    quicksave = { command = 'spssave',    key = false, module = 'coordinates', description = 'SPS DEVKIT: Save your position' },
    measure   = { command = 'spsmeasure', key = false, module = 'world',       description = 'SPS DEVKIT: Measure distance' },
}

--[[
    In-world tool controls (GTA control IDs, group 0). These keys are only read
    while a tool is active, and the conflicting game actions are disabled for
    that time only. Reference: https://docs.fivem.net/docs/game-references/controls/
    Each entry: { control = <id>, label = '<shown in the on-screen hints>' }
]]
Keybinds.Tool = {
    primary    = { control = 24,  label = 'LMB' },       -- place / select / lock
    exit       = { control = 194, label = 'BACKSPACE' }, -- leave the tool
    exitAlt    = { control = 200, label = 'ESC' },
    confirm    = { control = 191, label = 'ENTER' },     -- save to project
    panel      = { control = 37,  label = 'TAB' },       -- open the editor panel
    undo       = { control = 20,  label = 'Z' },
    redo       = { control = 246, label = 'Y' },
    grab       = { control = 47,  label = 'G' },
    delete     = { control = 73,  label = 'X' },
    prevProp   = { control = 44,  label = 'Q' },
    nextProp   = { control = 38,  label = 'E' },
    increase   = { control = 15,  label = 'SCROLL UP' },
    decrease   = { control = 14,  label = 'SCROLL DOWN' },
    increaseAlt= { control = 175, label = 'RIGHT' },
    decreaseAlt= { control = 174, label = 'LEFT' },
    fine       = { control = 21,  label = 'SHIFT' },     -- modifier: x0.1
    coarse     = { control = 36,  label = 'CTRL' },      -- modifier: x10
    forward    = { control = 172, label = 'UP' },
    backward   = { control = 173, label = 'DOWN' },
    up         = { control = 10,  label = 'PAGE UP' },
    down       = { control = 11,  label = 'PAGE DOWN' },
    axis       = { control = 45,  label = 'R' },         -- cycle rotation axis
    snap       = { control = 74,  label = 'H' },         -- ground snap (props)
    freeze     = { control = 23,  label = 'F' },         -- freeze / unfreeze
    duplicate  = { control = 29,  label = 'B' },         -- duplicate preview
    step       = { control = 19,  label = 'ALT' },       -- cycle step size
    copy       = { control = 26,  label = 'C' },
}
