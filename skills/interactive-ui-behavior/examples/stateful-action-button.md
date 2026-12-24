# Stateful action button

## Hierarchy
    StarterGui
    └── ActionScreen (ScreenGui)
        └── ConfirmButton (TextButton)
            └── LocalScript

This pattern uses a single-flight request contract. The request adapter must be the project's real client-to-server integration; server authority remains outside the control.

    --!strict
    local button = script.Parent :: TextButton
    local requestAction = require(script.Parent.Parent:WaitForChild("ActionAdapter"))

    type Status = "idle" | "pending" | "success" | "error"
    local status: Status = "idle"
    local alive = true
    local requestVersion = 0

    local function render()
        button.Interactable = alive and status ~= "pending"
        button.Text = if status == "pending" then "Processing..."
            elseif status == "success" then "Confirmed"
            elseif status == "error" then "Try again"
            else "Confirm"
    end

    local function activate()
        if not alive or status == "pending" then
            return
        end

        requestVersion += 1
        local thisRequest = requestVersion
        status = "pending"
        render()

        task.spawn(function()
            local ok, result = pcall(requestAction.execute)
            if not alive or thisRequest ~= requestVersion then
                return
            end

            status = if ok and result.confirmed then "success" else "error"
            render()
        end)
    end

    local connection = button.Activated:Connect(activate)
    render()

    button.Destroying:Connect(function()
        alive = false
        requestVersion += 1
        connection:Disconnect()
    end)

ActionAdapter is a project-owned adapter contract, not a provided dependency. Its execute method must return an authoritative server result. Do not replace it with a local delay or report success before the server confirms it.
