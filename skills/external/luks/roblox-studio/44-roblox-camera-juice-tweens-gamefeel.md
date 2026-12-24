---
name: "Roblox Game Feel: Camera Shake, FOV Punch, Hitstop & Tweens"
description: "Técnicas de polimento AAA que fazem qualquer jogo Roblox parecer profissional: trauma camera shake, FOV punch em corrida/golpe, hover bounce e transições fluidas."
category: "Roblox Studio"
locked: true
---

# Game Feel, Camera Juice & Tweens Suaves (`TweenService` + `RunService`)

## 1. Camera Shake Baseado em Trauma (Perlin / `math.noise`)
- Em vez de `math.random` duro (que vibra feio), acumule `trauma = math.clamp(trauma + amount, 0, 1)` e decaia `trauma = math.max(0, trauma - dt * 1.8)`.
- Calcule `shake = trauma * trauma` (queda suave quadrática!) e aplique em `RunService:BindToRenderStep("ForgeCamShake", Enum.RenderPriority.Camera.Value + 1, ...)`:
  - `offsetX = math.noise(t * 18, 1) * shake * 0.7`
  - `offsetY = math.noise(t * 18, 2) * shake * 0.7`
  - `roll = math.noise(t * 18, 3) * shake * math.rad(3.5)`
  - `camera.CFrame *= CFrame.new(offsetX, offsetY, 0) * CFrame.Angles(0, 0, roll)`.

## 2. FOV Punch (Corrida, Dash, Impacto & Abertura de Ovo)
- Ao correr/dar dash ou acertar golpe crítico: faça `TweenService:Create(camera, TweenInfo.new(0.16, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { FieldOfView = 82 }):Play()`, retornando suavemente para `70` em `0.35s`.

## 3. Padrões de Easing para UI & Objetos 3D
- **Abrir Modal / Botão Pop**: `Enum.EasingStyle.Back, Enum.EasingDirection.Out` (`0.18s – 0.24s`).
- **Fechar Modal**: `Enum.EasingStyle.Quad, Enum.EasingDirection.In` (`0.12s – 0.16s`).
- **Barra de Progresso / Moedas**: `Enum.EasingStyle.Quint, Enum.EasingDirection.Out` (`0.28s`).
- **Recompensa / Ovo Mítico**: `Enum.EasingStyle.Elastic, Enum.EasingDirection.Out` (`0.45s`).
- Sempre cancele tweens anteriores na mesma propriedade antes de disparar outro para evitar conflito visual!
