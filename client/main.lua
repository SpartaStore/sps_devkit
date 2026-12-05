-- SPS DEVKIT - client core: permissions, dashboard, commands, tool manager, cleanup
Devkit = {
    perms = nil,          -- resolved by the server; nil until received
    permsRequestedAt = -100000,
    activeTool = nil,     -- name of the active in-world tool
    Tools = {},           -- registry: name -> { start = fn(opts), stop = fn(), module = 'zones' }
    cleanup = {},         -- functions run on resource stop
    knownModels = {},     -- hash -> name (only exact GetHashKey matches)
}

local registeredCommands = {}

local function dbg(...)
    if Config.Debug then print('^1[SPS DEVKIT]^7', ...) end
end
Devkit.debug = dbg

---------------------------------------------------------------------------
-- Known model names (never guessed: only exact hash matches)
---------------------------------------------------------------------------
function Devkit.rememberModel(name)
    if type(name) ~= 'string' or name == '' then return end
    local h = GetHashKey(name)
    Devkit.knownModels[h] = name
    -- also store the unsigned/signed counterpart so either representation resolves
    if h < 0 then Devkit.knownModels[h + 4294967296] = name else Devkit.knownModels[h - 4294967296] = name end
end

for _, name in ipairs(Config.Inspector.KnownModels or {}) do Devkit.rememberModel(name) end

function Devkit.modelName(hash)
    return Devkit.knownModels[hash]
end

---------------------------------------------------------------------------
-- Permissions
---------------------------------------------------------------------------
function Devkit.requestPerms(force)
    local now = GetGameTimer()
    if not force and now - Devkit.permsRequestedAt < 2000 then return end
    Devkit.permsRequestedAt = now
    TriggerServerEvent(SPS.Events.requestPerms)
end

RegisterNetEvent(SPS.Events.perms, function(perms)
    if type(perms) ~= 'table' then return end
    local clean = { access = perms.access == true }
    for _, m in ipairs(SPS.Modules) do clean[m] = clean.access and perms[m] == true end
    Devkit.perms = clean
    NUI.send('perms', clean)
    -- Permission revoked while a tool is running: stop it.
    if Devkit.activeTool then
        local tool = Devkit.Tools[Devkit.activeTool]
        if tool and not clean[tool.module] then Devkit.stopTool() end
    end
    if not clean.access and NUI.visible then Devkit.closeDashboard() end
end)

--- Client-side gate. The server is the source of truth; this only mirrors its answer.
function Devkit.can(module)
    local p = Devkit.perms
    if not p then
        Devkit.requestPerms()
        return false, 'perms_pending'
    end
    if not p.access then return false, 'no_permission' end
    if module and Config.Modules[module] == false then return false, 'module_disabled' end
    if module and not p[module] then return false, 'no_permission' end
    return true
end

local function denyNotice(reason)
    NUI.toast('error', _L(reason or 'no_permission'))
end

---------------------------------------------------------------------------
-- Dashboard
---------------------------------------------------------------------------
function Devkit.openDashboard(page)
    Devkit.requestPerms()
    local ok, reason = Devkit.can()
    if not ok then return denyNotice(reason) end
    NUI.visible = true
    NUI.send('open', { page = page })
    NUI.setFocus(true)
end

function Devkit.closeDashboard()
    NUI.visible = false
    NUI.send('close')
    NUI.setFocus(false)
end

NUI.on('close', function()
    NUI.visible = false
    NUI.setFocus(false)
end)

-- The panel of an active tool (TAB) uses focus without the full dashboard.
NUI.on('panel:close', function()
    NUI.setFocus(false)
end)

NUI.on('init', function()
    Devkit.requestPerms(true)
    return {
        version = SPS.Version,
        schema = SPS.SchemaVersion,
        links = SPS.Links,
        locale = Config.Locale,
        modules = Config.Modules,
        ui = Config.UI,
        coordinates = Config.Coordinates,
        inspector = { min = Config.Inspector.MinDistance, max = Config.Inspector.MaxDistance, default = Config.Inspector.DefaultDistance },
        zones = { maxVertices = Config.Zones.MaxVertices, maxSize = Config.Zones.MaxSize },
        props = { moveSteps = Config.Props.MoveSteps, rotateSteps = Config.Props.RotateSteps, maxPlaced = Config.Props.MaxPlaced },
        projects = Config.Projects,
        world = { allowSpeed = Config.World.AllowSpeedMultiplier },
        commands = registeredCommands,
        toolKeys = Keybinds.Tool,
        perms = Devkit.perms,
    }
end)


---------------------------------------------------------------------------
-- Tool manager (one in-world tool at a time)
---------------------------------------------------------------------------
function Devkit.registerTool(name, def)
    Devkit.Tools[name] = def
end

function Devkit.startTool(name, opts)
    local tool = Devkit.Tools[name]
    if not tool then return false end
    local ok, reason = Devkit.can(tool.module)
    if not ok then denyNotice(reason) return false end
    if Devkit.activeTool and Devkit.activeTool ~= name then
        Devkit.stopTool()
    elseif Devkit.activeTool == name then
        return true
    end
    Devkit.activeTool = name
    local started, err = tool.start(opts or {})
    if started == false then
        Devkit.activeTool = nil
        if err then NUI.toast('error', err) end
        return false
    end
    if NUI.visible then Devkit.closeDashboard() end
    NUI.send('tool', { name = name, active = true })
    return true
