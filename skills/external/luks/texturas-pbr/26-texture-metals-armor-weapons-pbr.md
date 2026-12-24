---
name: "Texturas de Metais, Armas & Armaduras PBR"
description: "Valores físicos PBR exatos para aço forjado, ouro, bronze, ferro escuro, prata e titânio no Blender com micro-arranhões, oxidação e mapa MetalnessMap para SurfaceAppearance."
category: "Texturas & PBR"
locked: true
---

# Texturas de Metais, Armas & Armaduras PBR

## Valores Físicos Reais (Albedo Linear + Metallic + Roughness)
| Metal | Base Color (sRGB aproximado) | Metallic | Roughness |
| :--- | :--- | :---: | :---: |
| **Aço Forjado / Lâmina** | `#B8C0CC` (claro, nunca escuro demais!) | `1.0` | `0.18 – 0.34` |
| **Ouro Polido / Ornamento** | `#F2C14E` (sombra `#B37E24`) | `1.0` | `0.14 – 0.28` |
| **Ferro Escuro / Armadura** | `#525866` (nunca preto puro!) | `0.95` | `0.32 – 0.52` |
| **Bronze / Cobre Envelhecido** | `#C97B4B` (pátina `#3E7C6B` em AO) | `0.95` | `0.26 – 0.48` |
| **Prata / Mithril** | `#DCE4F2` | `1.0` | `0.10 – 0.22` |
| **Aço Arcano Roxo** | `#8D6BF0` (reflexo vibrante) | `0.92` | `0.18 – 0.32` |

## Regras Críticas para Metais no Roblox Studio
1. **Regra do Metallic = 1.0**:
   - No PBR do Roblox (`SurfaceAppearance`), metais refletem o `EnvironmentSpecularScale` e a Skybox. Se `EnvironmentSpecularScale == 0` no `Lighting`, metais ficam pretos! Sempre configure `Lighting.EnvironmentSpecularScale = 0.8..1.0` e `EnvironmentDiffuseScale = 0.6..1.0`.
2. **Micro-Arranhões & Desgaste Anisotrópico**:
   - Estique `Mapping.Scale = (1.0, 14.0, 1.0)` em um `Noise Texture (Detail=8, Roughness=0.6)` ligado em `Bump (Strength=0.08)` + `Roughness` (`0.16..0.38`) para criar efeito de metal escovado/forjado em lâminas e escudos.
3. **Oxidação e Sujeira NÃO são Metálicas**:
   - Onde houver ferrugem, poeira ou tinta descascada, reduza `Metallic` para `0.0..0.15` e suba `Roughness` para `0.72..0.90` usando máscara de `AmbientOcclusion` + `Noise`.
4. **Bake de MetalnessMap no Roblox**:
   - No `blender_bake_pbr_maps`, o Forge Studio AI já zera o `Metallic` temporariamente no passe `DIFFUSE` (para o `ColorMap` não sair preto!) e faz bake separado do `MetalnessMap` via `EMIT`. Sempre inclua `MetalnessMap` no `SurfaceAppearance`!
