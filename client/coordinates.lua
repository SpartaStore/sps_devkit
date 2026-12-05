-- SPS DEVKIT - coordinate tool (live data, overlay, capture)
Coords = { pageLive = false, overlay = false, loopRunning = false }

local function v3(v) return { x = v.x, y = v.y, z = v.z } end

local streetCache = { t = 0 }
local function streetInfo(pos)
    local now = GetGameTimer()
    if now - streetCache.t < 1000 and streetCache.pos and #(pos - streetCache.pos) < 5.0 then
        return streetCache.street, streetCache.area
    end
    local s1, s2 = GetStreetNameAtCoord(pos.x, pos.y, pos.z)
    local street = GetStreetNameFromHashKey(s1)
    if s2 and s2 ~= 0 then
        local cross = GetStreetNameFromHashKey(s2)
        if cross and cross ~= '' then street = street .. ' / ' .. cross end
    end
    local zoneCode = GetNameOfZone(pos.x, pos.y, pos.z)
    local area = GetLabelText(zoneCode)
    if area == 'NULL' then area = zoneCode end
    streetCache = { t = now, pos = pos, street = street, area = area }
    return street, area
end
Coords.streetInfo = streetInfo

function Coords.groundZ(x, y, z)
    local found, gz = GetGroundZFor_3dCoord(x, y, z + 1.0, false)
    if found then return gz end
    return nil
end

--- Snapshot of every coordinate the tool exposes.
function Coords.snapshot()
    local ped = PlayerPedId()
    local veh = GetVehiclePedIsIn(ped, false)
    local ent = (veh ~= 0) and veh or ped
    local pos = GetEntityCoords(ent)
    local rot = GetEntityRotation(ent, 2)
    local camPos = GetFinalRenderedCamCoord()
    local camRot = GetFinalRenderedCamRot(2)
    local street, area = streetInfo(pos)
    return {
        x = pos.x, y = pos.y, z = pos.z,
        heading = GetEntityHeading(ent),
        rotation = v3(rot),
        ground = Coords.groundZ(pos.x, pos.y, pos.z),
        inVehicle = veh ~= 0,
        camera = { x = camPos.x, y = camPos.y, z = camPos.z, rotation = v3(camRot), fov = GetFinalRenderedCamFov() },
        street = street,
        area = area,
        interior = GetInteriorFromEntity(ped),
    }
end

local function ensureLoop()
    if Coords.loopRunning then return end
    Coords.loopRunning = true
    CreateThread(function()
        local interval = math.max(100, Config.Coordinates.LiveUpdateInterval or 250)
        while Coords.pageLive or Coords.overlay do
            if Devkit.can('coordinates') then
                NUI.send('coords:live', Coords.snapshot())
            end
            Wait(interval)
        end
        Coords.loopRunning = false
    end)
end

NUI.on('coords:get', function()
    if not Devkit.can('coordinates') then return { ok = false, error = 'no_permission' } end
    return { ok = true, coords = Coords.snapshot() }
end)

-- The Coordinates page asks for live data only while it is visible.
NUI.on('coords:live', function(data)
    Coords.pageLive = data.enabled == true and Devkit.can('coordinates') == true
    if Coords.pageLive then ensureLoop() end
end)

function Devkit.toggleOverlay(force)
    local ok, reason = Devkit.can('coordinates')
    if not ok then NUI.toast('error', _L(reason)) return end
    if force ~= nil then Coords.overlay = force else Coords.overlay = not Coords.overlay end
    NUI.send('overlay', { enabled = Coords.overlay })
    if Coords.overlay then ensureLoop() end
end

NUI.on('coords:overlay', function(data)
    Devkit.toggleOverlay(data.enabled == true)
    return { ok = true, enabled = Coords.overlay }
end)

NUI.on('coords:waypoint', function()
    if not Devkit.can('coordinates') then return { ok = false, error = 'no_permission' } end
    if not IsWaypointActive() then return { ok = false, error = 'no_waypoint' } end
    local blip = GetFirstBlipInfoId(8)
    local c = GetBlipInfoIdCoord(blip)
    local gz = Coords.groundZ(c.x, c.y, 1000.0)
    return { ok = true, coords = { x = c.x, y = c.y, z = gz, groundKnown = gz ~= nil } }
end)

---------------------------------------------------------------------------
-- Quick actions (commands / key mappings, no dashboard needed)
---------------------------------------------------------------------------
local QUICK_FORMATS = { vector2 = true, vector3 = true, vector4 = true, vec3 = true, vec4 = true, lua = true, json = true, xyz = true, heading = true }

--- Copy the current position in a format (default vector4). Formatting happens in the NUI
--- so it uses the player's precision setting.
function Devkit.quickCopy(format)
    local ok, reason = Devkit.can('coordinates')
    if not ok then NUI.toast('error', _L(reason)) return end
    format = QUICK_FORMATS[format] and format or 'vector4'
    NUI.send('copyFormat', { format = format, data = Coords.snapshot() })
end

--- Save the current position to the active project with an automatic (or given) name.
function Devkit.quickSave(name)
    local ok, reason = Devkit.can('coordinates')
    if not ok then NUI.toast('error', _L(reason)) return end
    local c = Coords.snapshot()
    name = SPS.Utils.sanitizeString(name or '', 64)
    if not name or name == '' then
        name = (c.street and c.street ~= '' and c.street:match('^[^/]+'):gsub('%s+$', '')) or 'Location'
    end
    Devkit.addProjectItem('location', name, {
        x = c.x, y = c.y, z = c.z, heading = c.heading, ground = c.ground,
        street = c.street, area = c.area, kind = 'quick', rotation = c.rotation,
    })
end

NUI.on('coords:quickSave', function(data)
    Devkit.quickSave(type(data.name) == 'string' and data.name or nil)
end)

Devkit.onCleanup(function()
    Coords.pageLive = false
    Coords.overlay = false
end)
