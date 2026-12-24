# Example: button microinteractions

## Intent

Provide immediate press feedback without changing the layout size or relying on hover.

## Suggested hierarchy

~~~text
TextButton
└── UIScale
~~~

## Luau pattern

~~~lua
local TweenService = game:GetService("TweenService")

local button = script.Parent
local scale = button:WaitForChild("UIScale")

local pressIn = TweenInfo.new(0.08, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local release = TweenInfo.new(0.14, Enum.EasingStyle.Back, Enum.EasingDirection.Out)

local activeTween

local function playScale(target, info)
    if activeTween then
        activeTween:Cancel()
    end

    activeTween = TweenService:Create(scale, info, { Scale = target })
    activeTween:Play()
end

button.Activated:Connect(function()
    -- The actual action is handled by the owning UI/controller.
    playScale(1.04, pressIn)
    task.delay(0.08, function()
        if button.Parent then
            playScale(1, release)
        end
    end)
end)
~~~

For production, make the press/release sequence cancellation-aware and connect cleanup to the component lifecycle. Add mouse hover and gamepad focus only as additional states; touch must still receive useful Activated feedback. Respect GuiService.ReducedMotionEnabled and avoid repeated delayed callbacks if the component can be destroyed or rapidly retriggered.
