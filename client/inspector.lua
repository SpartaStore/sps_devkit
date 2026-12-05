-- SPS DEVKIT - entity inspector (read-only)
-- Nothing in this file modifies, freezes, deletes or takes control of an entity.
-- The only visual change is a local outline, which is removed when the target changes.
local Inspector = {
    active = false,
    distance = Config.Inspector.DefaultDistance,
    target = 0,
    locked = false,
    outlined = 0,
    lastInfo = nil,
}

local color = Config.Inspector.HighlightColor
local typeNames = SPS.EntityTypes

local function v3(v) return { x = v.x, y = v.y, z = v.z } end

local function setOutline(entity)
    if Inspector.outlined ~= 0 and Inspector.outlined ~= entity and DoesEntityExist(Inspector.outlined) then
        SetEntityDrawOutline(Inspector.outlined, false)
    end
    Inspector.outlined = entity
    if entity ~= 0 and DoesEntityExist(entity) then
        SetEntityDrawOutlineColor(color[1], color[2], color[3], color[4] or 255)
        SetEntityDrawOutlineShader(1)
        SetEntityDrawOutline(entity, true)
    end
end

--- Collect read-only information about an entity.
function Inspector.collect(entity)
    if entity == 0 or not DoesEntityExist(entity) then return nil end
    local etype = GetEntityType(entity)
    local typeName = typeNames[etype]
    if not typeName then return nil end
    local model = GetEntityModel(entity)
    local pos = GetEntityCoords(entity)
    local rot = GetEntityRotation(entity, 2)
    local min, max = GetModelDimensions(model)
    local playerPos = GetEntityCoords(PlayerPedId())

    local info = {
        handle = entity,
        entityType = typeName,
        model = model,
        modelHex = string.format('0x%08X', model & 0xFFFFFFFF),
        modelName = Devkit.modelName(model), -- nil when it cannot be resolved reliably
        x = pos.x, y = pos.y, z = pos.z,
        heading = GetEntityHeading(entity),
        rotation = v3(rot),
        distance = #(pos - playerPos),
        health = GetEntityHealth(entity),
        maxHealth = GetEntityMaxHealth(entity),
        dimensions = { x = max.x - min.x, y = max.y - min.y, z = max.z - min.z },
        networked = NetworkGetEntityIsNetworked(entity) == true or NetworkGetEntityIsNetworked(entity) == 1,
        missionEntity = IsEntityAMissionEntity(entity) and true or false,
        frozen = IsEntityPositionFrozen and IsEntityPositionFrozen(entity) or nil,
        props = {},
    }

    if info.networked then
        info.netId = NetworkGetNetworkIdFromEntity(entity)
        local owner = NetworkGetEntityOwner(entity)
        if owner and owner ~= -1 then
            info.ownerServerId = GetPlayerServerId(owner)
            info.ownedByMe = owner == PlayerId()
        end
    end

    local props = info.props
    if typeName == 'vehicle' then
        local display = GetDisplayNameFromVehicleModel(model)
        if display and display ~= '' and display ~= 'CARNOTFOUND' then
            info.displayName = display
            local label = GetLabelText(display)
            if label and label ~= 'NULL' then info.label = label end
        end
        info.plate = GetVehicleNumberPlateText(entity)
        local primary, secondary = GetVehicleColours(entity)
        local pearl, wheel = GetVehicleExtraColours(entity)
        props.class = GetVehicleClass(entity)
        props.colorPrimary = primary
        props.colorSecondary = secondary
        props.colorPearlescent = pearl
        props.colorWheels = wheel
        props.livery = GetVehicleLivery(entity)
        props.plateIndex = GetVehicleNumberPlateTextIndex(entity)
        props.engineHealth = GetVehicleEngineHealth(entity)
        props.bodyHealth = GetVehicleBodyHealth(entity)
        props.tankHealth = GetVehiclePetrolTankHealth(entity)
        props.fuelLevel = GetVehicleFuelLevel(entity)
        props.dirtLevel = GetVehicleDirtLevel(entity)
        props.lockStatus = GetVehicleDoorLockStatus(entity)
        props.seats = GetVehicleModelNumberOfSeats(model)
        props.windowTint = GetVehicleWindowTint(entity)
        props.speedKmh = GetEntitySpeed(entity) * 3.6
    elseif typeName == 'ped' then
        props.isPlayer = IsPedAPlayer(entity)
        props.armour = GetPedArmour(entity)
        props.inVehicle = IsPedInAnyVehicle(entity, false)
        props.dead = IsPedDeadOrDying(entity, true)
        if props.isPlayer then
            local idx = NetworkGetPlayerIndexFromPed(entity)
            if idx and idx ~= -1 then info.playerServerId = GetPlayerServerId(idx) end
        end
    else
        props.collision = not GetEntityCollisionDisabled(entity)
        props.visible = IsEntityVisible(entity)
    end
    return info
end

