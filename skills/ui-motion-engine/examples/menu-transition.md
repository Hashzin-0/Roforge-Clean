# Example: interruptible menu transition

## Intent

Open and close a panel with a coherent slide/fade. A newer request must supersede an older request safely.

## Suggested hierarchy

~~~text
ScreenGui
└── CanvasGroup (optional; use only for a bounded subtree)
    └── MenuFrame
~~~

## Design contract

- Closed: panel is outside its resting position, hidden and not interactive.
- Opening: make visible, enable the intended input state, animate toward the resting position.
- Open: stable and interactive.
- Closing: disable interaction immediately, animate out, then hide.
- Reduced motion: move directly to the final state or use a restrained opacity-only transition.

## Luau sketch

~~~lua
local GuiService = game:GetService("GuiService")
local TweenService = game:GetService("TweenService")

local panel = script.Parent
local openPosition = UDim2.fromScale(0.5, 0.5)
local closedPosition = UDim2.fromScale(1.25, 0.5)

local currentTween
local generation = 0

local function transition(open)
    generation += 1
    local myGeneration = generation

    if currentTween then
        currentTween:Cancel()
        currentTween = nil
    end

    if open then
        panel.Visible = true
        panel.Active = true
    else
        panel.Active = false
    end

    local target = if open then openPosition else closedPosition
    if GuiService.ReducedMotionEnabled then
        panel.Position = target
        panel.Visible = open
        return
    end

    local info = TweenInfo.new(0.24, Enum.EasingStyle.Cubic, Enum.EasingDirection.Out)
    currentTween = TweenService:Create(panel, info, { Position = target })
    currentTween.Completed:Connect(function(playbackState)
        if myGeneration ~= generation then
            return
        end
        if playbackState ~= Enum.PlaybackState.Completed then
            return
        end
        if not open then
            panel.Visible = false
        end
        currentTween = nil
    end)
    currentTween:Play()
end

-- Call transition(true) or transition(false) from the owning controller.
~~~

This sketch demonstrates state ownership; production code should retain/disconnect the Completed connection, subscribe to ReducedMotionEnabled changes, set initial properties explicitly and handle destruction. Use a stable AnchorPoint and adapt the target to the actual layout.
