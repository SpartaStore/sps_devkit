-- SPS DEVKIT - camera raycasting (asynchronous shape tests, only polled while a tool runs)
Raycast = {}

-- Shape test flags
Raycast.FLAGS_ALL   = -1          -- everything (used by the inspector)
Raycast.FLAGS_WORLD = 1 | 16      -- map + objects (zone points, prop placement)

local function rotToDirection(rot)
    local rx, rz = math.rad(rot.x), math.rad(rot.z)
    local c = math.abs(math.cos(rx))
    return vector3(-math.sin(rz) * c, math.cos(rz) * c, math.sin(rx))
end
Raycast.rotToDirection = rotToDirection

--- Create a raycaster. Call :poll(distance, ignoreEntity) every frame; it returns the
--- latest completed result without blocking: { hit, coords, normal, entity, from, to }.
function Raycast.new(flags)
    local self = { flags = flags or Raycast.FLAGS_WORLD, handle = nil, last = nil }

    function self:poll(distance, ignore)
        if self.handle then
            local status, hit, endCoords, normal, entity = GetShapeTestResult(self.handle)
            if status == 2 then
                self.last = {
                    hit = hit == 1 or hit == true,
                    coords = endCoords,
                    normal = normal,
                    entity = entity,
                    from = self.from,
                    to = self.to,
                }
                self.handle = nil
            elseif status == 0 then
                self.handle = nil
            end
        end
        if not self.handle then
            local from = GetFinalRenderedCamCoord()
            local dir = rotToDirection(GetFinalRenderedCamRot(2))
            local to = from + dir * distance
            self.from, self.to = from, to
            self.handle = StartShapeTestLosProbe(from.x, from.y, from.z, to.x, to.y, to.z,
                self.flags, ignore or PlayerPedId(), 4)
        end
        return self.last
    end

    function self:reset()
        self.handle, self.last = nil, nil
    end

    return self
end
