-- SPS DEVKIT - local project persistence (client resource KVP).
-- Projects are stored ONLY on the developer's own machine. Nothing is sent to the
-- server or to any external service. All data is validated before it is written.

local V = SPS.Validation
local KEY_INDEX = 'sps:index'
local KEY_SETTINGS = 'sps:settings'
local function projectKey(id) return 'sps:project:' .. id end

local limits = {
    maxItems = Config.Projects.MaxItemsPerProject,
    maxName = Config.Projects.MaxNameLength,
    maxDescription = Config.Projects.MaxDescriptionLength,
    maxVertices = Config.Zones.MaxVertices,
    maxSize = Config.Zones.MaxSize,
}

local function readIndex()
    local raw = GetResourceKvpString(KEY_INDEX)
    if not raw or raw == '' then return {} end
    local ok, data = pcall(json.decode, raw)
    if not ok or type(data) ~= 'table' then return {} end
    local out = {}
    for _, id in ipairs(data) do
        local clean = SPS.Utils.sanitizeId(id)
        if clean then out[#out + 1] = clean end
    end
    return out
end

local function writeIndex(ids)
    SetResourceKvp(KEY_INDEX, json.encode(ids))
end

local function indexOf(ids, id)
    for i, v in ipairs(ids) do if v == id then return i end end
end

NUI.on('projects:load', function()
    local ok = Devkit.can('projects')
    if not ok then return { ok = false, error = 'no_permission' } end
    local projects, valid = {}, {}
    for _, id in ipairs(readIndex()) do
        local raw = GetResourceKvpString(projectKey(id))
        if raw then
            local okDecode, data = pcall(json.decode, raw)
            if okDecode then
                local p = V.project(data, limits)
                if p then
                    projects[#projects + 1] = p
                    valid[#valid + 1] = id
                end
            end
        end
    end
    writeIndex(valid) -- self-heal: drop entries whose data is missing or corrupt
    local settings = nil
    local rawSettings = GetResourceKvpString(KEY_SETTINGS)
    if rawSettings then
        local okS, s = pcall(json.decode, rawSettings)
        if okS and type(s) == 'table' then settings = s end
    end
    return { ok = true, projects = projects, settings = settings }
end)

NUI.on('projects:save', function(data)
    if not Devkit.can('projects') then return { ok = false, error = 'no_permission' } end
    local project, warnings = V.project(data.project, limits)
    if not project then return { ok = false, error = warnings } end
    local encoded = json.encode(project)
    if #encoded > math.min(Config.Projects.MaxProjectBytes, SPS.Limits.maxProjectBytes) then
        return { ok = false, error = 'project_too_large' }
    end
    local ids = readIndex()
    if not indexOf(ids, project.id) then
        if #ids >= math.min(Config.Projects.MaxProjects, SPS.Limits.maxProjects) then
            return { ok = false, error = 'too_many_projects' }
        end
        ids[#ids + 1] = project.id
        writeIndex(ids)
    end
    SetResourceKvp(projectKey(project.id), encoded)
    return { ok = true, project = project, warnings = warnings }
end)

NUI.on('projects:delete', function(data)
    if not Devkit.can('projects') then return { ok = false, error = 'no_permission' } end
    local id = SPS.Utils.sanitizeId(data.id)
    if not id then return { ok = false, error = 'project_id' } end
    local ids = readIndex()
    local i = indexOf(ids, id)
    if i then table.remove(ids, i) writeIndex(ids) end
    DeleteResourceKvp(projectKey(id))
    return { ok = true }
end)

-- Validate an imported project without saving it (the UI shows warnings first).
NUI.on('projects:validate', function(data)
    local project, warnings = V.project(data.project, limits)
    if not project then return { ok = false, error = warnings } end
    return { ok = true, project = project, warnings = warnings }
end)

NUI.on('settings:save', function(data)
    if type(data.settings) ~= 'table' then return { ok = false } end
    local s = data.settings
    local clean = {
        scale = SPS.Validation.num(s.scale, 0.75, 1.5) or 1.0,
        precision = math.floor(SPS.Validation.num(s.precision, 0, 6) or Config.Coordinates.DefaultPrecision),
        hints = s.hints ~= false,
        activeProject = SPS.Utils.sanitizeId(s.activeProject),
        exportIndent = math.floor(SPS.Validation.num(s.exportIndent, 0, 8) or 4),
        vectorStyle = (s.vectorStyle == 'vec') and 'vec' or 'vector',
        reducedMotion = s.reducedMotion == true,
        onboarded = s.onboarded == true,
        recentModels = {},
    }
    -- recently used prop models (validated names only, max 12)
    if type(s.recentModels) == 'table' then
        for _, m in ipairs(s.recentModels) do
            if type(m) == 'string' and #m <= 64 and m:match('^[%w_%-]+$') then
                clean.recentModels[#clean.recentModels + 1] = m
                if #clean.recentModels >= 12 then break end
            end
        end
    end
    SetResourceKvp(KEY_SETTINGS, json.encode(clean))
    -- apply settings that the Lua side uses
    if Devkit.applySettings then Devkit.applySettings(clean) end
    return { ok = true, settings = clean }
end)

NUI.on('data:reset', function()
    for _, id in ipairs(readIndex()) do DeleteResourceKvp(projectKey(id)) end
    DeleteResourceKvp(KEY_INDEX)
    DeleteResourceKvp(KEY_SETTINGS)
    return { ok = true }
end)

-- Helper for in-world tools: hand a finished item to the UI, which owns the active
-- project, assigns ids/timestamps and persists through projects:save.
function Devkit.addProjectItem(itemType, name, data)
    if not Devkit.can('projects') then
        NUI.toast('error', _L('no_permission'))
        return
    end
    NUI.send('project:addItem', { type = itemType, name = name, data = data })
end

Devkit.settings = { hints = Config.UI.ShowHints, precision = Config.Coordinates.DefaultPrecision }
function Devkit.applySettings(s)
    Devkit.settings.hints = s.hints
    Devkit.settings.precision = s.precision
end
