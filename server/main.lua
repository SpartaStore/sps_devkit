-- SPS DEVKIT - server entry point.
-- The server's only job is authorisation: it resolves ACE / bridge permissions and
-- sends the result to the requesting player. No project data ever reaches the server.

local limiter = SPSPerms.newRateLimiter(Permissions.RateLimit.maxRequests, Permissions.RateLimit.window)

local function debug(...)
    if Config.Debug then print('^1[SPS DEVKIT]^7', ...) end
end

RegisterNetEvent(SPS.Events.requestPerms, function()
    local src = source
    -- `source` is set by the server runtime and cannot be spoofed by the client.
    if type(src) ~= 'number' or src <= 0 or not GetPlayerName(src) then return end
    if not limiter.allow(src) then
        debug(('permission request rate-limited for player %d'):format(src))
        return
    end
    local perms = SPSPerms.resolve(src)
    debug(('resolved permissions for player %d: access=%s'):format(src, tostring(perms.access)))
    TriggerClientEvent(SPS.Events.perms, src, perms)
end)

AddEventHandler('playerDropped', function()
    limiter.clear(source)
end)

CreateThread(function()
    if GetCurrentResourceName() ~= SPS.Resource then
        print(('^3[SPS DEVKIT] Resource folder is named "%s". Rename it to "%s" so NUI callbacks and docs match.^7')
            :format(GetCurrentResourceName(), SPS.Resource))
    end
    print(('^1[SPS DEVKIT]^7 v%s by SPARTA STORE loaded. Access uses server admin permissions or %s.')
        :format(SPS.Version, Permissions.Nodes.access))
    if Permissions.AllowEveryone then
        print('^3[SPS DEVKIT] WARNING: Permissions.AllowEveryone is enabled. Every player has full access.^7')
    end
end)
