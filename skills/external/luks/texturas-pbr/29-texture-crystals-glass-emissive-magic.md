---
name: "Texturas de Cristais, Vidro, Neon & Runas Emissivas"
description: "Como criar cristais mágicos, gemas, vidro translúcido e runas brilhantes no Blender que realmente brilham e ficam impecáveis no Roblox Studio."
category: "Texturas & PBR"
locked: true
---

# Cristais, Vidro, Neon & Runas Emissivas (Blender → Roblox)

## Diferença Crucial entre Blender Cycles/EEVEE e Roblox Studio
No Roblox Studio, o `SurfaceAppearance` padrão **não possui canal `EmissiveMap` independente** (diferente de engines desktop). Para fazer gemas, runas e cristais brilharem no Roblox com visual AAA:

### Estratégia 1 — Separação de Malha Emissiva (`Enum.Material.Neon`)
- Modele os **cristais / núcleo energético / runas brilhantes** como um objeto/sub-malha separado (`CrystalCore`, `RuneGlow`) no Blender!
- No Blender: use `Principled BSDF` com `Emission Color` vibrante (ex.: roxo arcano `#A855F7`, ciano `#38BDF8`, ouro `#FACC15`), `Emission Strength = 3.5..8.0`, `Roughness = 0.08`, `IOR = 1.55`.
- No Roblox Studio: defina `MeshPart.Material = Enum.Material.Neon`, `Color = Color3.fromRGB(168, 85, 247)` e adicione um `PointLight` suave (`Brightness = 1.5`, `Range = 10`) + `BloomEffect` no `Lighting` (`Intensity = 0.5`, `Threshold = 1.2`).

### Estratégia 2 — Gemas Facetadas & Vidro Translúcido
- **Geometria**: use faces planas facetadas (sem suavizar demais as quinas — `Auto Smooth` / arestas vivas) + bevel fino (`0.015m`) para capturar specular highlights nítidos.
- **Gradiente Interno**: no Blender, aplique `Layer Weight (Fresnel/Facing)` -> `ColorRamp` (núcleo mais claro `#E9D5FF`, bordas profundas `#5B21B6`) para dar ilusão de refração interna mesmo após o bake em `ColorMap`!
- **No Roblox Studio**: para vidro real, use `Material = Enum.Material.Glass`, `Transparency = 0.35..0.65`, `Reflectance = 0.25`. Para `SurfaceAppearance` com transparência parcial, use `AlphaMode = Enum.AlphaMode.Transparency` e garanta canal Alpha no PNG `ColorMap`.
