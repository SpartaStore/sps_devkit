-- SPS DEVKIT - world tools: measurement, grid, ground detection, waypoint, model hash,
-- street/zone names, local movement speed. Nothing here affects other players.
local G, U = SPS.Geometry, SPS.Utils

local World = { grid = false, gridRunning = false, speed = 1.0 }

local function v3(v) return { x = v.x, y = v.y, z = v.z } end

---------------------------------------------------------------------------
-- Measurement tool (in-world): LMB sets A, then B. Shows distance / heading.
---------------------------------------------------------------------------
local M = { active = false, a = nil, b = nil }

local function measureResult()
    if not (M.a and M.b) then return nil end
    local a, b = M.a, M.b
    return {
        a = a, b = b,
        distance3D = G.distance3D(a.x, a.y, a.z, b.x, b.y, b.z),
        distance2D = G.distance2D(a.x, a.y, b.x, b.y),
        heightDiff = b.z - a.z,
        heading = G.headingBetween(a.x, a.y, b.x, b.y),
    }
end

local function measureHud()
    local r = measureResult()
    local info = {
        { 'Point A', M.a and string.format('%.2f, %.2f, %.2f', M.a.x, M.a.y, M.a.z) or '-' },
        { 'Point B', M.b and string.format('%.2f, %.2f, %.2f', M.b.x, M.b.y, M.b.z) or '-' },
    }
    if r then
        info[#info + 1] = { 'Distance 3D', string.format('%.3f m', r.distance3D) }
        info[#info + 1] = { 'Distance 2D', string.format('%.3f m', r.distance2D) }
        info[#info + 1] = { 'Height diff', string.format('%.3f m', r.heightDiff) }
        info[#info + 1] = { 'Heading A→B', string.format('%.2f°', r.heading) }
    end
    NUI.send('hud', {
        tool = 'measure',
        title = 'Measure',
        status = (not M.a) and 'SET POINT A' or (not M.b) and 'SET POINT B' or 'DONE',
        hints = Devkit.settings.hints and {
            Devkit.hint('primary', (not M.a or M.b) and 'Set point A' or 'Set point B'),
            Devkit.hint('copy', 'Copy result'),
            Devkit.hint('exit', 'Exit'),
        } or {},
        info = info,
    })
    NUI.send('world:measure', r or { a = M.a, b = M.b })
end

local function measureLoop()
    local ray = Raycast.new(Raycast.FLAGS_WORLD)
    while M.active do
        Devkit.disableToolControls()
        local res = ray:poll(200.0)
        local aim = res and res.hit and res.coords or nil
        if aim then Draw.point(aim, { 255, 255, 255 }, 0.1) end
        if Devkit.pressed('primary') and aim then
            if not M.a or M.b then
                M.a, M.b = v3(aim), nil
                NUI.toast('info', _L('measure_a'))
            else
                M.b = v3(aim)
                NUI.toast('info', _L('measure_b'))
            end
            measureHud()
        end
        local col = Config.Zones.Color
        if M.a then Draw.point(M.a, col, 0.2) end
        if M.b then
            Draw.point(M.b, col, 0.2)
            Draw.line(M.a, M.b, col, 255)
            local r = measureResult()
            Draw.text3d((M.a.x + M.b.x) / 2, (M.a.y + M.b.y) / 2, (M.a.z + M.b.z) / 2 + 0.3,
                string.format('%.2f m  |  %.1f°', r.distance3D, r.heading), 0.35)
        elseif M.a and aim then
            Draw.line(M.a, aim, { 255, 255, 255 }, 150)
            Draw.text3d(aim.x, aim.y, aim.z + 0.3, string.format('%.2f m', #(vector3(M.a.x, M.a.y, M.a.z) - aim)), 0.3)
        end
        if Devkit.pressed('copy') then
            local r = measureResult()
            if r then
                NUI.copy(string.format('%.3f', r.distance3D), 'Distance')
            end
        end
        if Devkit.exitPressed() then Devkit.stopTool() break end
        Wait(0)
    end
end

Devkit.registerTool('measure', {
    module = 'world',
    start = function()
        M.active, M.a, M.b = true, nil, nil
        measureHud()
        CreateThread(measureLoop)
    end,
    stop = function() M.active = false end,
})

---------------------------------------------------------------------------
-- Coordinate grid
---------------------------------------------------------------------------
local function gridLoop()
    if World.gridRunning then return end
    World.gridRunning = true
    CreateThread(function()
        local size, radius = Config.World.GridSize, Config.World.GridRadius
        local cache = { t = 0 }
        while World.grid do
            local now = GetGameTimer()
            if now > cache.t then
                cache.t = now + 250
                local p = GetEntityCoords(PlayerPedId())
                local found, gz = GetGroundZFor_3dCoord(p.x, p.y, p.z + 1.0, false)
                cache.ox = math.floor(p.x / size) * size
                cache.oy = math.floor(p.y / size) * size
                cache.z = (found and gz or (p.z - 1.0)) + 0.03
            end
            local ox, oy, z = cache.ox, cache.oy, cache.z
            local ext = radius * size
            for i = -radius, radius do
                local a = (i == 0) and 200 or 70
                local x = ox + i * size
                DrawLine(x, oy - ext, z, x, oy + ext, z, 196, 30, 58, a)
                local y = oy + i * size
                DrawLine(ox - ext, y, z, ox + ext, y, z, 196, 30, 58, a)
            end
            Wait(0)
        end
        World.gridRunning = false
    end)
end

---------------------------------------------------------------------------
-- Speed multiplier (local player only, game-capped at 1.49)
---------------------------------------------------------------------------
local function setSpeed(mult)
    mult = U.clamp(tonumber(mult) or 1.0, 1.0, 1.49)
    World.speed = mult
    SetRunSprintMultiplierForPlayer(PlayerId(), mult)
    SetSwimMultiplierForPlayer(PlayerId(), mult)
end

---------------------------------------------------------------------------
-- NUI callbacks
---------------------------------------------------------------------------
NUI.on('world:info', function()
    if not Devkit.can('world') then return { ok = false, error = 'no_permission' } end
    local ped = PlayerPedId()
    local pos = GetEntityCoords(ped)
    local street, area = Coords.streetInfo(pos)
    local model = GetEntityModel(ped)
    local info = {
        position = v3(pos),
        heading = GetEntityHeading(ped),
        ground = Coords.groundZ(pos.x, pos.y, pos.z),
        street = street,
        area = area,
        areaCode = GetNameOfZone(pos.x, pos.y, pos.z),
        interior = GetInteriorFromEntity(ped),
        model = model,
        modelHex = string.format('0x%08X', model & 0xFFFFFFFF),
        modelName = Devkit.modelName(model),
        camera = { coords = v3(GetFinalRenderedCamCoord()), rotation = v3(GetFinalRenderedCamRot(2)), fov = GetFinalRenderedCamFov() },
        grid = World.grid,
        speed = World.speed,
        allowSpeed = Config.World.AllowSpeedMultiplier,
    }
    if IsWaypointActive() then
        local c = GetBlipInfoIdCoord(GetFirstBlipInfoId(8))
        local gz = Coords.groundZ(c.x, c.y, 1000.0)
        info.waypoint = {
            x = c.x, y = c.y, z = gz,
            groundKnown = gz ~= nil,
            distance2D = G.distance2D(pos.x, pos.y, c.x, c.y),
            heading = G.headingBetween(pos.x, pos.y, c.x, c.y),
        }
        local ws, wa = Coords.streetInfo(vector3(c.x, c.y, gz or 0.0))
        info.waypoint.street, info.waypoint.area = ws, wa
    end
    return { ok = true, info = info }
end)

NUI.on('world:grid', function(data)
    if not Devkit.can('world') then return { ok = false, error = 'no_permission' } end
    World.grid = data.enabled == true
    if World.grid then gridLoop() end
    return { ok = true, enabled = World.grid }
end)

NUI.on('world:speed', function(data)
    if not Devkit.can('world') then return { ok = false, error = 'no_permission' } end
    if not Config.World.AllowSpeedMultiplier then return { ok = false, error = _L('speed_disabled') } end
    setSpeed(data.value)
    return { ok = true, value = World.speed }
end)

NUI.on('world:measure', function(data)
    if not Devkit.can('world') then return { ok = false, error = 'no_permission' } end
    -- measure between two given points (from the UI)
    local a, b = SPS.Validation.vec3(data.a), SPS.Validation.vec3(data.b)
    if not (a and b) then return { ok = false, error = 'invalid_value' } end
    M.a, M.b = a, b
    return { ok = true, result = measureResult() }
end)

---------------------------------------------------------------------------
-- GPS waypoint to a saved position (your own map only)
---------------------------------------------------------------------------
NUI.on('world:setWaypoint', function(data)
    if not Devkit.can() then return { ok = false, error = 'no_permission' } end
    local lim = SPS.Limits.coordAbs
    local x, y = SPS.Validation.num(data.x, -lim, lim), SPS.Validation.num(data.y, -lim, lim)
    if not (x and y) then return { ok = false, error = 'invalid_value' } end
    SetNewWaypoint(x, y)
    return { ok = true }
end)

---------------------------------------------------------------------------
-- Saved locations / props shown in the world (markers + labels, local only)
---------------------------------------------------------------------------
local Pins = { enabled = false, list = {}, near = {}, running = false }
local PIN_LABEL_RANGE = 30.0

local function pinsLoop()
    if Pins.running then return end
    Pins.running = true
    CreateThread(function()
        local filterAt = 0
        local col = Config.Zones.Color
        while Pins.enabled do
            local now = GetGameTimer()
            local me = GetEntityCoords(PlayerPedId())
            if now > filterAt then
                filterAt = now + 1000
                local near = {}
                for _, p in ipairs(Pins.list) do
                    if #near < 100 and G.distance2D(me.x, me.y, p.x, p.y) <= Config.Zones.VisualizeRange then
                        near[#near + 1] = p
                    end
                end
                Pins.near = near
            end
            if #Pins.near > 0 then
                for i = 1, #Pins.near do
                    local p = Pins.near[i]
                    DrawMarker(2, p.x, p.y, p.z + 0.6, 0.0, 0.0, 0.0, 180.0, 0.0, 0.0, 0.3, 0.3, 0.3,
                        col[1], col[2], col[3], 200, true, true, 2, false, nil, nil, false)
                    if p.heading then
                        local dx, dy = G.headingToDirection(p.heading)
                        DrawLine(p.x, p.y, p.z + 0.05, p.x + dx * 0.8, p.y + dy * 0.8, p.z + 0.05, 255, 255, 255, 200)
                    end
                    if G.distance3D(me.x, me.y, me.z, p.x, p.y, p.z) <= PIN_LABEL_RANGE then
                        Draw.text3d(p.x, p.y, p.z + 1.0, p.name, 0.3)
                    end
                end
                Wait(0)
            else
                Wait(500)
            end
        end
        Pins.running = false
    end)
end

NUI.on('locations:visualize', function(data)
    if not Devkit.can() then return { ok = false, error = 'no_permission' } end
    Pins.enabled = data.enabled == true
    Pins.list = {}
    if Pins.enabled and type(data.pins) == 'table' then
        for i = 1, math.min(#data.pins, 500) do
            local raw = data.pins[i]
            local c = type(raw) == 'table' and SPS.Validation.vec3(raw)
            if c then
                c.name = SPS.Utils.sanitizeString(raw.name or '', 64) or ''
                c.heading = SPS.Validation.num(raw.heading, -360, 360)
                Pins.list[#Pins.list + 1] = c
            end
        end
        pinsLoop()
    end
    return { ok = true, enabled = Pins.enabled, count = #Pins.list }
end)

Devkit.onCleanup(function()
    World.grid = false
    Pins.enabled = false
    M.active = false
    if World.speed ~= 1.0 then setSpeed(1.0) end
end)
