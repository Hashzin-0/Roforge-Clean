---
name: "Roblox Design de Áudio, Sons de UI & Som Espacial 3D"
description: "Feedback sonoro profissional para menus (hover, click, compra, erro), variações de pitch para evitar repetição, SoundGroup com controle de volume e áudio 3D espacial."
category: "Roblox Studio"
locked: true
---

# Design de Áudio, Sons de UI & Som Espacial 3D

## 1. Gerenciador Limpo de Sons (`SoundService` + `SoundGroup`)
- Organize sons em `SoundService` com dois `SoundGroup`:
  - `MusicGroup` (música ambiente/lobby com volume controlável nas Configurações)
  - `SFXGroup` (cliques de UI, moedas, golpes, abertura de ovos, vitórias)
- Isso permite criar um botão minimalista de **Mutar Música / Mutar Efeitos** nas configurações em 5 linhas de código!

## 2. Anti-Monotonia: Variação Sutil de `PlaybackSpeed`
- Ao coletar moedas em sequência, clicar em cards ou golpear inimigos, varie `sound.PlaybackSpeed = 0.94 + math.random() * 0.14` (ou suba levemente o pitch em combos `1.0 + combo * 0.04`, limitado a `1.45`)! Isso dá sensação imediata de jogo polido e satisfatório.
- Para sons sobrepostos (várias moedas ao mesmo tempo), use `SoundService:PlayLocalSound(clonedSound)` ou `sound:Clone()` + `sound.Ended:Once(function() sound:Destroy() end)` para que um som não corte o anterior.

## 3. Som Espacial 3D em Modelos do Blender
- Para máquinas, fogueiras, portais, armas e ovos no mapa: coloque o `Sound` dentro da `PrimaryPart` (ou `Attachment` na posição exata), configure `RollOffMode = Enum.RollOffMode.InverseTapered`, `RollOffMinDistance = 8`, `RollOffMaxDistance = 65` para que o volume caia naturalmente conforme o jogador se afasta.
