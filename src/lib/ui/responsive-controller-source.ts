// Client-only screen adaptation. The source is bundled as a ModuleScript,
// with only validated, serializable rules in its companion configuration.
export const responsiveControllerSource = String.raw`local Workspace = game:GetService("Workspace")
local Responsive = {}

local function findNodes(gui)
    local nodes = {}
    nodes[gui:GetAttribute("RoforgeNodeId")] = gui
    for _, descendant in ipairs(gui:GetDescendants()) do
        local id = descendant:GetAttribute("RoforgeNodeId")
        if typeof(id) == "string" then nodes[id] = descendant end
    end
    return nodes
end

function Responsive.bind(gui, rules)
    local nodes = findNodes(gui)
    local originals = {}
    local assigned = {}
    local disconnected = false
    local cameraConnection = nil
    local sizeConnection = nil

    for _, rule in ipairs(rules) do
        local node = nodes[rule.nodeId]
        if node and node:IsA("GuiObject") then
            originals[node] = originals[node] or {}
            for property in pairs(rule.properties) do
                if originals[node][property] == nil then originals[node][property] = node[property] end
            end
        end
    end

    local function update()
        if disconnected then return end
        local camera = Workspace.CurrentCamera
        if not camera then return end
        local viewport = camera.ViewportSize
        local width, height = viewport.X, viewport.Y
        local matches = {}
        for _, rule in ipairs(rules) do
            if width >= rule.minWidth and width <= rule.maxWidth and
               (rule.orientation == "any" or
                (rule.orientation == "portrait" and height > width) or
                (rule.orientation == "landscape" and width >= height)) then
                local node = nodes[rule.nodeId]
                if node then
                    matches[node] = matches[node] or {}
                    for property, value in pairs(rule.properties) do
                        matches[node][property] = value
                    end
                end
            end
        end
        for node, saved in pairs(originals) do
            if node.Parent then
                for property, value in pairs(saved) do
                    local nextValue = matches[node] and matches[node][property] or nil
                    if nextValue == nil then nextValue = value end
                    if not assigned[node] or assigned[node][property] ~= nextValue then
                        node[property] = nextValue
                    end
                end
                assigned[node] = matches[node] or {}
            end
        end
    end

    local function watchCamera()
        if sizeConnection then sizeConnection:Disconnect() sizeConnection = nil end
        local camera = Workspace.CurrentCamera
        if camera then
            sizeConnection = camera:GetPropertyChangedSignal("ViewportSize"):Connect(update)
        end
        update()
    end

    cameraConnection = Workspace:GetPropertyChangedSignal("CurrentCamera"):Connect(watchCamera)
    watchCamera()

    local function cleanup()
        if disconnected then return end
        disconnected = true
        if sizeConnection then sizeConnection:Disconnect() end
        if cameraConnection then cameraConnection:Disconnect() end
    end
    local destroyed = gui.Destroying:Connect(cleanup)
    return function()
        cleanup()
        destroyed:Disconnect()
    end
end

return Responsive
`;
