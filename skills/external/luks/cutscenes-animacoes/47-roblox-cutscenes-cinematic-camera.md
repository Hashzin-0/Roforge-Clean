---
name: "Roblox Cutscenes: Câmera Cinematográfica, Letterbox & Splines"
description: "Criação profissional de cutscenes cinematográficas no Roblox: CameraType.Scriptable, curvas suaves Catmull-Rom/Bezier, letterbox preto, fade, DepthOfField, diálogos e botão Pular."
category: "Cutscenes & Animações"
locked: true
---

# Cutscenes Cinematográficas no Roblox Studio (Luau `--!strict`)

## Pilares de uma Cutscene Profissional (Zero Travamento & 100% Restaurável)
1. **Sempre rode a câmera da cutscene no Cliente (`LocalScript` / `ModuleScript`)** usando `workspace.CurrentCamera`, salvando o `CameraType` e `FieldOfView` originais para restaurar em um bloco garantido (mesmo se o jogador clicar em **Pular** ou morrer!).
2. **Trave Controles Limpamente** usando o `PlayerModule`:
   ```lua
   local PlayerModule = require(Players.LocalPlayer.PlayerScripts:WaitForChild("PlayerModule"))
   local controls = PlayerModule:GetControls()
   controls:Disable() -- e controls:Enable() ao encerrar!
   ```
3. **Letterbox Cinematográfico + Botão Pular**:
   - Duas barras pretas (`TopBar`, `BottomBar`, altura `10%`–`12%`) que entram deslizando (`TweenService`, `Quad.Out`, `0.35s`) + `DepthOfFieldEffect` opcional (`FocusDistance` acompanhando o alvo) + botão discreto `"Pular [E]"` no canto inferior direito.
4. **Movimento de Câmera Fluido (`RenderStepped` + Bezier/Lerp)**:
   ```lua
   --!strict
   local RunService = game:GetService("RunService")
   local TweenService = game:GetService("TweenService")

   local function quadBezier(p0: Vector3, p1: Vector3, p2: Vector3, t: number): Vector3
       local u = 1 - t
       return (u * u) * p0 + (2 * u * t) * p1 + (t * t) * p2
   end

   local function playCameraArc(
       cam: Camera,
       p0: Vector3,
       p1: Vector3,
       p2: Vector3,
       lookTarget: Vector3 | () -> Vector3,
       duration: number,
       fovEnd: number,
       isSkipped: () -> boolean
   )
       local startFov = cam.FieldOfView
       local elapsed = 0
       while elapsed < duration and not isSkipped() do
           local dt = RunService.RenderStepped:Wait()
           elapsed = math.min(duration, elapsed + dt)
           local alpha = TweenService:GetValue(elapsed / duration, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut)
           local pos = quadBezier(p0, p1, p2, alpha)
           local targetPos = if typeof(lookTarget) == "function" then lookTarget() else lookTarget
           cam.CFrame = CFrame.lookAt(pos, targetPos)
           cam.FieldOfView = startFov + (fovEnd - startFov) * alpha
       end
   end
   ```
5. **Restauração Obrigatória ao Final (ou Skip)**:
   - Restaure `cam.CameraType = Enum.CameraType.Custom`, `cam.FieldOfView = 70`, reative `controls:Enable()`, recolha as barras do Letterbox e destrua clones temporários da cutscene!
