-- SPS DEVKIT - geometry helpers (pure Lua, works with FiveM vectors or {x=,y=,z=} tables)
SPS = SPS or {}
local G = {}
SPS.Geometry = G

local sin, cos, rad, deg, sqrt, abs = math.sin, math.cos, math.rad, math.deg, math.sqrt, math.abs
local atan2 = math.atan2 or function(y, x) return math.atan(y, x) end

--- Rotate a 2D offset counter-clockwise by heading degrees (GTA heading convention:
--- heading 0 faces +Y (north), 90 faces -X (west)).
function G.rotate2D(x, y, headingDeg)
    local r = rad(headingDeg or 0)
    local c, s = cos(r), sin(r)
    return x * c - y * s, x * s + y * c
end

--- Unit forward vector for a GTA heading.
function G.headingToDirection(headingDeg)
    local r = rad(headingDeg)
    return -sin(r), cos(r)
end

--- GTA heading (0..360) pointing from a to b.
function G.headingBetween(ax, ay, bx, by)
    local dx, dy = bx - ax, by - ay
    if dx == 0 and dy == 0 then return 0.0 end
    local h = deg(atan2(-dx, dy))
    if h < 0 then h = h + 360.0 end
    if h >= 360.0 then h = h - 360.0 end
    return h
end

function G.distance2D(ax, ay, bx, by)
    local dx, dy = bx - ax, by - ay
    return sqrt(dx * dx + dy * dy)
end

function G.distance3D(ax, ay, az, bx, by, bz)
    local dx, dy, dz = bx - ax, by - ay, bz - az
    return sqrt(dx * dx + dy * dy + dz * dz)
end

--- Corners (2D) of a box zone: center, width (local X), length (local Y), heading.
--- Returned counter-clockwise starting at local (-w/2, -l/2).
function G.boxCorners(cx, cy, width, length, heading)
    local hw, hl = width / 2, length / 2
    local local_ = { { -hw, -hl }, { hw, -hl }, { hw, hl }, { -hw, hl } }
    local out = {}
    for i = 1, 4 do
        local rx, ry = G.rotate2D(local_[i][1], local_[i][2], heading)
        out[i] = { x = cx + rx, y = cy + ry }
    end
    return out
end

--- Signed polygon area (positive = counter-clockwise).
function G.signedArea(points)
    local n = #points
    local a = 0.0
    for i = 1, n do
        local p, q = points[i], points[(i % n) + 1]
        a = a + (p.x * q.y - q.x * p.y)
    end
    return a / 2
end

function G.centroid(points)
    local n = #points
    if n == 0 then return { x = 0, y = 0 } end
    local sx, sy = 0, 0
    for i = 1, n do sx = sx + points[i].x; sy = sy + points[i].y end
    return { x = sx / n, y = sy / n }
end

function G.perimeter(points)
    local n, p = #points, 0.0
    for i = 1, n do
        local a, b = points[i], points[(i % n) + 1]
        p = p + G.distance2D(a.x, a.y, b.x, b.y)
    end
    return p
end

local function orient(a, b, c)
    local v = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y)
    if abs(v) < 1e-9 then return 0 end
    return v > 0 and 1 or 2
end

local function onSegment(a, b, c)
    return b.x <= math.max(a.x, c.x) + 1e-9 and b.x >= math.min(a.x, c.x) - 1e-9
       and b.y <= math.max(a.y, c.y) + 1e-9 and b.y >= math.min(a.y, c.y) - 1e-9
end

function G.segmentsIntersect(p1, q1, p2, q2)
    local o1, o2 = orient(p1, q1, p2), orient(p1, q1, q2)
    local o3, o4 = orient(p2, q2, p1), orient(p2, q2, q1)
    if o1 ~= o2 and o3 ~= o4 then return true end
    if o1 == 0 and onSegment(p1, p2, q1) then return true end
    if o2 == 0 and onSegment(p1, q2, q1) then return true end
    if o3 == 0 and onSegment(p2, p1, q2) then return true end
    if o4 == 0 and onSegment(p2, q1, q2) then return true end
    return false
end

--- True when any two non-adjacent edges intersect.
function G.isSelfIntersecting(points)
    local n = #points
    if n < 4 then return false end
    for i = 1, n do
        local a1, a2 = points[i], points[(i % n) + 1]
        for j = i + 1, n do
            local adjacent = (j == i + 1) or (i == 1 and j == n)
            if not adjacent then
                local b1, b2 = points[j], points[(j % n) + 1]
                if G.segmentsIntersect(a1, a2, b1, b2) then return true end
            end
        end
    end
    return false
end

--- Validate a polygon. Returns ok, errorKey.
function G.validatePolygon(points, maxVertices)
    if type(points) ~= 'table' then return false, 'poly_invalid' end
    local n = #points
    if n < 3 then return false, 'poly_too_few' end
    if maxVertices and n > maxVertices then return false, 'poly_too_many' end
    for i = 1, n do
        local a, b = points[i], points[(i % n) + 1]
        if G.distance2D(a.x, a.y, b.x, b.y) < 0.01 then return false, 'poly_duplicate' end
    end
    if G.isSelfIntersecting(points) then return false, 'poly_self_intersect' end
    if abs(G.signedArea(points)) < 0.05 then return false, 'poly_no_area' end
    return true
end

--- Point in polygon (ray casting), 2D.
function G.pointInPolygon(px, py, points)
    local inside, n = false, #points
    local j = n
    for i = 1, n do
        local pi, pj = points[i], points[j]
        if ((pi.y > py) ~= (pj.y > py)) and (px < (pj.x - pi.x) * (py - pi.y) / (pj.y - pi.y) + pi.x) then
            inside = not inside
        end
        j = i
    end
    return inside
end

--- Index of the vertex closest to (x, y) within maxDist, or nil.
function G.nearestVertex(points, x, y, maxDist)
    local best, bestD = nil, maxDist or math.huge
    for i = 1, #points do
        local d = G.distance2D(points[i].x, points[i].y, x, y)
        if d <= bestD then best, bestD = i, d end
    end
    return best, bestD
end

return G
