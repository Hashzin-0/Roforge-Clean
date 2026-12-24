---
name: "Roblox VFX: Partículas, Beams, Trails & Highlights"
description: "Criação de efeitos visuais polidos (ParticleEmitter, Trail de espada, Beam mágico, Highlight de raridade e explosões de impacto) otimizados para 60 FPS."
category: "Roblox Studio"
locked: true
---

# VFX Profissionais no Roblox Studio (`ParticleEmitter`, `Trail`, `Beam`, `Highlight`)

## 1. Trail de Lâmina para Armas/Espadas vindas do Blender
- Crie dois `Attachment` na `Handle` (ou `Blade`): `TrailTop` (ponta da lâmina) e `TrailBottom` (base da lâmina).
- Adicione um `Trail`:
  - `Attachment0 = TrailTop`, `Attachment1 = TrailBottom`
  - `Lifetime = 0.22`, `LightEmission = 0.85`, `FaceCamera = true`
  - `Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.1), NumberSequenceKeypoint.new(1, 1) })`
  - `WidthScale = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(1, 0) })`
  - Ative `trail.Enabled = true` apenas durante a janela ativa do ataque (slash) e desligue ao terminar!

## 2. Aura & Explosão de Impacto (`ParticleEmitter`)
- **Aura de Item Lendário / Mítico**: `Rate = 12..20`, `Lifetime = NumberRange.new(0.8, 1.4)`, `Speed = NumberRange.new(1, 2.5)`, `SpreadAngle = Vector2.new(25, 25)`, `LightEmission = 1`, `Size` diminuindo até `0`.
- **Explosão de Impacto / Chocar Ovo**: deixe `Rate = 0` e dispare `emitter:Emit(24)` (burst instantâneo sem custo contínuo!) em um `Attachment` temporário destruído com `Debris:AddItem(part, 1.5)`.

## 3. `Highlight` & `Beam` sem Pesarem no Mobile
- O Roblox renderiza no máximo ~31 instâncias de `Highlight` simultâneas: use `Highlight` apenas em objetos destacados (alvo selecionado, ovo mítico, boss, jogador em destaque) — nunca em centenas de moedas no mapa!
- Use `Beam` com `CurveSize0`/`CurveSize1`, `TextureSpeed = 2.0`, `LightEmission = 1` para raios mágicos, portais e guias de caminho até a base/loja.
