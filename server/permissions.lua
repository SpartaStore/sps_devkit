-- SPS DEVKIT - server-side permission resolution.
-- The client NEVER decides its own permissions: it only receives the result of resolve().
SPSPerms = {}

local Nodes = Permissions.Nodes

local function aceAllows(src, node)
    local allowed = IsPlayerAceAllowed(src, node)
    -- Some FiveM builds return 1/0. Lua also treats 0 as truthy.
    return allowed == true or allowed == 1
end

-- Check enabled framework bridges when their resources are running.
local function bridgeAllows(src)
    local b = Permissions.Bridges
    if not b then return false end

    if b.qbcore and b.qbcore.enabled and GetResourceState(b.qbcore.resource) == 'started' then
        -- QBCore creates and checks ACE objects named after its configured roles.
        for _, group in ipairs(b.qbcore.groups) do
            if aceAllows(src, group) then return true end
        end
    end

    if b.esx and b.esx.enabled and GetResourceState(b.esx.resource) == 'started' then
        local ok, allowed = pcall(function()
            local ESX = exports[b.esx.resource]:getSharedObject()
            local xPlayer = ESX.GetPlayerFromId(src)
            if not xPlayer then return false end
            local group = xPlayer.getGroup()
            for _, g in ipairs(b.esx.groups) do
                if group == g then return true end
            end
            return false
        end)
        if ok and allowed then return true end
    end

    return false
end

--- Resolve every module permission for a player.
--- Returns { access = bool, coordinates = bool, inspector = bool, ... }
function SPSPerms.resolve(src)
    local result = { access = false }
    for _, m in ipairs(SPS.Modules) do result[m] = false end

    -- Match the server admin menu's use of the existing full command grant.
    local full = Permissions.AllowEveryone == true
        or aceAllows(src, 'command')
        or bridgeAllows(src)
    local hasAccess = full or aceAllows(src, Nodes.access)
    if not hasAccess then return result end
    result.access = true

    for _, m in ipairs(SPS.Modules) do
        local enabled = Config.Modules[m] ~= false
        local node = Nodes[m]
        if enabled and node then
            result[m] = full or aceAllows(src, node)
        end
    end
    return result
end

--- Sliding-window rate limiter.
function SPSPerms.newRateLimiter(maxRequests, windowMs, clock)
    local buckets = {}
    clock = clock or GetGameTimer
    local limiter = {}
    function limiter.allow(key)
        local now = clock()
        local b = buckets[key]
        if not b then
            b = {}
            buckets[key] = b
        end
        -- drop expired timestamps
        local i = 1
        while i <= #b do
            if now - b[i] >= windowMs then table.remove(b, i) else i = i + 1 end
        end
        if #b >= maxRequests then return false end
        b[#b + 1] = now
        return true
    end
    function limiter.clear(key) buckets[key] = nil end
    return limiter
end
