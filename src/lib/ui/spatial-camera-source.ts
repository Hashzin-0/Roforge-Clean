import type { UiGameplayCamera, UiSpatial3D, UiSpatialPart } from "./schema";
import { spatialWorldPosition } from "./editor3d";

/** Runtime-only camera in Roblox. Never starts automatically: the game calls Open/Close explicitly. */
export function cameraControllerSource(): string {
  return String.raw`local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Players = game:GetService("Players")
local CameraRig = {}
local active = nil

local function vector(v)
    return Vector3.new(v.x, v.y, v.z)
end

local function worldFrame(config, center)
    local offset = vector(config.offset)
    local target = center + offset
    return CFrame.lookAt(target, center) * CFrame.Angles(
        math.rad(config.rotation.x), math.rad(config.rotation.y), math.rad(config.rotation.z))
end

local function smooth(current, target, deltaTime, timeConstant)
    local alpha = 1 - math.exp(-math.max(0, deltaTime) / math.max(0.01, timeConstant))
    return current:Lerp(target, alpha)
end

function CameraRig.Close()
    if not active then return end
    local session = active
    active = nil
    for _, connection in ipairs(session.connections) do connection:Disconnect() end
    if session.camera and session.camera.Parent then
        session.camera.CameraType = session.previousType
        session.camera.CameraSubject = session.previousSubject
        session.camera.FieldOfView = session.previousFov
        if session.previousType == Enum.CameraType.Scriptable then
            session.camera.CFrame = session.previousCFrame
        end
    end
end

function CameraRig.Open(config, center)
    CameraRig.Close()
    if not config.enabled then return function() end end
    local camera = workspace.CurrentCamera
    if not camera then return function() end end
    local target = center or Vector3.zero
    local session = {
        camera = camera, previousType = camera.CameraType,
        previousSubject = camera.CameraSubject, previousCFrame = camera.CFrame,
        previousFov = camera.FieldOfView, connections = {}
    }
    active = session
    camera.CameraType = Enum.CameraType.Scriptable
    local elapsed = 0
    local impulse = 0
    local previous = camera.CFrame
    local effects = config
    table.insert(session.connections, UserInputService.InputBegan:Connect(function(input, processed)
        if not processed and input.UserInputType == Enum.UserInputType.MouseButton1 and effects.clickImpulse.enabled then
            impulse = math.min(1, impulse + effects.clickImpulse.intensity)
        end
    end))
    table.insert(session.connections, RunService.RenderStepped:Connect(function(dt)
        if active ~= session or not camera.Parent then CameraRig.Close(); return end
        elapsed += math.max(0, dt)
        local viewport = camera.ViewportSize
        local cursor = UserInputService:GetMouseLocation()
        local x = math.clamp((cursor.X / math.max(1, viewport.X) - 0.5) * 2, -1, 1)
        local y = math.clamp((cursor.Y / math.max(1, viewport.Y) - 0.5) * 2, -1, 1)
        local sway = effects.idleSway
        local offset = Vector3.zero
        local angles = Vector3.zero
        if effects.parallax.enabled then
            offset += Vector3.new(x, -y, 0) * effects.parallax.intensity
        end
        if effects.tilt.enabled then
            angles += Vector3.new(-y, -x, x * 0.2) * math.rad(effects.tilt.intensity * 5)
        end
        if sway.enabled then
            offset += Vector3.new(math.sin(elapsed * sway.speed), math.cos(elapsed * sway.speed * 0.75), 0) * sway.intensity
        end
        local base = worldFrame(config, target)
        local intended = base * CFrame.new(offset) * CFrame.Angles(angles.X, angles.Y, angles.Z)
        if effects.clickImpulse.enabled then
            intended *= CFrame.new(0, 0, impulse * 0.1)
            impulse *= math.exp(-dt * math.max(0.01, effects.clickImpulse.speed) * 6)
        end
        local smoothing = math.max(effects.parallax.smoothing, effects.tilt.smoothing, 0.01)
        local transition = config.transition
        if transition > 0 and elapsed < transition then
            intended = session.previousCFrame:Lerp(intended, math.clamp(elapsed / transition, 0, 1))
        end
        previous = smooth(previous, intended, dt, smoothing)
        camera.CFrame = previous
        local targetFov = config.fieldOfView
        if effects.dynamicFov.enabled then
            targetFov += (math.abs(x) + math.abs(y)) * effects.dynamicFov.intensity
        end
        camera.FieldOfView += (targetFov - camera.FieldOfView) * (1 - math.exp(-dt / math.max(0.01, effects.dynamicFov.smoothing)))
    end))
    return CameraRig.Close
end
return CameraRig
`;
}

