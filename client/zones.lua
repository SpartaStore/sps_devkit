-- SPS DEVKIT - visual zone builder (box / sphere / polygon) + saved zone visualisation
local U, G, V = SPS.Utils, SPS.Geometry, SPS.Validation
local cfg = Config.Zones
local COLOR = cfg.Color
local HOVER_RANGE = 1.5

local Z = {
    active = false,
    zone = nil,
    name = nil,
    itemId = nil,        -- set when editing an existing project item
    history = {},
    future = {},
    propIndex = 1,
    grabbing = nil,      -- 'center' or vertex index
    hover = nil,         -- hovered vertex index (poly)
    aim = nil,
    dirty = true,
}

local PROPS = {
    box    = { 'heading', 'width', 'length', 'height', 'minZ', 'maxZ' },
    sphere = { 'radius', 'centerZ' },
    poly   = { 'height', 'minZ', 'maxZ' },
}
local PROP_LABELS = {
    heading = 'Heading', width = 'Width', length = 'Length', height = 'Height',
    minZ = 'Min Z', maxZ = 'Max Z', radius = 'Radius', centerZ = 'Center Z',
}

---------------------------------------------------------------------------
-- Zone model helpers
---------------------------------------------------------------------------
local function newZone(zoneType)
    local h = cfg.DefaultHeight
    local s = cfg.DefaultSize
    if zoneType == 'sphere' then
        return { zoneType = 'sphere', center = nil, radius = s }
    elseif zoneType == 'poly' then
        return { zoneType = 'poly', points = {}, minZ = nil, maxZ = nil, height = h }
    end
    return { zoneType = 'box', center = nil, width = s, length = s, heading = 0.0, minZ = nil, maxZ = nil, height = h }
end

