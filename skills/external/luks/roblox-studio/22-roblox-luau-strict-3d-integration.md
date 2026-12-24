---
name: Roblox Luau (--!strict) 3D Asset & Gameplay Integration
category: Roblox Studio
locked: true
description: Integração profissional em Luau --!strict para modelos 3D importados: Model:PivotTo, WeldConstraint, Motor6D, Animator, TweenService e fronteira Client/Server.
---

# Roblox Luau (`--!strict`) 3D Asset & Gameplay Integration (Skill Obrigatória)

- **Luau moderno obrigatório:** Sempre use `--!strict`, tipagem explícita, `task.wait()`, `task.spawn()`, `task.defer()` (JAMAIS `wait()`, `spawn()`, `delay()` legados).
- **Movimentação e montagem de Modelos 3D:**
  - Use sempre `model:PivotTo(targetCFrame)` e `model:GetPivot()` (nunca `SetPrimaryPartCFrame` depreciado).
  - Prenda subpartes rígidas de props/armas/veículos com `WeldConstraint` à `PrimaryPart`; use `Motor6D` para partes animáveis (lâminas giratórias, portas, armas equipadas na mão do personagem).
- **Segurança Client/Server rigorosa:**
  - Spawn autoritativo de assets, inventário, dano, compras e persistência (`DataStoreService` com `pcall` + retry) SEMPRE em `ServerScriptService`.
  - Valide tipo, distância e rate-limit de todos os `RemoteEvent`/`RemoteFunction` no servidor (anti-exploit).
  - Efeitos visuais, câmera, animações de preview 3D (`ViewportFrame`), `TweenService` e `Highlight` locais em `StarterPlayerScripts` / `StarterGui`.
- **Organização limpa:** Armazene prefabs 3D importados do Blender em `ReplicatedStorage/Assets/Models` (ou `ServerStorage/Assets`) e marque comportamentos com `CollectionService` + `Attributes`.
