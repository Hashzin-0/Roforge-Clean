// Strictly local presentation actions. No remotes, DataStores, purchases or rewards.
export const gameUiControllerSource = String.raw`local GameUI = {}

local function nodesById(gui)
    local indexed = {}
    local rootId = gui:GetAttribute("RoforgeNodeId")
    if typeof(rootId) == "string" then indexed[rootId] = gui end
    for _, child in ipairs(gui:GetDescendants()) do
        local id = child:GetAttribute("RoforgeNodeId")
        if typeof(id) == "string" then indexed[id] = child end
    end
    return indexed
end

function GameUI.bind(gui, actions)
    local indexed = nodesById(gui)
    local connections = {}
    local grouped = {}

    for _, action in ipairs(actions) do
        local node = indexed[action.nodeId]
        local target = indexed[action.targetId]
        if node and node:IsA("GuiButton") and target then
            local allowed = action.kind == "setText"
                and (target:IsA("TextLabel") or target:IsA("TextButton") or target:IsA("TextBox"))
                or (action.kind ~= "setText" and target:IsA("GuiObject"))
            if allowed then
                grouped[node] = grouped[node] or {}
                table.insert(grouped[node], { action = action, target = target })
            end
        end
    end

    local destroyed = false
    for source, bindings in pairs(grouped) do
        table.insert(connections, source.Activated:Connect(function()
            if destroyed then return end
            for _, binding in ipairs(bindings) do
                local action, target = binding.action, binding.target
                if target.Parent then
                    if action.kind == "show" then
                        target.Visible = true
                    elseif action.kind == "hide" then
                        target.Visible = false
                    elseif action.kind == "toggleVisible" then
                        target.Visible = not target.Visible
                    elseif action.kind == "setText" then
                        target.Text = action.text
                    end
                end
            end
        end))
    end

    local function cleanup()
        if destroyed then return end
        destroyed = true
        for _, connection in ipairs(connections) do connection:Disconnect() end
    end
    table.insert(connections, gui.Destroying:Connect(cleanup))
    return cleanup
end

return GameUI
`;
