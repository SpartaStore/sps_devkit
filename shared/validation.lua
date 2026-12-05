-- SPS DEVKIT - schema validation & normalisation (pure Lua, unit-testable)
-- Every piece of project data that is persisted or imported passes through here.
SPS = SPS or {}
local V = {}
SPS.Validation = V

local U = SPS.Utils
local G = SPS.Geometry
local L = SPS.Limits

local function num(v, lo, hi)
    if not U.isFiniteNumber(v) then return nil end
    if lo and v < lo then return nil end
    if hi and v > hi then return nil end
    return v + 0.0
end
V.num = num

local function coord(v) return num(v, -L.coordAbs, L.coordAbs) end

function V.vec3(t)
    if type(t) ~= 'table' then return nil end
    local x, y, z = coord(t.x), coord(t.y), coord(t.z)
    if not (x and y and z) then return nil end
    return { x = x, y = y, z = z }
end

function V.rotation(t)
    if type(t) ~= 'table' then return { x = 0.0, y = 0.0, z = 0.0 } end
    return {
        x = num(t.x, -360, 360) or 0.0,
        y = num(t.y, -360, 360) or 0.0,
        z = num(t.z, -360, 360) or 0.0,
    }
end

local function heading(v) return U.normalizeHeading(num(v, -100000, 100000) or 0.0) end

local function optString(v, max)
    if v == nil then return nil end
    local s = U.sanitizeString(v, max)
    if s == '' then return nil end
    return s
end

-- Flat key/value bag of primitives (used for vehicle properties etc.)
local function primitiveBag(t, maxKeys)
    if type(t) ~= 'table' then return nil end
    local out, n = {}, 0
    for k, v in pairs(t) do
        if type(k) == 'string' and #k <= 32 and k:match('^[%w_]+$') then
            local tv = type(v)
            if tv == 'string' then
                out[k] = U.sanitizeString(v, 64)
            elseif tv == 'number' and U.isFiniteNumber(v) then
                out[k] = v
            elseif tv == 'boolean' then
                out[k] = v
            end
            if out[k] ~= nil then
                n = n + 1
                if n >= maxKeys then break end
            end
        end
    end
    return out
end

local function target(t)
    if type(t) ~= 'table' then return nil end
    local out = {
        label    = optString(t.label, 64),
        icon     = optString(t.icon, 64),
        event    = optString(t.event, 96),
        distance = num(t.distance, 0.1, 50),
    }
    if out.event and not out.event:match('^[%w_%-%.:]+$') then out.event = nil end
    if out.icon and not out.icon:match('^[%w%s%-_]+$') then out.icon = nil end
    if not (out.label or out.icon or out.event or out.distance) then return nil end
    return out
end

--- Validate zone data. opts: { maxVertices, maxSize }
function V.zone(d, opts)
    opts = opts or {}
    if type(d) ~= 'table' then return nil, 'zone_invalid' end
    local zt = d.zoneType
    if not SPS.ZoneTypes[zt] then return nil, 'zone_type' end
    local maxSize = opts.maxSize or 500.0
    local out = { zoneType = zt, target = target(d.target) }

    if zt == 'box' then
        local c = V.vec3(d.center)
        local w, l = num(d.width, 0.1, maxSize), num(d.length, 0.1, maxSize)
        local minZ, maxZ = coord(d.minZ), coord(d.maxZ)
        if not c then return nil, 'zone_center' end
        if not (w and l) then return nil, 'zone_size' end
        if not (minZ and maxZ) then
            local h = num(d.height, 0.1, 1000)
            if not h then return nil, 'zone_height' end
            minZ, maxZ = c.z - h / 2, c.z + h / 2
        end
        if maxZ - minZ < 0.1 then return nil, 'zone_height' end
        out.center = { x = c.x, y = c.y, z = (minZ + maxZ) / 2 }
        out.width, out.length = w, l
        out.heading = heading(d.heading)
        out.minZ, out.maxZ = minZ, maxZ
        out.height = maxZ - minZ
    elseif zt == 'sphere' then
        local c = V.vec3(d.center)
        local r = num(d.radius, 0.1, maxSize)
        if not c then return nil, 'zone_center' end
        if not r then return nil, 'zone_size' end
        out.center, out.radius = c, r
    else
        if type(d.points) ~= 'table' then return nil, 'poly_invalid' end
        local maxV = math.min(opts.maxVertices or 64, L.maxVertices)
        if #d.points > maxV then return nil, 'poly_too_many' end
        local pts = {}
        for i = 1, #d.points do
            local p = d.points[i]
            if type(p) ~= 'table' then return nil, 'poly_invalid' end
            local x, y = coord(p.x), coord(p.y)
            if not (x and y) then return nil, 'poly_invalid' end
            pts[i] = { x = x, y = y }
        end
        local ok, err = G.validatePolygon(pts, maxV)
        if not ok then return nil, err end
        local minZ, maxZ = coord(d.minZ), coord(d.maxZ)
        if not (minZ and maxZ) or maxZ - minZ < 0.1 then return nil, 'zone_height' end
        out.points, out.minZ, out.maxZ = pts, minZ, maxZ
        out.height = maxZ - minZ
        local ctr = G.centroid(pts)
        out.center = { x = ctr.x, y = ctr.y, z = (minZ + maxZ) / 2 }
    end
    return out
