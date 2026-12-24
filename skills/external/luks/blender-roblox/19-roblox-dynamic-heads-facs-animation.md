---
name: Roblox Dynamic Heads & FACS Facial Animation
category: Blender → Roblox
locked: true
description: Construção de Dynamic Heads com ossos faciais, poses FACS (Action Units), skinning labial/ocular e validação no Roblox Studio Avatar Setup.
---

# Roblox Dynamic Heads & FACS Facial Animation (Skill Obrigatória)

- **Sistema FACS (Facial Action Coding System):** Cabeças animadas do Roblox dependem de ossos faciais padronizados (sobrancelhas, pálpebras, globos oculares, mandíbula, lábios, bochechas e língua) mapeados a poses de referência FACS (ex.: `JawDrop`, `EyesClosed`, `LipCornerPuller`, `BrowRaise`, `Pucker`).
- **Topologia facial em Blender:** Mantenha anéis limpos (`edge loops`) ao redor dos olhos e da boca, e modele a cavidade interna da boca (gengiva/dentes/língua) fechada para não aparecer buraco vazio quando `JawDrop` abrir a mandíbula.
- **Weight painting facial:** Cada vértice facial continua restrito ao limite de **4 influências de ossos**; use transições suaves nas bochechas e separação limpa entre pálpebra superior/inferior e lábio superior/inferior.
- **Exportação e validação:** Exporte o conjunto `Head` + ossos faciais + poses FACS em `.fbx` (`add_leaf_bones=False`, `bake_anim=True`) e valide no Roblox Studio (`auto_setup_avatar` / 3D Importer Avatar Validation) garantindo suporte a Voice Chat e Emotes faciais.