local function pushHistory()
    Z.history[#Z.history + 1] = U.deepCopy(Z.zone)
    if #Z.history > cfg.MaxHistory then table.remove(Z.history, 1) end
    Z.future = {}
end

local function undo()
    if #Z.history == 0 then return end
    Z.future[#Z.future + 1] = U.deepCopy(Z.zone)
    Z.zone = table.remove(Z.history)
    Z.grabbing = nil
    Z.dirty = true
end

local function redo()
    if #Z.future == 0 then return end
    Z.history[#Z.history + 1] = U.deepCopy(Z.zone)
    Z.zone = table.remove(Z.future)
    Z.grabbing = nil
    Z.dirty = true
end

local function validate()
    local d = Z.zone
    if d.zoneType == 'poly' and #d.points < 3 then return nil, 'poly_too_few' end
    if d.zoneType ~= 'poly' and not d.center then return nil, 'zone_center' end
    return V.zone(d, { maxVertices = cfg.MaxVertices, maxSize = cfg.MaxSize })
end

local function dims()
    local d = Z.zone
    if d.zoneType == 'box' then
        return { area = (d.width or 0) * (d.length or 0), height = d.minZ and (d.maxZ - d.minZ) or d.height }
    elseif d.zoneType == 'sphere' then
        return { diameter = d.radius * 2, volume = 4 / 3 * math.pi * d.radius ^ 3 }
    end
    local n = #d.points
    return {
        vertices = n,
        area = n >= 3 and math.abs(G.signedArea(d.points)) or 0,
        perimeter = n >= 2 and G.perimeter(d.points) or 0,
        height = d.minZ and (d.maxZ - d.minZ) or d.height,
    }
end

local function sendState()
    Z.dirty = false
    local valid, err = validate()
    NUI.send('zone:state', {
        active = Z.active,
        name = Z.name,
        itemId = Z.itemId,
        zone = Z.zone,
        valid = valid ~= nil,
        error = err,
        property = PROPS[Z.zone.zoneType][Z.propIndex],
        dims = dims(),
        canUndo = #Z.history > 0,
        canRedo = #Z.future > 0,
        maxVertices = cfg.MaxVertices,
    })
    local prop = PROPS[Z.zone.zoneType][Z.propIndex]
    local hints = {}
    if Devkit.settings.hints then
        if Z.zone.zoneType == 'poly' then
            hints[#hints + 1] = Devkit.hint('primary', Z.grabbing and 'Drop vertex' or 'Add vertex')
            hints[#hints + 1] = Devkit.hint('grab', 'Grab vertex')
            hints[#hints + 1] = Devkit.hint('delete', 'Remove vertex')
        else
            hints[#hints + 1] = Devkit.hint('primary', Z.grabbing and 'Drop' or 'Place center')
            hints[#hints + 1] = Devkit.hint('grab', 'Move center')
        end
        hints[#hints + 1] = { key = 'Q / E', text = 'Select property' }
        hints[#hints + 1] = { key = 'SCROLL', text = 'Adjust (SHIFT fine, CTRL coarse)' }
        hints[#hints + 1] = { key = 'Z / Y', text = 'Undo / Redo' }
        hints[#hints + 1] = Devkit.hint('panel', 'Editor panel')
        hints[#hints + 1] = Devkit.hint('confirm', 'Save zone')
        hints[#hints + 1] = Devkit.hint('exit', 'Exit')
    end
    local d = dims()
    local info = { { 'Type', Z.zone.zoneType }, { 'Editing', PROP_LABELS[prop] or prop } }
    if Z.zone.zoneType == 'poly' then info[#info + 1] = { 'Vertices', tostring(d.vertices) } end
    if d.area then info[#info + 1] = { 'Area', string.format('%.2f m²', d.area) } end
    if d.height then info[#info + 1] = { 'Height', string.format('%.2f m', d.height) } end
    if d.diameter then info[#info + 1] = { 'Diameter', string.format('%.2f m', d.diameter) } end
    NUI.send('hud', {
        tool = 'zone',
        title = 'Zone Builder',
        status = valid and 'VALID' or 'INCOMPLETE',
        error = err,
        hints = hints,
        info = info,
    })
end

--- Apply a property adjustment (delta) or absolute value.
local function setProperty(prop, value, isDelta)
    local d = Z.zone
    local function cur()
        if prop == 'height' then return d.minZ and (d.maxZ - d.minZ) or d.height end
        if prop == 'centerZ' then return d.center and d.center.z or 0 end
        return d[prop] or 0
    end
    local v = isDelta and (cur() + value) or value
    if type(v) ~= 'number' or v ~= v then return end
    if prop == 'heading' then
        d.heading = U.normalizeHeading(v)
    elseif prop == 'width' or prop == 'length' or prop == 'radius' then
        d[prop] = U.clamp(v, 0.1, cfg.MaxSize)
    elseif prop == 'height' then
        v = U.clamp(v, 0.1, 1000)
        if d.minZ then
            local mid = (d.minZ + d.maxZ) / 2
            if d.zoneType == 'poly' then
                d.maxZ = d.minZ + v -- polygon height grows upward from the floor
            else
                d.minZ, d.maxZ = mid - v / 2, mid + v / 2
            end
        end
        d.height = v
    elseif prop == 'minZ' then
        if d.maxZ then d.minZ = math.min(v, d.maxZ - 0.1) d.height = d.maxZ - d.minZ end
    elseif prop == 'maxZ' then
        if d.minZ then d.maxZ = math.max(v, d.minZ + 0.1) d.height = d.maxZ - d.minZ end
    elseif prop == 'centerZ' then
        if d.center then d.center.z = v end
    end
    if d.zoneType == 'box' and d.center and d.minZ then d.center.z = (d.minZ + d.maxZ) / 2 end
    Z.dirty = true
end

--- Place the center from an aimed ground point (box floor sits 0.5 m below the hit,
--- sphere center 1 m above it).
local function placeCenter(pos)
    local d = Z.zone
    if d.zoneType == 'box' then
        local h = d.minZ and (d.maxZ - d.minZ) or d.height
        local floorZ = pos.z - 0.5
        d.minZ, d.maxZ = floorZ, floorZ + h
        d.center = { x = pos.x, y = pos.y, z = (d.minZ + d.maxZ) / 2 }
    else
        d.center = { x = pos.x, y = pos.y, z = pos.z + 1.0 }
    end
    Z.dirty = true
end

--- Set an exact center (numeric edit from the panel).
local function setCenterExact(c)
    local d = Z.zone
    if d.zoneType == 'box' then
        local h = d.minZ and (d.maxZ - d.minZ) or d.height
        d.minZ, d.maxZ = c.z - h / 2, c.z + h / 2
    end
    d.center = { x = c.x, y = c.y, z = c.z }
    Z.dirty = true
end

local function addVertex(pos)
    local d = Z.zone
    if #d.points >= cfg.MaxVertices then
        NUI.toast('error', 'Vertex limit reached (' .. cfg.MaxVertices .. ')')
        return
    end
    pushHistory()
    if #d.points == 0 then
        d.minZ = pos.z - 1.0
        d.maxZ = d.minZ + (d.height or cfg.DefaultHeight)
    end
    local insertAt = (Z.hover and Z.hover + 1) or (#d.points + 1)
    table.insert(d.points, insertAt, { x = pos.x, y = pos.y })
    Z.dirty = true
end

local function removeVertex(index)
    local d = Z.zone
    if #d.points == 0 then return end
    index = index or Z.hover or #d.points
    if not d.points[index] then return end
    pushHistory()
    table.remove(d.points, index)
    if Z.grabbing == index then Z.grabbing = nil end
    Z.dirty = true
end

local function saveZone()
    local data, err = validate()
    if not data then
        NUI.toast('error', _L('zone_invalid', err or '?'))
        return false
    end
    local name = Z.name or (data.zoneType:gsub('^%l', string.upper) .. ' zone')
    if Z.itemId then
        NUI.send('project:updateItem', { id = Z.itemId, data = data, name = name })
    else
        Devkit.addProjectItem('zone', name, data)
    end
    NUI.toast('success', _L('zone_saved'))
    Devkit.stopTool()
    return true
end

---------------------------------------------------------------------------
-- Drawing
---------------------------------------------------------------------------
local function drawZone(d, opts)
    opts = opts or {}
    local fill = opts.fill or cfg.FillAlpha
    local line = opts.line or cfg.LineAlpha
    local col = opts.color or COLOR
    if d.zoneType == 'box' and d.center and d.minZ then
        Draw.box(d.center, d.width, d.length, d.heading or 0, d.minZ, d.maxZ, col, line, fill)
        -- heading arrow
        local fx, fy = G.headingToDirection(d.heading or 0)
        local a = { x = d.center.x, y = d.center.y, z = d.minZ + 0.05 }
        local b = { x = a.x + fx * d.length / 2, y = a.y + fy * d.length / 2, z = a.z }
        Draw.line(a, b, { 255, 255, 255 }, 200)
    elseif d.zoneType == 'sphere' and d.center then
        Draw.sphere(d.center, d.radius, col, math.max(fill, 60))
    elseif d.zoneType == 'poly' and d.points and #d.points > 0 then
        local minZ, maxZ = d.minZ or 0, d.maxZ or 0
        if #d.points >= 2 then
            Draw.prism(d.points, minZ, maxZ, col, line, (#d.points >= 3) and fill or 0, opts.selected)
        end
        if opts.vertices then
            for i, p in ipairs(d.points) do
                local c = (i == opts.selected) and { 255, 255, 255 } or col
                Draw.point({ x = p.x, y = p.y, z = minZ }, c, i == opts.selected and 0.3 or 0.2)
                if opts.labels then Draw.text3d(p.x, p.y, maxZ + 0.2, tostring(i), 0.28) end
            end
        end
    end
end

---------------------------------------------------------------------------
-- Builder loop
---------------------------------------------------------------------------
local STEP = { heading = 5.0, width = 0.25, length = 0.25, height = 0.25, minZ = 0.1, maxZ = 0.1, radius = 0.25, centerZ = 0.1 }

local function loop()
    local ray = Raycast.new(Raycast.FLAGS_WORLD)
    local lastSend = 0
    while Z.active do
        Devkit.disableToolControls()
        local d = Z.zone
        local res = ray:poll(80.0)
        local aim = res and res.hit and res.coords or nil
        Z.aim = aim

        -- hover detection (poly)
        if d.zoneType == 'poly' and aim and not Z.grabbing then
            local idx = G.nearestVertex(d.points, aim.x, aim.y, HOVER_RANGE)
            if idx ~= Z.hover then Z.hover = idx end
        elseif d.zoneType ~= 'poly' then
            Z.hover = nil
        end

        -- follow aim while grabbing
        if Z.grabbing and aim then
            if Z.grabbing == 'center' then
                placeCenter(aim)
            elseif d.points[Z.grabbing] then
                d.points[Z.grabbing].x, d.points[Z.grabbing].y = aim.x, aim.y
                Z.dirty = true
            end
        end

        -- input
        if Devkit.pressed('primary') then
            if Z.grabbing then
                Z.grabbing = nil
                Z.dirty = true
            elseif aim then
                if d.zoneType == 'poly' then addVertex(aim) else pushHistory() placeCenter(aim) end
            end
        end
        if Devkit.pressed('grab') then
            if Z.grabbing then
                Z.grabbing = nil
            elseif d.zoneType == 'poly' then
                if Z.hover then pushHistory() Z.grabbing = Z.hover end
            elseif d.center then
                pushHistory()
                Z.grabbing = 'center'
            end
            Z.dirty = true
        end
        if Devkit.pressed('delete') and d.zoneType == 'poly' then removeVertex() end
        if Devkit.pressed('undo') then undo() end
        if Devkit.pressed('redo') then redo() end
        local props = PROPS[d.zoneType]
        if Devkit.pressed('nextProp') then Z.propIndex = (Z.propIndex % #props) + 1 Z.dirty = true end
        if Devkit.pressed('prevProp') then Z.propIndex = ((Z.propIndex - 2) % #props) + 1 Z.dirty = true end
        local dir = Devkit.adjustDirection()
        if dir ~= 0 then
            local prop = props[Z.propIndex]
            pushHistory()
            setProperty(prop, dir * STEP[prop] * Devkit.modifier(), true)
        end
        if Devkit.pressed('panel') then Devkit.openPanel() end
        if Devkit.pressed('confirm') then saveZone() end
        if Devkit.exitPressed() then Devkit.stopTool() break end

        -- draw
        drawZone(d, { vertices = true, labels = true, selected = Z.grabbing ~= 'center' and (Z.grabbing or Z.hover) or nil })
        if aim then
            Draw.point(aim, { 255, 255, 255 }, 0.12)
            if d.zoneType == 'poly' and #d.points > 0 and not Z.grabbing then
                local last = d.points[Z.hover or #d.points]
                Draw.line({ x = last.x, y = last.y, z = d.minZ or aim.z }, aim, { 255, 255, 255 }, 120)
            end
        end

        local now = GetGameTimer()
        if Z.dirty and now - lastSend > 100 then
            lastSend = now
            sendState()
        end
        Wait(0)
    end
end

Devkit.registerTool('zone', {
    module = 'zones',
    start = function(opts)
        local zt = SPS.ZoneTypes[opts.zoneType] and opts.zoneType or 'box'
        Z.itemId = SPS.Utils.sanitizeId(opts.itemId)
        Z.name = SPS.Utils.sanitizeString(opts.name or '', 64)
        if Z.name == '' then Z.name = nil end
        if type(opts.zone) == 'table' then
            local valid = V.zone(opts.zone, { maxVertices = cfg.MaxVertices, maxSize = cfg.MaxSize })
            Z.zone = valid and U.deepCopy(valid) or newZone(zt)
        else
            Z.zone = newZone(zt)
        end
        Z.history, Z.future = {}, {}
        Z.propIndex, Z.grabbing, Z.hover = 1, nil, nil
        Z.active = true
        Z.dirty = true
        sendState()
        CreateThread(loop)
    end,
    stop = function()
        Z.active = false
        Z.grabbing = nil
        NUI.send('zone:state', { active = false })
    end,
})

-- Editor panel operations (numeric edits from the NUI)
NUI.on('zone:edit', function(data)
    if not Z.active then return { ok = false, error = 'not_active' } end
    local op = data.op
    local d = Z.zone
    if op == 'set' and type(data.field) == 'string' and PROP_LABELS[data.field] then
        local v = tonumber(data.value)
        if not v then return { ok = false, error = 'invalid_value' } end
        pushHistory()
        setProperty(data.field, v, false)
    elseif op == 'center' and type(data.center) == 'table' then
        local c = V.vec3(data.center)
        if not c then return { ok = false, error = 'invalid_value' } end
        pushHistory()
        setCenterExact(c)
    elseif op == 'setPoint' and d.zoneType == 'poly' then
        local i = tonumber(data.index)
        local x, y = V.num(data.x, -SPS.Limits.coordAbs, SPS.Limits.coordAbs), V.num(data.y, -SPS.Limits.coordAbs, SPS.Limits.coordAbs)
        if not (i and d.points[i] and x and y) then return { ok = false, error = 'invalid_value' } end
        pushHistory()
        d.points[i] = { x = x, y = y }
    elseif op == 'removePoint' and d.zoneType == 'poly' then
        removeVertex(tonumber(data.index))
    elseif op == 'undo' then undo()
    elseif op == 'redo' then redo()
    elseif op == 'rename' then
        local n = SPS.Utils.sanitizeString(data.name or '', 64)
        Z.name = (n and n ~= '') and n or nil
    elseif op == 'save' then
        return { ok = saveZone() }
    else
        return { ok = false, error = 'unknown_op' }
    end
    Z.dirty = true
    sendState()
    return { ok = true }
end)

---------------------------------------------------------------------------
-- Saved zone visualisation (toggle from the Zones page / Projects)
---------------------------------------------------------------------------
local Vis = { enabled = false, zones = {}, near = {}, running = false }

local function visLoop()
    if Vis.running then return end
    Vis.running = true
    CreateThread(function()
        local filterAt = 0
        while Vis.enabled do
            local now = GetGameTimer()
            if now > filterAt then
                filterAt = now + 1000
                local p = GetEntityCoords(PlayerPedId())
                local near = {}
                for _, z in ipairs(Vis.zones) do
                    local c = z.center
                    if c and #near < cfg.MaxVisualized and G.distance2D(p.x, p.y, c.x, c.y) <= cfg.VisualizeRange then
                        near[#near + 1] = z
                    end
                end
                Vis.near = near
            end
            if #Vis.near > 0 then
                for i = 1, #Vis.near do drawZone(Vis.near[i], { fill = math.floor(cfg.FillAlpha / 2) }) end
                Wait(0)
            else
                Wait(500)
            end
        end
        Vis.running = false
    end)
end

NUI.on('zones:visualize', function(data)
    if not Devkit.can('zones') then return { ok = false, error = 'no_permission' } end
    Vis.enabled = data.enabled == true
    Vis.zones = {}
    if Vis.enabled and type(data.zones) == 'table' then
        for i = 1, math.min(#data.zones, 500) do
            local z = V.zone(data.zones[i], { maxVertices = cfg.MaxVertices, maxSize = cfg.MaxSize })
            if z then Vis.zones[#Vis.zones + 1] = z end
        end
        visLoop()
    end
    return { ok = true, enabled = Vis.enabled, count = #Vis.zones }
end)

Devkit.onCleanup(function()
    Z.active = false
    Vis.enabled = false
end)
