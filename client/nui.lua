-- SPS DEVKIT - NUI bridge and focus management
NUI = {
    ready = false,   -- the page has loaded and sent "ready"
    focused = false, -- NUI currently has keyboard/mouse focus
    visible = false, -- dashboard is open
    queue = {},
}

--- Send a message to the NUI. Messages sent before the page is ready are queued.
function NUI.send(action, data)
    local msg = { action = action, data = data }
    if not NUI.ready then
        if #NUI.queue < 64 then NUI.queue[#NUI.queue + 1] = msg end
        return
    end
    SendNUIMessage(msg)
end

function NUI.setFocus(state)
    state = state == true
    NUI.focused = state
    SetNuiFocus(state, state)
    SetNuiFocusKeepInput(false)
end

--- Register a NUI callback with error isolation. The handler returns a table
--- (sent back to JS) or nil (sends { ok = true }). Errors never leave focus trapped.
function NUI.on(name, handler)
    RegisterNUICallback(name, function(data, cb)
        if type(data) ~= 'table' then data = {} end
        local ok, res = pcall(handler, data)
        if not ok then
            print(('^1[SPS DEVKIT] NUI callback "%s" failed: %s^7'):format(name, tostring(res)))
            cb({ ok = false, error = 'internal_error' })
            return
        end
        if res == nil then res = { ok = true } end
        cb(res)
    end)
end

function NUI.toast(kind, message)
    NUI.send('toast', { kind = kind, message = message })
end

--- Ask the NUI to copy text (or format coordinates first, then copy).
function NUI.copy(text, label)
    NUI.send('copy', { text = text, label = label })
end

NUI.on('ready', function()
    NUI.ready = true
    for i = 1, #NUI.queue do SendNUIMessage(NUI.queue[i]) end
    NUI.queue = {}
    return { ok = true }
end)

-- Release focus if the resource stops while the dashboard is open.
AddEventHandler('onResourceStop', function(res)
    if res == GetCurrentResourceName() and NUI.focused then
        SetNuiFocus(false, false)
    end
end)