end

function V.location(d)
    if type(d) ~= 'table' then return nil, 'data_invalid' end
    local c = V.vec3(d)
    if not c then return nil, 'coords_invalid' end
    c.heading = heading(d.heading)
    c.ground = coord(d.ground)
    c.street = optString(d.street, 96)
    c.area = optString(d.area, 96)
    c.kind = optString(d.kind, 16)
    if d.rotation ~= nil then c.rotation = V.rotation(d.rotation) end
    return c
end

function V.entity(d)
    if type(d) ~= 'table' then return nil, 'data_invalid' end
    local c = V.vec3(d)
    if not c then return nil, 'coords_invalid' end
    if d.entityType ~= 'ped' and d.entityType ~= 'vehicle' and d.entityType ~= 'object' then
        return nil, 'entity_type'
    end
    local model = num(d.model, -2147483648, 4294967295)
    if not model then return nil, 'model_invalid' end
    return {
        entityType = d.entityType,
        model = math.floor(model),
        modelName = optString(d.modelName, 64),
        x = c.x, y = c.y, z = c.z,
        heading = heading(d.heading),
        rotation = V.rotation(d.rotation),
        plate = optString(d.plate, 16),
        props = primitiveBag(d.props, 48),
    }
end

function V.prop(d)
    if type(d) ~= 'table' then return nil, 'data_invalid' end
    local c = V.vec3(d)
    if not c then return nil, 'coords_invalid' end
    local hash = num(d.hash, -2147483648, 4294967295)
    local model = optString(d.model, 64)
    if model and not model:match('^[%w_%-]+$') then return nil, 'model_invalid' end
    if not hash and not model then return nil, 'model_invalid' end
    return {
        model = model,
        hash = hash and math.floor(hash) or nil,
        x = c.x, y = c.y, z = c.z,
        rotation = V.rotation(d.rotation),
        frozen = d.frozen ~= false,
        collision = d.collision ~= false,
    }
end

local dataValidators = { location = V.location, entity = V.entity, zone = V.zone, prop = V.prop }

function V.item(it, opts)
    if type(it) ~= 'table' then return nil, 'item_invalid' end
    if not SPS.ItemTypes[it.type] then return nil, 'item_type' end
    local id = U.sanitizeId(it.id)
    if not id then return nil, 'item_id' end
    local name = optString(it.name, (opts and opts.maxName) or L.nameLength)
    if not name then return nil, 'item_name' end
    local data, err = dataValidators[it.type](it.data, opts)
    if not data then return nil, err end
    return {
        id = id,
        type = it.type,
        name = name,
        description = U.sanitizeString(it.description or '', (opts and opts.maxDescription) or L.descriptionLength, true) or '',
        category = optString(it.category, L.categoryLength),
        createdAt = num(it.createdAt, 0) or 0,
        updatedAt = num(it.updatedAt, 0) or 0,
        data = data,
    }
end

--- Upgrade older/unknown-version payloads to the current schema.
function V.migrate(p)
    if type(p) ~= 'table' then return nil, 'project_invalid' end
    local schema = p.schema
    if schema == nil then
        -- pre-release drafts stored zones/locations in separate arrays
        if type(p.items) ~= 'table' then
            local items = {}
            for _, key in ipairs({ 'locations', 'entities', 'zones', 'props' }) do
                if type(p[key]) == 'table' then
                    local t = key == 'entities' and 'entity' or key:sub(1, -2)
                    for _, it in ipairs(p[key]) do
                        if type(it) == 'table' then
                            it.type = it.type or t
                            items[#items + 1] = it
                        end
                    end
                end
            end
            p.items = items
        end
        p.schema = 1
    elseif type(schema) ~= 'number' or schema > SPS.SchemaVersion then
        return nil, 'schema_unsupported'
    end
    return p
end

--- Validate a full project. Returns normalised project, list of warnings  |  nil, errorKey
--- Invalid items are dropped (and reported as warnings) instead of failing the import.
function V.project(p, opts)
    opts = opts or {}
    local err
    p, err = V.migrate(p)
    if not p then return nil, err end
    local id = U.sanitizeId(p.id)
    if not id then return nil, 'project_id' end
    local name = optString(p.name, opts.maxName or L.nameLength)
    if not name then return nil, 'project_name' end
    if type(p.items) ~= 'table' then return nil, 'project_items' end

    local maxItems = math.min(opts.maxItems or 500, L.maxItems)
    local warnings, items, seen = {}, {}, {}
    for i = 1, #p.items do
        if #items >= maxItems then
            warnings[#warnings + 1] = { index = i, error = 'too_many_items' }
            break
        end
        local it, e = V.item(p.items[i], opts)
        if it and seen[it.id] then it, e = nil, 'item_duplicate' end
        if it then
            seen[it.id] = true
            items[#items + 1] = it
        else
            warnings[#warnings + 1] = { index = i, error = e }
        end
    end

    return {
        schema = SPS.SchemaVersion,
        id = id,
        name = name,
        description = U.sanitizeString(p.description or '', opts.maxDescription or L.descriptionLength, true) or '',
        createdAt = num(p.createdAt, 0) or 0,
        updatedAt = num(p.updatedAt, 0) or 0,
        items = items,
    }, warnings
end

return V
