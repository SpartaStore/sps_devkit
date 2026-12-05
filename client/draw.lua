-- SPS DEVKIT - world-space drawing helpers. Only called from loops of active tools.
Draw = {}

local DrawLine, DrawPoly = DrawLine, DrawPoly
local G = SPS.Geometry

function Draw.line(a, b, c, alpha)
    DrawLine(a.x, a.y, a.z, b.x, b.y, b.z, c[1], c[2], c[3], alpha or 255)
end

-- Double-sided quad (DrawPoly culls back faces).
local function quad(a, b, cc, d, c, alpha)
    DrawPoly(a.x, a.y, a.z, b.x, b.y, b.z, cc.x, cc.y, cc.z, c[1], c[2], c[3], alpha)
    DrawPoly(cc.x, cc.y, cc.z, b.x, b.y, b.z, a.x, a.y, a.z, c[1], c[2], c[3], alpha)
    DrawPoly(a.x, a.y, a.z, cc.x, cc.y, cc.z, d.x, d.y, d.z, c[1], c[2], c[3], alpha)
    DrawPoly(d.x, d.y, d.z, cc.x, cc.y, cc.z, a.x, a.y, a.z, c[1], c[2], c[3], alpha)
end

--- Extruded polygon (list of {x,y}) between minZ and maxZ: outline + translucent walls.
function Draw.prism(points, minZ, maxZ, color, lineAlpha, fillAlpha, selected)
    local n = #points
    for i = 1, n do
        local p, q = points[i], points[(i % n) + 1]
        local pb = { x = p.x, y = p.y, z = minZ }
        local pt = { x = p.x, y = p.y, z = maxZ }
        local qb = { x = q.x, y = q.y, z = minZ }
        local qt = { x = q.x, y = q.y, z = maxZ }
        Draw.line(pb, qb, color, lineAlpha)
        Draw.line(pt, qt, color, lineAlpha)
        local vc = (selected == i) and { 255, 255, 255 } or color
        Draw.line(pb, pt, vc, lineAlpha)
        if fillAlpha and fillAlpha > 0 then quad(pb, qb, qt, pt, color, fillAlpha) end
    end
end

function Draw.box(center, width, length, heading, minZ, maxZ, color, lineAlpha, fillAlpha)
    local corners = G.boxCorners(center.x, center.y, width, length, heading)
    Draw.prism(corners, minZ, maxZ, color, lineAlpha, fillAlpha)
    return corners
end

function Draw.sphere(center, radius, color, alpha)
    -- marker 28 = debug sphere; scale is the diameter
    DrawMarker(28, center.x, center.y, center.z, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
        radius * 2.0, radius * 2.0, radius * 2.0, color[1], color[2], color[3], alpha,
        false, false, 2, false, nil, nil, false)
end

function Draw.point(pos, color, size)
    size = size or 0.15
    DrawMarker(28, pos.x, pos.y, pos.z, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
        size, size, size, color[1], color[2], color[3], 200, false, false, 2, false, nil, nil, false)
end

--- 3D text anchored to a world position.
function Draw.text3d(x, y, z, text, scale)
    SetDrawOrigin(x, y, z, 0)
    SetTextScale(0.0, scale or 0.3)
    SetTextFont(0)
    SetTextProportional(true)
    SetTextColour(245, 247, 250, 230)
    SetTextOutline()
    SetTextCentre(true)
    BeginTextCommandDisplayText('STRING')
    AddTextComponentSubstringPlayerName(text)
    EndTextCommandDisplayText(0.0, 0.0)
    ClearDrawOrigin()
end

--- Oriented bounding box of an entity (model dimensions transformed by the entity matrix).
function Draw.entityBox(entity, color)
    local min, max = GetModelDimensions(GetEntityModel(entity))
    local c = {
        GetOffsetFromEntityInWorldCoords(entity, min.x, min.y, min.z),
        GetOffsetFromEntityInWorldCoords(entity, max.x, min.y, min.z),
        GetOffsetFromEntityInWorldCoords(entity, max.x, max.y, min.z),
        GetOffsetFromEntityInWorldCoords(entity, min.x, max.y, min.z),
        GetOffsetFromEntityInWorldCoords(entity, min.x, min.y, max.z),
        GetOffsetFromEntityInWorldCoords(entity, max.x, min.y, max.z),
        GetOffsetFromEntityInWorldCoords(entity, max.x, max.y, max.z),
        GetOffsetFromEntityInWorldCoords(entity, min.x, max.y, max.z),
    }
    local edges = { {1,2},{2,3},{3,4},{4,1},{5,6},{6,7},{7,8},{8,5},{1,5},{2,6},{3,7},{4,8} }
    for i = 1, #edges do
        local a, b = c[edges[i][1]], c[edges[i][2]]
        DrawLine(a.x, a.y, a.z, b.x, b.y, b.z, color[1], color[2], color[3], 255)
    end
    return min, max
end

--- Small axis gizmo at a position (X red, Y green, Z blue) oriented by rotation (degrees).
function Draw.axes(entity, len)
    len = len or 1.0
    local o = GetEntityCoords(entity)
    local x = GetOffsetFromEntityInWorldCoords(entity, len, 0.0, 0.0)
    local y = GetOffsetFromEntityInWorldCoords(entity, 0.0, len, 0.0)
    local z = GetOffsetFromEntityInWorldCoords(entity, 0.0, 0.0, len)
    DrawLine(o.x, o.y, o.z, x.x, x.y, x.z, 239, 68, 68, 255)
    DrawLine(o.x, o.y, o.z, y.x, y.y, y.z, 34, 197, 94, 255)
    DrawLine(o.x, o.y, o.z, z.x, z.y, z.z, 59, 130, 246, 255)
end