const luaString = (value: string): string => JSON.stringify(value);

function xyz(value: { x: number; y: number; z: number }): string {
  return "Vector3.new(" + [value.x, value.y, value.z].join(", ") + ")";
}
function frame(rotation: { x: number; y: number; z: number }, position: { x: number; y: number; z: number }): string {
  return "CFrame.new(" + [position.x, position.y, position.z].join(", ") + ") * CFrame.Angles(" +
    [rotation.x, rotation.y, rotation.z].map(v => "math.rad(" + v + ")").join(", ") + ")";
}

export function spatialCompositeServerSource(primary: UiSpatial3D, parts: UiSpatialPart[]): string {
  return [
    "local Workspace = game:GetService(\"Workspace\")",
    'local folder = Workspace:FindFirstChild("RoforgeWorld")',
    'if not folder then folder = Instance.new("Folder"); folder.Name = "RoforgeWorld"; folder.Parent = Workspace end',
    'if folder:FindFirstChild(' + luaString(primary.partName) + ') then return end',
    'local main = Instance.new("Part")',
    'main.Name = ' + luaString(primary.partName),
    "main.Size = " + xyz(primary.size),
    "main.CFrame = " + frame(primary.rotation, primary.position),
    'main.Anchored = ' + String(primary.anchored),
    'main.CanCollide = ' + String(primary.canCollide),
    'main.Transparency = ' + primary.transparency,
    'main.Color = Color3.fromRGB(41, 59, 51)',
    'main.Parent = folder',
    ...parts.flatMap(p => [
      'do',
      ' local part = Instance.new("Part")',
      ' part.Name = ' + luaString(p.name),
      ' part.Size = ' + xyz(p.size),
      ' part.CFrame = main.CFrame * ' + frame(p.rotation, p.position),
      ' part.Anchored = false',
      ' part.CanCollide = ' + String(p.canCollide),
      ' part.Transparency = ' + p.transparency,
      ' part.Color = Color3.fromRGB(' + [1,3,5].map(i=>parseInt(p.color.slice(i,i+2),16)).join(", ") + ')',
      ' part.Parent = main',
      ' local weld = Instance.new("WeldConstraint")',
      ' weld.Name = "RoforgeAttachment"',
      ' weld.Part0 = main',
      ' weld.Part1 = part',
      ' weld.Parent = part',
      'end'
    ])
  ].join("\n") + "\n";
}

/** Adds constraints for static native Parts without regenerating their geometry. */
export function spatialStaticRigSource(primaryName: string, parts: UiSpatialPart[]): string {
  return [
    'local Workspace = game:GetService("Workspace")',
    'local main = Workspace:WaitForChild(' + luaString(primaryName) + ')',
    ...parts.flatMap(p => [
      'do',
      ' local part = main:WaitForChild(' + luaString(p.name) + ')',
      ' part.Anchored = false',
      ' if not part:FindFirstChild("RoforgeAttachment") then',
      '  local weld = Instance.new("WeldConstraint")',
      '  weld.Name = "RoforgeAttachment"',
      '  weld.Part0 = main',
      '  weld.Part1 = part',
      '  weld.Parent = part',
      ' end',
      'end'
    ])
  ].join("\n") + "\n";
}

export function spatialCameraConfigSource(camera: UiGameplayCamera): string {
  const luaValue = (value: unknown): string => {
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    if (typeof value === "string") return luaString(value);
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return "{ " + Object.entries(value).map(([key, nested]) => key + " = " + luaValue(nested)).join(", ") + " }";
    }
    throw new Error("Tipo inválido na configuração de câmera.");
  };
  return "return " + luaValue(camera) + "\n";
}

/** CFrame of a child is relative to the main part, not stored as an unrelated world transform. */
export function compositePartWorldPosition(primary: UiSpatial3D, part: UiSpatialPart) {
  return spatialWorldPosition(primary, part);
}
