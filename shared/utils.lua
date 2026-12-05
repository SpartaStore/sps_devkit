-- SPS DEVKIT - shared utilities (pure Lua, no natives: unit-testable)
SPS = SPS or {}
local U = {}
SPS.Utils = U

function U.clamp(v, lo, hi)
    if v < lo then return lo end
    if v > hi then return hi end
    return v
end

--- Round half away from zero to `decimals` places.
function U.round(v, decimals)
    local m = 10 ^ (decimals or 0)
    if v >= 0 then
        return math.floor(v * m + 0.5) / m
    end
    return -math.floor(-v * m + 0.5) / m
end

--- Fixed decimal string, never "-0.00".
function U.fixed(v, decimals)
    decimals = decimals or 2
    local s = string.format('%.' .. decimals .. 'f', U.round(v, decimals))
    if tonumber(s) == 0 then
        s = string.format('%.' .. decimals .. 'f', 0)
    end
    return s
end

--- Normalise a heading to [0, 360).
function U.normalizeHeading(h)
    h = h % 360.0
    if h < 0 then h = h + 360.0 end
    return h
end

function U.isFiniteNumber(v)
    return type(v) == 'number' and v == v and v ~= math.huge and v ~= -math.huge
end

function U.deepCopy(t, seen)
    if type(t) ~= 'table' then return t end
    seen = seen or {}
    if seen[t] then return seen[t] end
    local out = {}
    seen[t] = out
    for k, v in pairs(t) do
        out[U.deepCopy(k, seen)] = U.deepCopy(v, seen)
    end
    return out
end

function U.trim(s)
    return (s:gsub('^%s+', ''):gsub('%s+$', ''))
end

--- Sanitise a user string: type check, strip control chars and angle brackets,
--- collapse whitespace (unless multiline), enforce max length (in bytes, UTF-8 safe cut).
function U.sanitizeString(s, maxLen, multiline)
    if type(s) ~= 'string' then return nil end
    if multiline then
        s = s:gsub('\r\n', '\n'):gsub('[%z\1-\9\11-\31\127]', '')
    else
        s = s:gsub('[%z\1-\31\127]', ' ')
    end
    s = s:gsub('[<>]', '')
    if not multiline then s = s:gsub('%s+', ' ') end
    s = U.trim(s)
    if maxLen and #s > maxLen then
        s = s:sub(1, maxLen)
        -- do not leave a broken UTF-8 sequence at the end
        while #s > 0 do
            local last = s:byte(#s)
            if last >= 0x80 and last < 0xC0 then
                -- continuation byte: find lead byte and check completeness
                local i = #s
                while i > 0 and s:byte(i) >= 0x80 and s:byte(i) < 0xC0 do i = i - 1 end
                if i == 0 then s = '' break end
                local lead = s:byte(i)
                local need = lead >= 0xF0 and 4 or lead >= 0xE0 and 3 or lead >= 0xC0 and 2 or 1
                if #s - i + 1 < need then s = s:sub(1, i - 1) end
                break
            elseif last >= 0xC0 then
                s = s:sub(1, #s - 1)
            else
                break
            end
        end
    end
    return s
end

--- Safe identifier: letters, digits, dash, underscore.
function U.sanitizeId(s)
    if type(s) ~= 'string' then return nil end
    s = s:gsub('[^%w%-_]', '')
    if #s == 0 or #s > SPS.Limits.idLength then return nil end
    return s
end

local idCounter = 0
function U.newId(prefix)
    idCounter = idCounter + 1
    local t = os and os.time and os.time() or 0
    return string.format('%s%x%04x%04x', prefix or '', t, math.random(0, 0xFFFF), idCounter % 0xFFFF)
end

function U.tableCount(t)
    local n = 0
    for _ in pairs(t) do n = n + 1 end
    return n
end

return U
