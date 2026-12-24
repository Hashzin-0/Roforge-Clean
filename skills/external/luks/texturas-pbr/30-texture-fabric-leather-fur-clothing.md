---
name: "Texturas de Tecidos, Couro, Pelagem & Roupas UGC"
description: "Texturização PBR para capas, armaduras de couro, cabos enrolados, roupas Layered Clothing e acessórios UGC com micro-trama, costuras e desgaste em dobras."
category: "Texturas & PBR"
locked: true
---

# Tecidos, Couro, Pelagem & Roupas (UGC & Props)

## Parâmetros Físicos por Material Têxtil
| Material | Metallic | Roughness | Micro-Normal / Bump |
| :--- | :---: | :---: | :--- |
| **Algodão / Linho / Capa** | `0.0` | `0.80 – 0.94` | Trama cruzada fina (`Wave X + Wave Y`, `Scale=60..120`, `Strength=0.10`) |
| **Couro Envelhecido / Cabo** | `0.0` | `0.42 – 0.65` | `Voronoi F1 (Scale=45..90)` + `Noise (Scale=12)` para poros de couro |
| **Veludo / Manto de Mago** | `0.0` | `0.72 – 0.88` | `Layer Weight (Facing)` clareando a silhueta (efeito *Sheen* assado no Albedo!) |
| **Nylon / Sintético / Techwear** | `0.0` | `0.38 – 0.55` | Micro-grid hexagonal/diagonal bem sutil (`Strength=0.06`) |
| **Pelagem Estilizada / Pelo** | `0.0` | `0.68 – 0.85` | `Noise` esticado no eixo dos fios (`Scale=(1, 12, 1)`) + gradiente raiz escura/ponta clara |

## Técnicas Essenciais para Roupas & Cabos no Roblox
1. **Sheen no Albedo (Truque de Estúdio)**:
   - O `SurfaceAppearance` do Roblox não possui entrada dedicada de *Sheen*. Para mantos, chapéus de mago e roupas de tecido ficarem luxuosos, misture `Layer Weight (Facing ^ 2.5)` no `Base Color` com um tom 18% mais claro/saturado antes de fazer o bake!
2. **Costuras & Dobras**:
   - Modele tiras de couro e dobras grandes na geometria (ou bake de high-poly -> low-poly no `NormalMap` DirectX `-Y`) para que a silhueta funcione bem em câmeras de 3ª pessoa.
3. **Otimização para UGC & Layered Clothing**:
   - Empacote toda a roupa/acessório em **1 único atlas UV** (`1024×1024`) com margem mínima de `8px` entre ilhas para evitar costura visível em mipmaps distantes.
