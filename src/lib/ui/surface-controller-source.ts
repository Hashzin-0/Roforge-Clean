// Local runtime mirror: incremental properties; structural changes rebuild and rebind.
// The original PlayerGui ScreenGui is the source of truth; no user Lua is executed.
export const surfaceControllerSource = String.raw`local Surface = {}

-- A single direction of ownership: PlayerGui ScreenGui -> interactive SurfaceGui.
function Surface.bind(source, target, onRebuild)
    local watchers = {}
    local indexed = {}
    local destroyed = false
    local pending = false

    local function clearWatchers()
        for _, connection in ipairs(watchers) do connection:Disconnect() end
        table.clear(watchers)
    end

    local function reindex()
        table.clear(indexed)
        local rootId = target:GetAttribute("RoforgeNodeId")
        if typeof(rootId) == "string" then indexed[rootId] = target end
        for _, node in ipairs(target:GetDescendants()) do
            local id = node:GetAttribute("RoforgeNodeId")
            if typeof(id) == "string" then indexed[id] = node end
        end
    end

    local function rebuild()
        if destroyed or not target.Parent or not source.Parent then return end
        target:ClearAllChildren()
        for _, node in ipairs(source:GetChildren()) do
            if node:IsA("GuiObject") then node:Clone().Parent = target end
        end
        reindex()
        if onRebuild then onRebuild() end
    end

    local function queue()
        if destroyed or pending then return end
        pending = true
        task.defer(function()
            pending = false
            rebuild()
        end)
    end

    local attach
    attach = function()
        clearWatchers()
        for _, node in ipairs(source:GetDescendants()) do
            table.insert(watchers, node.Changed:Connect(function(property)
                if property == "Parent" then return end
                local id = node:GetAttribute("RoforgeNodeId")
                local mirror = typeof(id) == "string" and indexed[id] or nil
                if mirror and mirror.ClassName == node.ClassName then
                    pcall(function() mirror[property] = node[property] end)
                else
                    queue()
                end
            end))
            table.insert(watchers, node.AttributeChanged:Connect(function(attribute)
                if attribute == "RoforgeNodeId" then queue() end
            end))
        end
        table.insert(watchers, source.DescendantAdded:Connect(function()
            attach()
            queue()
        end))
        table.insert(watchers, source.DescendantRemoving:Connect(function()
            task.defer(function()
                if not destroyed then attach(); queue() end
            end)
        end))
    end

    attach()
    rebuild()
    local function cleanup()
        if destroyed then return end
        destroyed = true
        clearWatchers()
        table.clear(indexed)
    end
    local sourceGone = source.Destroying:Connect(cleanup)
    local targetGone = target.Destroying:Connect(cleanup)
    return function()
        cleanup()
        sourceGone:Disconnect()
        targetGone:Disconnect()
    end
end
return Surface
`;