end

function Devkit.stopTool()
    local name = Devkit.activeTool
    if not name then return end
    Devkit.activeTool = nil
    local tool = Devkit.Tools[name]
    if tool then
        local ok, err = pcall(tool.stop)
        if not ok then print('^1[SPS DEVKIT] tool stop error: ' .. tostring(err) .. '^7') end
    end
    NUI.send('hud', false)
    NUI.send('tool', { name = name, active = false })
    if NUI.focused and not NUI.visible then NUI.setFocus(false) end
end

NUI.on('tool:start', function(data)
    if type(data.name) ~= 'string' then return { ok = false } end
    return { ok = Devkit.startTool(data.name, type(data.opts) == 'table' and data.opts or {}) }
end)

NUI.on('tool:stop', function()
    Devkit.stopTool()
end)

---------------------------------------------------------------------------
-- In-world tool input helpers
---------------------------------------------------------------------------
local toolControls = {}
for _, def in pairs(Keybinds.Tool) do toolControls[#toolControls + 1] = def.control end
-- also block combat & pause while a tool is active
for _, c in ipairs({ 25, 140, 141, 142, 257, 263, 264, 199, 200, 16, 17, 99, 100 }) do
    toolControls[#toolControls + 1] = c
end

--- Disable the tool keys for this frame (call every frame while a tool is active).
function Devkit.disableToolControls()
    for i = 1, #toolControls do DisableControlAction(0, toolControls[i], true) end
    DisablePlayerFiring(PlayerId(), true)
end

function Devkit.pressed(key)
    if NUI.focused then return false end
    local def = Keybinds.Tool[key]
    return def and IsDisabledControlJustPressed(0, def.control) or false
end

function Devkit.held(key)
    if NUI.focused then return false end
    local def = Keybinds.Tool[key]
    return def and IsDisabledControlPressed(0, def.control) or false
end

--- Step multiplier from the SHIFT (fine) / CTRL (coarse) modifiers.
function Devkit.modifier()
    if Devkit.held('fine') then return 0.1 end
    if Devkit.held('coarse') then return 10.0 end
    return 1.0
end

--- +1 / -1 / 0 from scroll wheel or left/right arrows this frame.
function Devkit.adjustDirection()
    if Devkit.pressed('increase') or Devkit.pressed('increaseAlt') then return 1 end
    if Devkit.pressed('decrease') or Devkit.pressed('decreaseAlt') then return -1 end
    return 0
end

--- Standard exit check for every tool.
function Devkit.exitPressed()
    return Devkit.pressed('exit') or Devkit.pressed('exitAlt')
end

--- Build an on-screen hint entry from a Keybinds.Tool key.
function Devkit.hint(key, text)
    local def = Keybinds.Tool[key]
    return { key = def and def.label or key, text = text }
end

--- Open the tool's editor panel (focus only, dashboard stays hidden).
function Devkit.openPanel()
    NUI.send('panel', { open = true })
    NUI.setFocus(true)
end

---------------------------------------------------------------------------
-- Commands & key mappings
---------------------------------------------------------------------------
local commandActions = {
    dashboard = function() if NUI.visible then Devkit.closeDashboard() else Devkit.openDashboard() end end,
    coords    = function() Devkit.openDashboard('coordinates') end,
    inspect   = function() Devkit.startTool('inspector') end,
    zone      = function(args) Devkit.startTool('zone', { zoneType = args[1] }) end,
    prop      = function(args)
        if args[1] then Devkit.startTool('prop', { model = args[1] }) else Devkit.openDashboard('props') end
    end,
    overlay   = function() if Devkit.toggleOverlay then Devkit.toggleOverlay() end end,
    quickcopy = function(args) if Devkit.quickCopy then Devkit.quickCopy(args[1]) end end,
    quicksave = function(args) if Devkit.quickSave then Devkit.quickSave(table.concat(args, ' ')) end end,
    measure   = function() Devkit.startTool('measure') end,
}

for key, def in pairs(Keybinds.Commands) do
    local action = commandActions[key]
    local enabled = not def.module or Config.Modules[def.module] ~= false
    if enabled and action and type(def.command) == 'string' and def.command ~= '' then
        RegisterCommand(def.command, function(_, args) action(args or {}) end, false)
        registeredCommands[key] = def
        if def.key then
            RegisterKeyMapping(def.command, def.description or def.command, 'keyboard', def.key)
        end
    end
end

---------------------------------------------------------------------------
-- Lifecycle
---------------------------------------------------------------------------
function Devkit.onCleanup(fn) Devkit.cleanup[#Devkit.cleanup + 1] = fn end

AddEventHandler('onResourceStop', function(res)
    if res ~= GetCurrentResourceName() then return end
    if Devkit.activeTool then pcall(Devkit.stopTool) end
    for _, fn in ipairs(Devkit.cleanup) do pcall(fn) end
    if NUI.focused then SetNuiFocus(false, false) end
end)

CreateThread(function()
    -- Wait until the session is active before asking the server for permissions.
    while not NetworkIsSessionStarted() do Wait(500) end
    Devkit.requestPerms(true)
end)
