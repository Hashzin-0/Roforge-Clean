---
name: Roblox Triangle Budgets & Multi-Mesh Splitting
category: Blender → Roblox
locked: true
description: Limites rígidos de triângulos do Roblox (20k MeshPart, 4k UGC Accessory, 8k Layered Clothing) e estratégia de divisão em assemblies modulares.
---

# Roblox Triangle Budgets & Multi-Mesh Splitting (Skill Obrigatória)

- **Limites rígidos da plataforma Roblox (rejeição automática se ultrapassar):**
  - `MeshPart` comum de experiência: máximo **20.000 triângulos** por malha individual.
  - Acessório rígido UGC (chapéu, mochila, espada nas costas, óculos): máximo **4.000 triângulos**.
  - Roupas em camadas (Layered Clothing / UGC): normalmente **4.000 – 8.000 triângulos** conforme categoria.
- **Divisão inteligente de modelos complexos:** Se uma cena ou estrutura (ex.: castelo, veículo detalhado, boss gigante) passar de 15k–20k triângulos, **divida em múltiplos objetos nomeados semanticamente no Blender** (ex.: `Car_Chassis`, `Car_Wheel_FL`, `Car_Glass`, `Car_Interior`) antes de exportar o `.fbx` — o 3D Importer do Roblox cria automaticamente um `Model` agrupando cada objeto como seu próprio `MeshPart` com `PrimaryPart` limpa e materiais independentes!
- **Validação obrigatória:** Execute sempre `blender_validate_for_roblox` com o `target_type` correto (`meshpart`, `ugc_accessory` ou `layered_clothing`) antes de finalizar.
