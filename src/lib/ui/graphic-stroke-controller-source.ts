/**
 * Generated, trusted Luau runtime. The document never carries executable scripts.
 * Pattern strokes are independent GuiObject overlays: text, input and buttons stay native.
 * Each edge is redrawn when AbsoluteSize changes so spacing is not stretched by responsive layout.
 */
export const graphicStrokeControllerSource = String.raw`
local GraphicStrokeController = {}

local function clear(layer)
    for _, child in ipairs(layer:GetChildren()) do child:Destroy() end
end

local function rgb(hex)
    return Color3.fromRGB(tonumber(hex:sub(2, 3), 16) or 255, tonumber(hex:sub(4, 5), 16) or 255, tonumber(hex:sub(6, 7), 16) or 255)
end

local function bindNode(target, stroke)
    if not target:IsA("GuiObject") then return function() end end
    local layer = Instance.new("Frame")
    layer.Name = "__RoforgeGraphicStroke"
    layer.BackgroundTransparency = 1
    layer.BorderSizePixel = 0
    layer.Size = UDim2.fromScale(1, 1)
    layer.Position = UDim2.fromScale(0, 0)
    layer.ZIndex = target.ZIndex + 1
    layer.Active = false
    layer.Selectable = false
    layer.Parent = target
    local thickness = math.max(0.5, stroke.width)
    local length = math.max(1, stroke.style == "dotted" and thickness or stroke.dash)
    local gap = math.max(1, stroke.gap)
    local color = rgb(stroke.color)

    local function segment(x, y, width, height, dot)
        local frame = Instance.new("Frame")
        frame.Name = "StrokeSegment"
        frame.BorderSizePixel = 0
        frame.BackgroundColor3 = color
        frame.Size = UDim2.fromOffset(width, height)
        frame.Position = UDim2.fromOffset(x, y)
        frame.ZIndex = layer.ZIndex
        frame.Active = false
        frame.Parent = layer
        if dot then
            local corner = Instance.new("UICorner")
            corner.CornerRadius = UDim.new(1, 0)
            corner.Parent = frame
        end
    end
    local function edge(total, horizontal, far)
        if total <= 0 then return end
        local count = math.min(512, math.max(1, math.ceil(total / (length + gap))))
        for index = 0, count - 1 do
            local start = index * (length + gap)
            local run = math.min(length, total - start)
            if horizontal then
                segment(start, far and target.AbsoluteSize.Y - thickness or 0, run, thickness, stroke.style == "dotted")
            else
                segment(far and target.AbsoluteSize.X - thickness or 0, start + thickness, thickness, run, stroke.style == "dotted")
            end
        end
    end
    local function redraw()
        if not layer.Parent then return end
        clear(layer)
        local size = target.AbsoluteSize
        if size.X < 1 or size.Y < 1 then return end
        thickness = stroke.sizing == "scaled" and stroke.referenceSize
            and math.max(0.5, stroke.width * math.min(size.X, size.Y) / stroke.referenceSize) or math.max(0.5, stroke.width)
        length = math.max(1, stroke.style == "dotted" and thickness or stroke.dash)
        edge(size.X, true, false)
        edge(size.X, true, true)
        -- Do not double-draw the corners of adjacent horizontal edges.
        edge(math.max(0, size.Y - thickness * 2), false, false)
        edge(math.max(0, size.Y - thickness * 2), false, true)
    end
    local connection = target:GetPropertyChangedSignal("AbsoluteSize"):Connect(redraw)
    redraw()
    return function() connection:Disconnect(); layer:Destroy() end
end

function GraphicStrokeController.bind(root, configuration)
    if not configuration or #configuration == 0 then return function() end end
    local cleaners = {}
    local indexed = {}
    local function visit(node)
        if node:IsA("GuiObject") then
            local id = node:GetAttribute("RoforgeNodeId")
            if id then indexed[id] = node end
        end
        for _, child in ipairs(node:GetChildren()) do visit(child) end
    end
    visit(root)
    for _, item in ipairs(configuration) do
        if item.stroke.style ~= "solid" then
            local target = indexed[item.nodeId]
            if target then table.insert(cleaners, bindNode(target, item.stroke)) end
        end
    end
    local active = true
    local destroyingConnection
    local function cleanup()
        if not active then return end
        active = false
        if destroyingConnection then destroyingConnection:Disconnect() end
        for _, dispose in ipairs(cleaners) do dispose() end
    end
    destroyingConnection = root.Destroying:Connect(cleanup)
    return cleanup
end

return GraphicStrokeController
`;
