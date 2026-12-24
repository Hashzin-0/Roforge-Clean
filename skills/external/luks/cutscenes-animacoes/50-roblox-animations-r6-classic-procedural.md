---
name: "Roblox Animações R6 Clássicas & Procedurais (Motor6D C0/Transform)"
description: "Animações R6 precisas e procedurais em Luau: estrutura exata das 6 partes, joints oficiais (RootJoint, Neck, Shoulders, Hips), animação procedural 60 FPS e KeyframeSequence."
category: "Cutscenes & Animações"
locked: true
---

# Animações R6 Clássicas & Procedurais (`Motor6D` & `KeyframeSequence`)

## 1. Mapa Exato dos `Motor6D` Oficiais no Rig R6
| Joint (`Motor6D`) | Pai (`Parent`) | `Part0` → `Part1` | `C0` Padrão |
| :--- | :--- | :--- | :--- |
| `RootJoint` | `HumanoidRootPart` | `HumanoidRootPart` → `Torso` | `CFrame.new(0, 0, 0) * CFrame.Angles(-math.pi/2, 0, math.pi)` |
| `Neck` | `Torso` | `Torso` → `Head` | `CFrame.new(0, 1, 0) * CFrame.Angles(-math.pi/2, 0, math.pi)` |
| `Right Shoulder` | `Torso` | `Torso` → `Right Arm` | `CFrame.new(1, 0.5, 0) * CFrame.Angles(0, math.pi/2, 0)` |
| `Left Shoulder` | `Torso` | `Torso` → `Left Arm` | `CFrame.new(-1, 0.5, 0) * CFrame.Angles(0, -math.pi/2, 0)` |
| `Right Hip` | `Torso` | `Torso` → `Right Leg` | `CFrame.new(1, -1, 0) * CFrame.Angles(0, math.pi/2, 0)` |
| `Left Hip` | `Torso` | `Torso` → `Left Leg` | `CFrame.new(-1, -1, 0) * CFrame.Angles(0, -math.pi/2, 0)` |

## 2. Animação Procedural R6 Ultra-Fluida (Funciona SEM Precisar Subir AssetId!)
- Use `RunService.Stepped` / `PreSimulation` alterando `motor.Transform` (ou interpolando `motor.C0` a partir do `origC0` salvo!) para criar animações R6 de espada, corrida inclinada (lean), respiração, cabeça olhando para a câmera e dash com 60 FPS instantâneos:
```lua
--!strict
local RunService = game:GetService("RunService")

local function attachR6HeadLookAndTilt(character: Model): RBXScriptConnection?
    local torso = character:FindFirstChild("Torso") :: BasePart?
    local hrp = character:FindFirstChild("HumanoidRootPart") :: BasePart?
    local humanoid = character:FindFirstChildOfClass("Humanoid")
    if not torso or not hrp or not humanoid then return nil end

    local rootJoint = hrp:FindFirstChild("RootJoint") :: Motor6D?
    local neck = torso:FindFirstChild("Neck") :: Motor6D?
    if not rootJoint or not neck then return nil end

    local baseRootC0 = rootJoint.C0
    local baseNeckC0 = neck.C0
    local currentTilt = CFrame.identity

    return RunService.RenderStepped:Connect(function(dt: number)
        local moveDir = hrp.CFrame:VectorToObjectSpace(humanoid.MoveDirection)
        local targetTilt = CFrame.Angles(math.rad(-moveDir.Z * 8), math.rad(moveDir.X * 10), 0)
        currentTilt = currentTilt:Lerp(targetTilt, math.clamp(dt * 10, 0, 1))
        rootJoint.C0 = baseRootC0 * currentTilt
        neck.C0 = baseNeckC0 * CFrame.Angles(0, 0, math.rad(-moveDir.X * 14))
    end)
end
```
- **Gerando `KeyframeSequence` Editável no Studio via `execute_luau`**: crie um `KeyframeSequence` dentro de `ServerStorage/Animations`, adicione `Keyframe` (`Time = 0`, `0.2`, `0.45`) com `Pose` aninhados (`HumanoidRootPart` → `Torso` → `Right Arm` com `CFrame` + `EasingStyle`), pronto para publicar com 1 clique no Animation Editor ou rodar via `KeyframeSequenceProvider:RegisterKeyframeSequence()` em testes!
