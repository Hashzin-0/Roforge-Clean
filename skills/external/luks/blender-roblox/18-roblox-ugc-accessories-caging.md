---
name: Roblox UGC Accessories & Layered Clothing Caging
category: Blender → Roblox
locked: true
description: Especificações técnicas para acessórios UGC rígidos (4k tris, Attachments, bounds) e Layered Clothing (_InnerCage, _OuterCage, WrapLayer sem clipping).
---

# Roblox UGC Accessories & Layered Clothing Caging (Skill Obrigatória)

- **Acessórios Rígidos UGC (Chapéus, Asas, Mochilas, Espadas, Óculos):**
  - Limite estrito: **≤ 4.000 triângulos**, textura PBR até `1024x1024` (ou limite vigente do Marketplace), malha fechada (watertight) e escala real alinhada ao ponto de `Attachment` (`HatAttachment`, `HairAttachment`, `BodyBackAttachment`, `WaistCenterAttachment`, `FaceFrontAttachment`).
  - No Studio, estruture como `Accessory` -> `Handle` (`MeshPart`, `CanCollide = false`, `Massless = true`) -> `<Tipo>Attachment`.
- **Roupas em Camadas (Layered Clothing):**
  - Exige duas malhas proxy não renderizadas acompanhando a roupa no `.fbx`:
    - `<Nome>_InnerCage`: ajusta-se rente ao corpo/pele do avatar para evitar clipping.
    - `<Nome>_OuterCage`: envolve o limite externo da peça para que jaquetas/camadas superiores se ajustem por cima.
  - Os vértices das Cages devem preservar a topologia/UV oficial dos templates `Roblox/avatar` e compartilhar pesos compatíveis com a armadura R15 para que o `WrapLayer` no Roblox Studio deforme sem "explodir" vértices.
