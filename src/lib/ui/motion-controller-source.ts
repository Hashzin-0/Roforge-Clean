// Roblox Luau runtime compiled as a ModuleScript in the RBXMX package.
// Input documents only provide validated parameter data, never executable source.
export const motionControllerSource = String.raw`-- Native Roblox runtime. All formulas mirror motion-engine.ts.
-- Static source only: uploaded data never becomes executable code.
local RunService = game:GetService("RunService")
local GuiService = game:GetService("GuiService")
local SoundService = game:GetService("SoundService")
local Debris = game:GetService("Debris")
local Motion = {}

local function indexNodes(gui)
    local index = {}
    local function put(node)
        local id = node:GetAttribute("RoforgeNodeId")
        if typeof(id) == "string" then index[id] = node end
    end
    put(gui)
    for _, child in ipairs(gui:GetDescendants()) do put(child) end
    return index
end

local function easeIn(style, x)
    if style == "Linear" then return x end
    if style == "Sine" then return 1 - math.cos(x * math.pi / 2) end
    if style == "Quad" then return x ^ 2 end
    if style == "Cubic" then return x ^ 3 end
    if style == "Quart" then return x ^ 4 end
    if style == "Quint" then return x ^ 5 end
    if style == "Back" then return 2.70158 * x ^ 3 - 1.70158 * x ^ 2 end
    if style == "Bounce" then
        local function bounce(v)
            if v < 1 / 2.75 then return 7.5625 * v * v end
            if v < 2 / 2.75 then
                v -= 1.5 / 2.75
                return 7.5625 * v * v + 0.75
            end
            if v < 2.5 / 2.75 then
                v -= 2.25 / 2.75
                return 7.5625 * v * v + 0.9375
            end
            v -= 2.625 / 2.75
            return 7.5625 * v * v + 0.984375
        end
        return 1 - bounce(1 - x)
    end
    if x == 0 or x == 1 then return x end
    return -(2 ^ (10 * x - 10)) * math.sin((x * 10 - 10.75) * (2 * math.pi) / 3)
end

local function eased(style, direction, value)
    local x = math.clamp(value, 0, 1)
    if direction == "In" then return easeIn(style, x) end
    if direction == "Out" then return 1 - easeIn(style, 1 - x) end
    if x < 0.5 then return easeIn(style, x * 2) / 2 end
    return 1 - easeIn(style, (1 - x) * 2) / 2
end

local function keyframeValue(action, phase, source)
    local points = action.keyframes or {
        { time = 0, value = source },
        { time = 1, value = action.value }
    }
    if phase <= points[1].time then return points[1].value end
    for i = 2, #points do
        local finish = points[i]
        if phase <= finish.time then
            local start = points[i - 1]
            local span = finish.time - start.time
            local fraction = span > 0 and (phase - start.time) / span or 1
            return start.value + (finish.value - start.value)
                * eased(action.easing or "Quad", action.direction or "Out", fraction)
        end
    end
    return points[#points].value
end

local function getScale(target, created)
    local scale = target:FindFirstChildOfClass("UIScale")
    if not scale then
        scale = Instance.new("UIScale")
        scale.Name = "RoforgeMotionScale"
        scale.Parent = target
        table.insert(created, scale)
    end
    return scale
end

local function getStroke(target, created)
    local stroke = target:FindFirstChildOfClass("UIStroke")
    if not stroke then
        stroke = Instance.new("UIStroke")
        stroke.Name = "RoforgeMotionStroke"
        stroke.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
        stroke.Parent = target
        table.insert(created, stroke)
    end
    return stroke
end

local function getShine(target, action, created)
    local layer = Instance.new("Frame")
    layer.Name = "RoforgeMotionShine"
    layer.BackgroundColor3 = Color3.new(1, 1, 1)
    layer.BackgroundTransparency = 0
    layer.BorderSizePixel = 0
    layer.Size = UDim2.fromScale(1, 1)
    layer.Position = UDim2.fromScale(0, 0)
    layer.Active = false
    layer.Selectable = false
    layer.ZIndex = math.clamp(target.ZIndex + 1, 1, 10)
    local corner = target:FindFirstChildOfClass("UICorner")
    if corner then corner:Clone().Parent = layer end
    local grad = Instance.new("UIGradient")
    grad.Name = "RoforgeShineGradient"
    local settings = action.settings or {}
    local width = math.clamp(settings.width or 0.18, 0.01, 1)
    local opacity = math.clamp(settings.opacity or 0.7, 0, 1)
    grad.Rotation = settings.angle or 35
    grad.Transparency = NumberSequence.new({
        NumberSequenceKeypoint.new(0, 1),
        NumberSequenceKeypoint.new(math.max(0.001, 0.5 - width / 2), 1),
        NumberSequenceKeypoint.new(0.5, 1 - opacity),
        NumberSequenceKeypoint.new(math.min(0.999, 0.5 + width / 2), 1),
        NumberSequenceKeypoint.new(1, 1)
    })
    grad.Offset = Vector2.new(-1.5, 0)
    grad.Parent = layer
    layer.Parent = target
    table.insert(created, layer)
    return grad
end

local function playSound(action)
    if not action.soundId or action.soundId == "" then return end
    local sound = Instance.new("Sound")
    sound.SoundId = "rbxassetid://" .. action.soundId
    sound.Volume = action.volume or 0.5
    sound.Parent = SoundService
    Debris:AddItem(sound, 30)
    sound.Ended:Once(function() sound:Destroy() end)
    sound:Play()
end

local function wave(phase, kind)
    if kind == "saw" then return phase end
    if kind == "bounce" then return math.abs(math.sin(phase * math.pi)) end
    if kind == "heartbeat" then
        return math.exp(-(((phase - 0.18) / 0.09) ^ 2))
            + 0.5 * math.exp(-(((phase - 0.39) / 0.07) ^ 2))
    end
    return math.sin(phase * 2 * math.pi)
end

function Motion.bind(gui, actions)
    local indexed = indexNodes(gui)
    local connections = {}
    local created = {}
    local states = {}
    local baselines = {}
    local opacityCache = {}
    local disposed = false

    local function opacityNodes(root)
        if opacityCache[root] then return opacityCache[root] end
        local list = {}
        local function collect(node)
            if node:IsA("GuiObject") then
                table.insert(list, {
                    node = node, kind = "gui", background = node.BackgroundTransparency,
                    image = (node:IsA("ImageLabel") or node:IsA("ImageButton")) and node.ImageTransparency or nil,
                    text = (node:IsA("TextLabel") or node:IsA("TextButton") or node:IsA("TextBox")) and node.TextTransparency or nil
                })
            elseif node:IsA("UIStroke") then
                table.insert(list, { node = node, kind = "stroke", transparency = node.Transparency })
            end
        end
        collect(root)
        for _, descendant in ipairs(root:GetDescendants()) do collect(descendant) end
        opacityCache[root] = list
        return list
    end

    local function setOpacity(root, alpha)
        for _, saved in ipairs(opacityNodes(root)) do
            local node = saved.node
            if node.Parent == nil then continue end
            if saved.kind == "stroke" then
                node.Transparency = 1 - (1 - saved.transparency) * alpha
            else
                node.BackgroundTransparency = 1 - (1 - saved.background) * alpha
                if saved.image ~= nil then node.ImageTransparency = 1 - (1 - saved.image) * alpha end
                if saved.text ~= nil then node.TextTransparency = 1 - (1 - saved.text) * alpha end
            end
        end
    end

    local function original(target)
        local saved = baselines[target]
        if saved then return saved end
        local scale = target:FindFirstChildOfClass("UIScale")
        local stroke = target:FindFirstChildOfClass("UIStroke")
        saved = {
            Position = target.Position,
            Rotation = target.Rotation,
            Scale = scale and scale.Scale or 1,
            BackgroundTransparency = target.BackgroundTransparency,
            StrokeThickness = stroke and stroke.Thickness or 1,
            StrokeTransparency = stroke and stroke.Transparency or 0,
        }
        -- Do not read non-existent text/image properties on Frame.
        if target:IsA("ImageLabel") or target:IsA("ImageButton") then
            saved.ImageTransparency = target.ImageTransparency
        else
            saved.ImageTransparency = nil
        end
        if target:IsA("TextLabel") or target:IsA("TextButton") or target:IsA("TextBox") then
            saved.TextTransparency = target.TextTransparency
        else
            saved.TextTransparency = nil
        end
        baselines[target] = saved
        return saved
    end

    local function getSource(action, target)
        local baseline = original(target)
        if action.property == "PositionX" or action.property == "PositionY" then return 0 end
        if action.property == "Opacity" then return 1 end
        if action.property == "Scale" then return baseline.Scale end
        if action.property == "StrokeThickness" then return baseline.StrokeThickness end
        if action.property == "StrokeTransparency" then return baseline.StrokeTransparency end
        return baseline[action.property] or 0
    end

    local function activate(state)
        state.elapsed = 0
        state.active = true
        state.finished = false
        state.hasValue = false
        if state.action.trigger ~= "PointerMove" then playSound(state.action) end
    end

    for _, action in ipairs(actions) do
        local target = indexed[action.nodeId]
        if target and target:IsA("GuiObject") then
            local state = {
                target = target, action = action, elapsed = 0, active = false,
                finished = false, hasValue = false, px = 0, py = 0, goalX = 0, goalY = 0,
                hover = false, source = getSource(action, target)
            }
            if action.property == "Scale" then state.modifier = getScale(target, created) end
            if action.property == "StrokeThickness" or action.property == "StrokeTransparency" then
                state.modifier = getStroke(target, created)
            end
            if action.mode == "shine" then state.gradient = getShine(target, action, created) end
            table.insert(states, state)
            if action.trigger == "Auto" or action.trigger == "PointerMove" then activate(state) end
            if action.trigger == "Activated" then
                if target:IsA("GuiButton") then
                    table.insert(connections, target.Activated:Connect(function() activate(state) end))
                else
                    table.insert(connections, target.InputBegan:Connect(function(input)
                        if input.UserInputType == Enum.UserInputType.MouseButton1 or
                            input.UserInputType == Enum.UserInputType.Touch then
                            activate(state)
                        end
                    end))
                end
            elseif action.trigger == "MouseEnter" then
                table.insert(connections, target.MouseEnter:Connect(function() activate(state) end))
                table.insert(connections, target.MouseLeave:Connect(function()
                    state.active = false
                    state.finished = false
                    state.hasValue = false
                end))
            elseif action.trigger == "MouseLeave" then
                table.insert(connections, target.MouseLeave:Connect(function() activate(state) end))
            elseif action.trigger == "PointerMove" then
                table.insert(connections, target.MouseEnter:Connect(function() state.hover = true end))
                table.insert(connections, target.MouseLeave:Connect(function()
                    state.hover = false
                    state.goalX, state.goalY = 0, 0
                end))
                table.insert(connections, target.InputChanged:Connect(function(input)
                    if input.UserInputType == Enum.UserInputType.MouseMovement or
                        input.UserInputType == Enum.UserInputType.Touch then
                        state.hover = true
                        local center = target.AbsolutePosition + target.AbsoluteSize / 2
                        state.goalX = input.Position.X - center.X
                        state.goalY = input.Position.Y - center.Y
                    end
                end))
                table.insert(connections, target.MouseMoved:Connect(function(x, y)
                    state.hover = true
                    local center = target.AbsolutePosition + target.AbsoluteSize / 2
                    state.goalX = x - center.X
                    state.goalY = y - center.Y
                end))
            end
        end
    end

    local function restore()
        for target, baseline in pairs(baselines) do
            if opacityCache[target] then setOpacity(target, 1) end
            if target.Parent then
                target.Position = baseline.Position
                target.Rotation = baseline.Rotation
                target.BackgroundTransparency = baseline.BackgroundTransparency
                if baseline.ImageTransparency ~= nil then target.ImageTransparency = baseline.ImageTransparency end
                if baseline.TextTransparency ~= nil then target.TextTransparency = baseline.TextTransparency end
                local scale = target:FindFirstChildOfClass("UIScale")
                if scale then scale.Scale = baseline.Scale end
                local stroke = target:FindFirstChildOfClass("UIStroke")
                if stroke then
                    stroke.Thickness = baseline.StrokeThickness
                    stroke.Transparency = baseline.StrokeTransparency
                end
            end
        end
    end

    local function tick(dt)
        if disposed then return end
        if GuiService.ReducedMotionEnabled then
            restore()
            for _, state in ipairs(states) do
                if state.gradient then state.gradient.Offset = Vector2.new(-1.5, 0) end
            end
            return
        end
        local byTarget = {}
        for _, state in ipairs(states) do
            local target, action = state.target, state.action
            if target.Parent == nil then continue end
            byTarget[target] = byTarget[target] or {}
            if not state.active and not state.finished then continue end
            local mode = action.mode or "keyframes"
            local duration = math.max(action.duration, 0.001)
            if state.active then state.elapsed += math.min(dt, 0.1) end
            local elapsed = math.max(0, state.elapsed - (action.delay or 0))
            if elapsed < 0 or state.elapsed < (action.delay or 0) then continue end
            local phase = if action.repeat then (elapsed / duration) % 1 else math.clamp(elapsed / duration, 0, 1)
            local value
            if mode == "pointer" then
                local settings = action.settings or {}
                local radius = math.max(1, settings.radius or 140)
                local speed = settings.speed or 0.45
                local blend = 1 - math.exp(-math.max(dt, 0) * (2 + speed * 18))
                state.px += (state.goalX - state.px) * blend
                state.py += (state.goalY - state.py) * blend
                local dx = math.clamp(state.px, -radius, radius)
                local dy = math.clamp(state.py, -radius, radius)
                local falloff = math.max(0, 1 - math.max(0,
                    math.sqrt(state.px ^ 2 + state.py ^ 2) - radius) / radius)
                local strength = settings.strength or 0.65
                if action.property == "Rotation" then
                    value = { Rotation = state.source + dx / radius * (settings.angle or 18) * strength * falloff }
                elseif action.property == "Scale" then
                    value = { Scale = state.source + (1 -
                        math.min(1, math.sqrt(dx ^ 2 + dy ^ 2) / radius)) * strength * falloff }
                else
                    value = { PositionX = dx * strength * falloff, PositionY = dy * strength * falloff }
                end
            elseif mode == "shine" then
                if state.gradient then state.gradient.Offset = Vector2.new(-1.5 + 3 * phase, 0) end
            elseif mode == "orbit" then
                value = {
                    PositionX = math.cos(phase * 2 * math.pi) * action.value,
                    PositionY = math.sin(phase * 2 * math.pi) * action.value
                }
            elseif mode == "loop" then
                local output = state.source + action.value * wave(phase, action.settings and action.settings.wave or "sine")
                value = { [action.property] = output }
            else
                value = { [action.property] = keyframeValue(action, phase, state.source) }
            end
            if value then
                byTarget[target] = byTarget[target] or {}
                for property, channelValue in pairs(value) do
                    byTarget[target][property] = channelValue
                end
                state.hasValue = true
            end
            if not action.repeat and mode ~= "pointer" and phase >= 1 and state.active then
                state.active = false
                state.finished = true
            end
        end
        for target, channels in pairs(byTarget) do
            local baseline = original(target)
            if channels.PositionX ~= nil or channels.PositionY ~= nil then
                local x, y = baseline.Position.X, baseline.Position.Y
                target.Position = UDim2.new(x.Scale, x.Offset + (channels.PositionX or 0),
                    y.Scale, y.Offset + (channels.PositionY or 0))
            else
                target.Position = baseline.Position
            end
            target.Rotation = channels.Rotation or baseline.Rotation
            local scale = target:FindFirstChildOfClass("UIScale")
            if scale then scale.Scale = channels.Scale or baseline.Scale end
            target.BackgroundTransparency = channels.BackgroundTransparency ~= nil
                and channels.BackgroundTransparency or baseline.BackgroundTransparency
            if baseline.ImageTransparency ~= nil then
                target.ImageTransparency = channels.ImageTransparency ~= nil
                    and channels.ImageTransparency or baseline.ImageTransparency
            end
            if baseline.TextTransparency ~= nil then
                target.TextTransparency = channels.TextTransparency ~= nil
                    and channels.TextTransparency or baseline.TextTransparency
            end
            if channels.StrokeThickness ~= nil or channels.StrokeTransparency ~= nil then
                local stroke = target:FindFirstChildOfClass("UIStroke")
                if stroke then
                    stroke.Thickness = channels.StrokeThickness or baseline.StrokeThickness
                    stroke.Transparency = channels.StrokeTransparency ~= nil
                        and channels.StrokeTransparency or baseline.StrokeTransparency
                end
            end
            if channels.Opacity ~= nil or opacityCache[target] then
                setOpacity(target, math.clamp(channels.Opacity or 1, 0, 1))
            end
        end
    end

    for _, state in ipairs(states) do
        if state.action.property == "Opacity" then opacityNodes(state.target) end
    end
    local frame = RunService.RenderStepped:Connect(tick)
    table.insert(connections, frame)
    local function cleanup()
        if disposed then return end
        disposed = true
        for _, connection in ipairs(connections) do connection:Disconnect() end
        restore()
        for _, object in ipairs(created) do object:Destroy() end
    end
    table.insert(connections, gui.Destroying:Connect(cleanup))
    return cleanup
end

return Motion
`;
