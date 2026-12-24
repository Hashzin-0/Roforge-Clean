# Draggable slider

## Hierarchy
    StarterGui
    └── Settings (ScreenGui)
        └── VolumeSlider (Frame)
            ├── TrackFill (Frame)
            └── Handle (ImageButton)
                └── UIDragDetector

## Studio properties
- Handle.UIDragDetector.DragStyle = TranslateLine.
- Handle.UIDragDetector.ResponseStyle = Scale.
- Handle.UIDragDetector.BoundingUI = VolumeSlider.
- Configure the detector axis to match the slider orientation.

## Controller pattern
    --!strict
    local slider = script.Parent.Parent :: Frame
    local handle = slider:WaitForChild("Handle") :: ImageButton
    local fill = slider:WaitForChild("TrackFill") :: Frame
    local detector = handle:WaitForChild("UIDragDetector") :: UIDragDetector

    local value = 0.5
    local connections: {RBXScriptConnection} = {}

    local function setValue(nextValue: number, commit: boolean)
        value = math.clamp(nextValue, 0, 1)
        handle.Position = UDim2.fromScale(value, 0.5)
        fill.Size = UDim2.fromScale(value, 1)
        if commit then
            -- Commit through the owning settings adapter.
        end
    end

    table.insert(connections, detector.DragStart:Connect(function()
        -- Set semantic dragging state.
    end))

    table.insert(connections, detector.DragContinue:Connect(function()
        setValue(handle.Position.X.Scale, false)
    end))

    table.insert(connections, detector.DragEnd:Connect(function()
        setValue(handle.Position.X.Scale, true)
    end))

    table.insert(connections, slider.Destroying:Connect(function()
        for _, connection in connections do
            connection:Disconnect()
        end
        table.clear(connections)
    end))

    setValue(value, false)

This assumes a horizontal scale-based slider and normalized 0..1 range. Add keyboard/gamepad adjustment and discrete steps when required. Validate exact property availability in the target Studio version. The detector handles drag input; the feature controller owns persistence and side effects.
