-- SPS DEVKIT - prop placement tool
-- Every entity created here is LOCAL (isNetwork = false), tracked, and deleted when the
-- tool exits, the player disconnects (client unload) or the resource stops.
local U, V = SPS.Utils, SPS.Validation
local cfg = Config.Props

local P = {
    active = false,
    model = nil, hash = nil,
    entity = 0,
    pos = nil, rot = { x = 0.0, y = 0.0, z = 0.0 },
    following = true,          -- preview follows the aim point until moved by keyboard / frozen
    axis = 3,                  -- 1 = X (pitch), 2 = Y (roll), 3 = Z (yaw)
    stepIndex = 3,
    placed = {},               -- { entity, model, hash, pos, rot }
    history = {}, future = {},
    dims = nil, minZ = 0.0,
    dirty = true,
}
local tracked = {}             -- every entity this tool created (for guaranteed cleanup)
local AXES = { 'X (pitch)', 'Y (roll)', 'Z (yaw)' }

local function moveStep() return cfg.MoveSteps[math.min(P.stepIndex, #cfg.MoveSteps)] end
local function rotStep() return cfg.RotateSteps[math.min(P.stepIndex, #cfg.RotateSteps)] end

---------------------------------------------------------------------------
-- Model handling
---------------------------------------------------------------------------
local function resolveHash(model)
    if type(model) == 'number' then return math.floor(model) end
    if type(model) ~= 'string' then return nil end
    model = U.trim(model)
    if model == '' then return nil end
    local n = tonumber(model)
    if n then return math.floor(n) end
    if not model:match('^[%w_%-]+$') or #model > 64 then return nil end
    return GetHashKey(model)
end

--- Validate a model without spawning anything. Returns info or nil, error message.
local function checkModel(model)
    local hash = resolveHash(model)
    if not hash then return nil, _L('model_invalid', tostring(model)) end
    if not IsModelInCdimage(hash) or not IsModelValid(hash) then
        return nil, _L('model_invalid', tostring(model))
    end
    if IsModelAVehicle(hash) then return nil, _L('model_vehicle') end
    return hash
end

local function loadModel(hash)
    if HasModelLoaded(hash) then return true end
    RequestModel(hash)
    local deadline = GetGameTimer() + cfg.ModelLoadTimeout
    while not HasModelLoaded(hash) do
        if GetGameTimer() > deadline then return false end
        Wait(0)
    end
    return true
end

local function createLocal(hash, pos, rot, alpha)
    local ent = CreateObjectNoOffset(hash, pos.x, pos.y, pos.z, false, false, false)
    if ent == 0 then return 0 end
    tracked[ent] = true
    SetEntityRotation(ent, rot.x, rot.y, rot.z, 2, false)
    FreezeEntityPosition(ent, true)
    SetEntityCollision(ent, false, false)
    SetEntityInvincible(ent, true)
    if alpha then SetEntityAlpha(ent, alpha, false) end
    return ent
end

local function deleteLocal(ent)
    if ent and ent ~= 0 then
        if DoesEntityExist(ent) then
            SetEntityAsMissionEntity(ent, true, true)
            DeleteObject(ent)
            if DoesEntityExist(ent) then DeleteEntity(ent) end
        end
        tracked[ent] = nil
    end
end

local function deleteAll()
    for ent in pairs(tracked) do deleteLocal(ent) end
    tracked = {}
    P.entity = 0
    P.placed = {}
end

---------------------------------------------------------------------------
-- State
---------------------------------------------------------------------------
local function v3(v) return { x = v.x, y = v.y, z = v.z } end

local function placementData(pl)
    return {
        model = pl.model, hash = pl.hash,
        x = pl.pos.x, y = pl.pos.y, z = pl.pos.z,
        rotation = v3(pl.rot), frozen = true, collision = true,
    }
end

local function sendState()
    P.dirty = false
    local placed = {}
    for i, pl in ipairs(P.placed) do placed[i] = placementData(pl) end
    NUI.send('prop:state', {
        active = P.active,
        model = P.model, hash = P.hash,
        pos = P.pos and v3(P.pos), rot = v3(P.rot),
        following = P.following,
        axis = P.axis,
        moveStep = moveStep(), rotStep = rotStep(),
        dims = P.dims,
        placed = placed,
        canUndo = #P.history > 0, canRedo = #P.future > 0,
        maxPlaced = cfg.MaxPlaced,
    })
    local hints = {}
    if Devkit.settings.hints then
        hints = {
            Devkit.hint('primary', 'Place prop'),
            { key = 'ARROWS / PGUP / PGDN', text = 'Move' },
            { key = 'SCROLL', text = 'Rotate ' .. AXES[P.axis] },
            Devkit.hint('axis', 'Rotation axis'),
            Devkit.hint('step', 'Step size'),
            Devkit.hint('freeze', P.following and 'Freeze position' or 'Follow aim'),
            Devkit.hint('snap', 'Snap to ground'),
            Devkit.hint('duplicate', 'Duplicate'),
            { key = 'Z / Y', text = 'Undo / Redo' },
            Devkit.hint('panel', 'Editor panel'),
            Devkit.hint('confirm', 'Save placements'),
            Devkit.hint('exit', 'Exit (removes previews)'),
        }
    end
    NUI.send('hud', {
        tool = 'prop',
        title = 'Prop Placement',
        status = P.following and 'FOLLOWING AIM' or 'FROZEN',
        hints = hints,
        info = {
            { 'Model', P.model or string.format('0x%08X', (P.hash or 0) & 0xFFFFFFFF) },
            { 'Axis', AXES[P.axis] },
            { 'Step', string.format('%.2f m / %.0f°', moveStep(), rotStep()) },
            { 'Placed', string.format('%d / %d', #P.placed, cfg.MaxPlaced) },
        },
    })
end

local function applyTransform()
    if P.entity ~= 0 and DoesEntityExist(P.entity) and P.pos then
        SetEntityCoordsNoOffset(P.entity, P.pos.x, P.pos.y, P.pos.z, false, false, false)
        SetEntityRotation(P.entity, P.rot.x, P.rot.y, P.rot.z, 2, false)
    end
    P.dirty = true
end

local function withinRange(pos)
    local me = GetEntityCoords(PlayerPedId())
    return #(vector3(pos.x, pos.y, pos.z) - me) <= cfg.MaxDistance
end

-- History of operations (place / remove / transform)
local function pushOp(op)
    P.history[#P.history + 1] = op
    if #P.history > 100 then table.remove(P.history, 1) end
    P.future = {}
end

local lastTransformOp = nil
local function recordTransform(before)
    local now = GetGameTimer()
    -- merge rapid consecutive nudges into one undo step
    if lastTransformOp and now - lastTransformOp.t < 600 and P.history[#P.history] == lastTransformOp then
        lastTransformOp.after = { pos = v3(P.pos), rot = v3(P.rot) }
        lastTransformOp.t = now
        return
    end
    lastTransformOp = { kind = 'transform', before = before, after = { pos = v3(P.pos), rot = v3(P.rot) }, t = now }
    pushOp(lastTransformOp)
end

local function snapshot() return { pos = P.pos and v3(P.pos), rot = v3(P.rot) } end

local function placeCurrent(offsetForDuplicate)
    if not P.pos or P.entity == 0 then return end
    if #P.placed >= cfg.MaxPlaced then
        NUI.toast('error', _L('prop_limit', cfg.MaxPlaced))
        return
    end
    local ent = createLocal(P.hash, P.pos, P.rot, nil)
    if ent == 0 then return end
    SetEntityCollision(ent, true, true)
    local pl = { entity = ent, model = P.model, hash = P.hash, pos = v3(P.pos), rot = v3(P.rot) }
    P.placed[#P.placed + 1] = pl
    pushOp({ kind = 'place', placement = { model = pl.model, hash = pl.hash, pos = v3(pl.pos), rot = v3(pl.rot) }, index = #P.placed })
    if offsetForDuplicate and P.dims then
        local before = snapshot()
        -- shift the preview by the model width along its own X axis
        local off = GetOffsetFromEntityInWorldCoords(P.entity, P.dims.x + 0.05, 0.0, 0.0)
        P.pos = v3(off)
        P.following = false
        applyTransform()
        recordTransform(before)
    end
    P.dirty = true
end

local function removePlaced(index)
    local pl = P.placed[index]
    if not pl then return end
    deleteLocal(pl.entity)
    table.remove(P.placed, index)
    pushOp({ kind = 'remove', placement = { model = pl.model, hash = pl.hash, pos = pl.pos, rot = pl.rot }, index = index })
    P.dirty = true
end

local function respawnPlacement(desc, index)
    if not loadModel(desc.hash) then return end
    local ent = createLocal(desc.hash, desc.pos, desc.rot, nil)
    SetEntityCollision(ent, true, true)
    table.insert(P.placed, math.min(index, #P.placed + 1),
        { entity = ent, model = desc.model, hash = desc.hash, pos = v3(desc.pos), rot = v3(desc.rot) })
end

local function applyOp(op, reverse)
    if op.kind == 'transform' then
        local s = reverse and op.before or op.after
        if s.pos then P.pos = v3(s.pos) end
        P.rot = v3(s.rot)
        P.following = false
        applyTransform()
    elseif (op.kind == 'place' and reverse) or (op.kind == 'remove' and not reverse) then
        local idx = math.min(op.index, #P.placed)
        local pl = P.placed[idx]
        if pl then deleteLocal(pl.entity) table.remove(P.placed, idx) end
    else
        respawnPlacement(op.placement, op.index)
    end
    P.dirty = true
end

local function undo()
    local op = table.remove(P.history)
    if not op then return end
    applyOp(op, true)
    P.future[#P.future + 1] = op
    lastTransformOp = nil
end

local function redo()
    local op = table.remove(P.future)
    if not op then return end
    applyOp(op, false)
    P.history[#P.history + 1] = op
    lastTransformOp = nil
end

local function snapToGround()
    if P.entity == 0 then return end
    local before = snapshot()
    SetEntityCoordsNoOffset(P.entity, P.pos.x, P.pos.y, P.pos.z + 0.5, false, false, false)
    if PlaceObjectOnGroundProperly(P.entity) then
        P.pos = v3(GetEntityCoords(P.entity))
        P.rot = v3(GetEntityRotation(P.entity, 2))
    else
        local found, gz = GetGroundZFor_3dCoord(P.pos.x, P.pos.y, P.pos.z + 2.0, false)
        if found then P.pos.z = gz - P.minZ end
    end
    P.following = false
    applyTransform()
    recordTransform(before)
end

local function saveAll()
    local list = P.placed
    if #list == 0 and P.pos then
        list = { { model = P.model, hash = P.hash, pos = P.pos, rot = P.rot } }
    end
    if #list == 0 then NUI.toast('error', _L('nothing_to_save')) return end
    for i, pl in ipairs(list) do
        local data = V.prop(placementData(pl))
        if data then
            Devkit.addProjectItem('prop', (pl.model or 'prop') .. (#list > 1 and (' #' .. i) or ''), data)
        end
    end
end

local function setModel(model)
    local hash, err = checkModel(model)
    if not hash then return false, err end
    if not loadModel(hash) then return false, _L('model_timeout', tostring(model)) end
    local name = type(model) == 'string' and not tonumber(model) and U.trim(model) or nil
    if name then Devkit.rememberModel(name) end
    local min, max = GetModelDimensions(hash)
    P.dims = { x = max.x - min.x, y = max.y - min.y, z = max.z - min.z }
    P.minZ = min.z
    local oldHash = P.hash
    P.model, P.hash = name or Devkit.modelName(hash), hash
    local pos = P.pos or v3(GetOffsetFromEntityInWorldCoords(PlayerPedId(), 0.0, 2.0, 0.0))
    if P.entity ~= 0 then deleteLocal(P.entity) end
    P.entity = createLocal(hash, pos, P.rot, cfg.PreviewAlpha)
    if P.entity == 0 then return false, _L('model_invalid', tostring(model)) end
    P.pos = pos
    -- release the previous model if no placed prop still uses it
    if oldHash and oldHash ~= hash then
        local used = false
        for _, pl in ipairs(P.placed) do if pl.hash == oldHash then used = true break end end
        if not used then SetModelAsNoLongerNeeded(oldHash) end
    end
    P.dirty = true
    return true
end

---------------------------------------------------------------------------
-- Loop
---------------------------------------------------------------------------
local function loop()
    local ray = Raycast.new(Raycast.FLAGS_WORLD)
    local lastSend = 0
    while P.active do
        Devkit.disableToolControls()
        local res = ray:poll(60.0, P.entity)

        if P.following and res and res.hit and res.coords then
            local target = { x = res.coords.x, y = res.coords.y, z = res.coords.z - P.minZ }
            if withinRange(target) then
                P.pos = target
                applyTransform()
            end
        end

        -- keyboard movement (camera-relative on X/Y)
        local mx, my, mz = 0, 0, 0
        if Devkit.pressed('forward') then my = 1 end
        if Devkit.pressed('backward') then my = -1 end
        if Devkit.pressed('increaseAlt') then mx = 1 end
        if Devkit.pressed('decreaseAlt') then mx = -1 end
        if Devkit.pressed('up') then mz = 1 end
        if Devkit.pressed('down') then mz = -1 end
        if (mx ~= 0 or my ~= 0 or mz ~= 0) and P.pos then
            local before = snapshot()
            local camRot = GetFinalRenderedCamRot(2)
            local h = math.rad(camRot.z)
            local fx, fy = -math.sin(h), math.cos(h)  -- camera forward on the ground plane
            local rx, ry = fy, -fx                    -- camera right
            local s = moveStep() * Devkit.modifier()
            local nextPos = {
                x = P.pos.x + (fx * my + rx * mx) * s,
                y = P.pos.y + (fy * my + ry * mx) * s,
                z = P.pos.z + mz * s,
            }
            if withinRange(nextPos) then
                P.pos = nextPos
                P.following = false
                applyTransform()
                recordTransform(before)
            else
                NUI.toast('error', _L('prop_too_far'))
            end
        end

        -- rotation (scroll / Q / E)
        local rdir = 0
        if Devkit.pressed('increase') or Devkit.pressed('nextProp') then rdir = 1 end
        if Devkit.pressed('decrease') or Devkit.pressed('prevProp') then rdir = -1 end
        if rdir ~= 0 then
            local before = snapshot()
            local key = ({ 'x', 'y', 'z' })[P.axis]
            local v = P.rot[key] + rdir * rotStep() * Devkit.modifier()
            if v > 180 then v = v - 360 elseif v < -180 then v = v + 360 end
            P.rot[key] = v
            applyTransform()
            recordTransform(before)
        end

        if Devkit.pressed('axis') then P.axis = (P.axis % 3) + 1 P.dirty = true end
        if Devkit.pressed('step') then P.stepIndex = (P.stepIndex % #cfg.MoveSteps) + 1 P.dirty = true end
        if Devkit.pressed('freeze') then P.following = not P.following P.dirty = true end
        if Devkit.pressed('snap') then snapToGround() end
        if Devkit.pressed('primary') then placeCurrent(false) end
        if Devkit.pressed('duplicate') then placeCurrent(true) end
        if Devkit.pressed('delete') then removePlaced(#P.placed) end
        if Devkit.pressed('undo') then undo() end
        if Devkit.pressed('redo') then redo() end
        if Devkit.pressed('copy') and P.pos then
            NUI.send('copyFormat', { format = 'prop', data = placementData({ model = P.model, hash = P.hash, pos = P.pos, rot = P.rot }) })
        end
        if Devkit.pressed('panel') then Devkit.openPanel() end
        if Devkit.pressed('confirm') then saveAll() end
        if Devkit.exitPressed() then Devkit.stopTool() break end

        if P.entity ~= 0 and DoesEntityExist(P.entity) then
            Draw.entityBox(P.entity, Config.Zones.Color)
            Draw.axes(P.entity, math.max(0.5, (P.dims and P.dims.z or 1.0) * 0.6))
        end

        local now = GetGameTimer()
        if P.dirty and now - lastSend > 100 then
            lastSend = now
            sendState()
        end
        Wait(0)
    end
end

Devkit.registerTool('prop', {
    module = 'props',
    start = function(opts)
        if not opts.model or opts.model == '' then
            return false, 'Enter a model name in the Prop Placement page.'
        end
        P.pos, P.rot = nil, { x = 0.0, y = 0.0, z = 0.0 }
        P.following, P.axis = true, 3
        P.history, P.future, P.placed = {}, {}, {}
        local ok, err = setModel(opts.model)
        if not ok then
            deleteAll()
            return false, err
        end
        P.active = true
        sendState()
        CreateThread(loop)
    end,
    stop = function()
        P.active = false
        local hashes = {}
        if P.hash then hashes[P.hash] = true end
        for _, pl in ipairs(P.placed) do hashes[pl.hash] = true end
        deleteAll()
        for h in pairs(hashes) do SetModelAsNoLongerNeeded(h) end
        P.model, P.hash = nil, nil
        NUI.send('prop:state', { active = false })
    end,
})

NUI.on('prop:check', function(data)
    if not Devkit.can('props') then return { ok = false, error = _L('no_permission') } end
    local hash, err = checkModel(data.model)
    if not hash then return { ok = false, error = err } end
    local dims
    if loadModel(hash) then
        local min, max = GetModelDimensions(hash)
        dims = { x = max.x - min.x, y = max.y - min.y, z = max.z - min.z }
        if not P.active or P.hash ~= hash then SetModelAsNoLongerNeeded(hash) end
    end
    if type(data.model) == 'string' and not tonumber(data.model) then Devkit.rememberModel(data.model) end
    return { ok = true, hash = hash, dims = dims }
end)

NUI.on('prop:edit', function(data)
    if not P.active then return { ok = false, error = 'not_active' } end
    local op = data.op
    if op == 'transform' then
        local before = snapshot()
        local pos = data.pos and V.vec3(data.pos)
        if pos then
            if not withinRange(pos) then return { ok = false, error = _L('prop_too_far') } end
            P.pos = pos
        end
        if data.rot then P.rot = V.rotation(data.rot) end
        P.following = false
        applyTransform()
        recordTransform(before)
    elseif op == 'follow' then P.following = data.value == true
    elseif op == 'axis' then P.axis = U.clamp(math.floor(tonumber(data.value) or 3), 1, 3)
    elseif op == 'step' then P.stepIndex = U.clamp(math.floor(tonumber(data.value) or 1), 1, #cfg.MoveSteps)
    elseif op == 'snap' then snapToGround()
    elseif op == 'place' then placeCurrent(false)
    elseif op == 'duplicate' then placeCurrent(true)
    elseif op == 'remove' then removePlaced(tonumber(data.index) or #P.placed)
    elseif op == 'undo' then undo()
    elseif op == 'redo' then redo()
    elseif op == 'save' then saveAll()
    elseif op == 'model' then
        local ok, err = setModel(data.model)
        if not ok then return { ok = false, error = err } end
    else
        return { ok = false, error = 'unknown_op' }
    end
    sendState()
    return { ok = true }
end)

-- Guaranteed cleanup: resource stop or client unload.
Devkit.onCleanup(function()
    P.active = false
    deleteAll()
end)
AddEventHandler('onClientResourceStop', function(res)
    if res == GetCurrentResourceName() then deleteAll() end
end)