local function sendHud()
    local info = Inspector.lastInfo
    local hints = {
        Devkit.hint('primary', Inspector.locked and 'Unlock target' or 'Lock target'),
        Devkit.hint('increase', 'Distance +'), Devkit.hint('decrease', 'Distance -'),
        Devkit.hint('copy', 'Copy model hash'),
        Devkit.hint('confirm', 'Save to project'),
        Devkit.hint('panel', 'Open details'),
        Devkit.hint('exit', 'Exit'),
    }
    NUI.send('hud', {
        tool = 'inspector',
        title = 'Entity Inspector',
        status = Inspector.locked and 'LOCKED' or 'AIMING',
        hints = Devkit.settings.hints and hints or {},
        info = info and {
            { 'Type', info.entityType },
            { 'Model', info.modelName or info.displayName or info.modelHex },
            { 'Handle', tostring(info.handle) },
            { 'Net ID', info.netId and tostring(info.netId) or '-' },
            { 'Distance', string.format('%.2f m', info.distance) },
        } or { { 'Distance', string.format('%.0f m', Inspector.distance) }, { 'Target', 'none' } },
    })
end

local function setTarget(entity)
    if entity == Inspector.target then return end
    Inspector.target = entity
    setOutline(entity)
    Inspector.lastInfo = Inspector.collect(entity)
    NUI.send('inspector:target', Inspector.lastInfo)
    sendHud()
end

local function saveTarget()
    local info = Inspector.lastInfo
    if not info then NUI.toast('error', _L('nothing_to_save')) return end
    local data = {
        entityType = info.entityType,
        model = info.model,
        modelName = info.modelName,
        x = info.x, y = info.y, z = info.z,
        heading = info.heading,
        rotation = info.rotation,
        plate = info.plate,
        props = info.props,
    }
    local name = info.modelName or info.displayName or (info.entityType .. ' ' .. info.modelHex)
    Devkit.addProjectItem('entity', name, data)
end

local function loop()
    local ray = Raycast.new(Raycast.FLAGS_ALL)
    local refreshAt = 0
    while Inspector.active do
        Devkit.disableToolControls()

        if not Inspector.locked then
            local res = ray:poll(Inspector.distance)
            local ent = 0
            if res and res.hit and res.entity and res.entity ~= 0 and DoesEntityExist(res.entity) then
                local t = GetEntityType(res.entity)
                if t >= 1 and t <= 3 then ent = res.entity end
            end
            setTarget(ent)
            -- crosshair dot
            if res and res.coords and res.hit then Draw.point(res.coords, { 255, 255, 255 }, 0.05) end
        elseif Inspector.target ~= 0 and not DoesEntityExist(Inspector.target) then
            Inspector.locked = false
            setTarget(0)
        end

        local ent = Inspector.target
        if ent ~= 0 and DoesEntityExist(ent) then
            Draw.entityBox(ent, color)
            local info = Inspector.lastInfo
            if info then
                local p = GetEntityCoords(ent)
                local label = (info.modelName or info.displayName or info.modelHex)
                Draw.text3d(p.x, p.y, p.z + (info.dimensions.z / 2) + 0.3,
                    string.format('%s  ~c~|  %s  |  %.1fm', label, info.entityType, info.distance), 0.32)
            end
            -- refresh dynamic values (distance, health) a few times per second
            local now = GetGameTimer()
            if now > refreshAt then
                refreshAt = now + 300
                Inspector.lastInfo = Inspector.collect(ent)
                NUI.send('inspector:target', Inspector.lastInfo)
                sendHud()
            end
        end

        if Devkit.pressed('primary') then
            if Inspector.locked then
                Inspector.locked = false
                NUI.toast('info', _L('target_unlocked'))
            elseif Inspector.target ~= 0 then
                Inspector.locked = true
                NUI.toast('info', _L('target_locked'))
            end
            sendHud()
        end

        local dir = Devkit.adjustDirection()
        if dir ~= 0 then
            Inspector.distance = SPS.Utils.clamp(Inspector.distance + dir * 5.0 * Devkit.modifier(),
                Config.Inspector.MinDistance, Config.Inspector.MaxDistance)
            sendHud()
        end

        if Devkit.pressed('copy') and Inspector.lastInfo then
            NUI.copy(tostring(Inspector.lastInfo.model), 'Model hash')
        end
        if Devkit.pressed('confirm') then saveTarget() end
        if Devkit.pressed('panel') then
            NUI.send('open', { page = 'inspector', overlay = true })
            NUI.visible = true
            NUI.setFocus(true)
        end
        if Devkit.exitPressed() then Devkit.stopTool() end
        Wait(0)
    end
end

Devkit.registerTool('inspector', {
    module = 'inspector',
    start = function(opts)
        Inspector.active = true
        Inspector.locked = false
        Inspector.target = 0
        Inspector.lastInfo = nil
        if opts.distance then
            Inspector.distance = SPS.Utils.clamp(tonumber(opts.distance) or Inspector.distance,
                Config.Inspector.MinDistance, Config.Inspector.MaxDistance)
        end
        sendHud()
        CreateThread(loop)
    end,
    stop = function()
        Inspector.active = false
        setOutline(0)
        Inspector.target = 0
    end,
})

NUI.on('inspector:setDistance', function(data)
    local d = tonumber(data.distance)
    if d then
        Inspector.distance = SPS.Utils.clamp(d, Config.Inspector.MinDistance, Config.Inspector.MaxDistance)
    end
    return { ok = true, distance = Inspector.distance }
end)

NUI.on('inspector:save', function()
    saveTarget()
end)

NUI.on('inspector:get', function()
    return { ok = true, info = Inspector.lastInfo, active = Inspector.active, distance = Inspector.distance }
end)

Devkit.onCleanup(function()
    Inspector.active = false
    setOutline(0)
end)
