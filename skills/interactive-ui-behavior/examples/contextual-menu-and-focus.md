# Contextual menu and focus

## Intent
When a modal menu opens, move focus into it, activate the menu input context and restore focus to the opener when it closes. The example is an interaction contract; create and configure actual InputContext instances and bindings in Studio.

    --!strict
    local GuiService = game:GetService("GuiService")
    local screen = script.Parent :: ScreenGui
    local opener = screen:WaitForChild("OpenButton") :: GuiButton
    local modal = screen:WaitForChild("Modal") :: Frame
    local closeButton = modal:WaitForChild("CloseButton") :: GuiButton

    local isOpen = false
    local previousSelection: GuiObject? = nil
    local connections: {RBXScriptConnection} = {}

    local function openMenu()
        if isOpen then
            return
        end
        isOpen = true
        previousSelection = GuiService.SelectedObject
        modal.Visible = true
        GuiService.SelectedObject = closeButton
        -- Enable the menu InputContext through the project's input-context owner.
    end

    local function closeMenu()
        if not isOpen then
            return
        end
        isOpen = false
        modal.Visible = false
        -- Restore the previous/gameplay InputContext through its owner.
        if previousSelection and previousSelection.Parent then
            GuiService.SelectedObject = previousSelection
        else
            GuiService.SelectedObject = opener
        end
        previousSelection = nil
    end

    table.insert(connections, opener.Activated:Connect(openMenu))
    table.insert(connections, closeButton.Activated:Connect(closeMenu))
    table.insert(connections, screen.Destroying:Connect(function()
        for _, connection in connections do
            connection:Disconnect()
        end
        table.clear(connections)
    end))

For nested modal stacks, focus and context ownership belong to the existing navigation/layer manager. Do not create a second app-wide modal manager inside an individual control script.
