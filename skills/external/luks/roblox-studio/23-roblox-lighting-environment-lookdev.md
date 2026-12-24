---
name: Roblox Studio Lighting, Atmosphere & PBR Lookdev
category: Roblox Studio
locked: true
description: Configuração de Lighting (Future/ShadowMap), Atmosphere, Sky, Bloom, ColorCorrection e EnvironmentSpecularScale para valorizar modelos PBR do Blender.
---

# Roblox Studio Lighting, Atmosphere & PBR Lookdev (Skill Obrigatória)

- **Faça modelos PBR do Blender brilharem no Roblox:**
  - Configure `Lighting.Technology = Enum.Technology.Future` (ou `ShadowMap` para alvos mobile mais leves) com `GlobalShadows = true`.
  - Ajuste `Lighting.EnvironmentDiffuseScale` (`0.6 – 1.0`) e `Lighting.EnvironmentSpecularScale` (`0.7 – 1.0`) — sem isso, mapas `MetalnessMap` e `RoughnessMap` vindos do Blender parecem foscos e sem vida!
- **Atmosfera e Pós-Processamento equilibrado:**
  - Adicione `Atmosphere` (controlando `Density`, `Offset`, `Color`, `Decay` e `Glare`) + `Sky` com cubemap coerente para reflexos metálicos realistas.
  - Adicione `ColorCorrectionEffect` (contraste leve `0.05–0.12`, saturação controlada), `BloomEffect` discreto (`Intensity = 0.25–0.5`, `Threshold = 1.2–1.8` para fazer apenas partes `Neon`/`Emissive` brilharem) e `SunRaysEffect` suave.
- **Comparação visual:** Sempre valide o resultado de materiais PBR do Blender no viewport real do Roblox Studio usando `screen_capture` sob a iluminação final do jogo.
