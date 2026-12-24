# glTF 2.0: malhas, materiais e rigs para o pipeline 3D

Oito capítulos do tutorial oficial da Khronos sobre o que há dentro de um arquivo glTF: hierarquia, dados de geometria, materiais, texturas e animação. Serve como referência para diagnosticar o caminho Blender → Roblox Studio. Não inclui executável, modelo, conversor ou promessa de suporte a toda extensão glTF no Studio.

Documentação autoral atribuída a **Marco Hutter (javagl) e colaboradores da Khronos**, sob [CC-BY-4.0](https://github.com/KhronosGroup/glTF-Tutorials/blob/81ea5b235575e4cbc75e95088cc07a5bcbc77176/LICENSES/CC-BY-4.0.txt). 8 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Se um asset importar com escala ou hierarquia imprevista, comece por nós e malhas. Se perder textura, confira a diferença entre imagem, textura e sampler. Para um rig, compare animação, morph e skin; confira separadamente as restrições de importação do Studio para sua versão.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Estrutura e geometria

- [[01 Estrutura e geometria/gltftutorial-004-scenesnodes|Scenes and nodes]]
- [[01 Estrutura e geometria/gltftutorial-005-buffersbufferviewsaccessors|Buffers, buffer views and accessors]]
- [[01 Estrutura e geometria/gltftutorial-009-meshes|Meshes]]

## 02 Materiais e texturas

- [[02 Materiais e texturas/gltftutorial-010-materials|Materials]]
- [[02 Materiais e texturas/gltftutorial-012-texturesimagessamplers|Textures, images and samplers]]

## 03 Rig e animação

- [[03 Rig e animação/gltftutorial-007-animations|Animations]]
- [[03 Rig e animação/gltftutorial-018-morphtargets|Morph targets]]
- [[03 Rig e animação/gltftutorial-020-skins|Skins and joint transforms]]

## Trilhas de consulta prática

- **Importação: hierarquia, geometria e textura:** [[01 Estrutura e geometria/gltftutorial-004-scenesnodes|Scenes and nodes]] → [[01 Estrutura e geometria/gltftutorial-009-meshes|Meshes]] → [[02 Materiais e texturas/gltftutorial-012-texturesimagessamplers|Textures, images and samplers]]
- **Conferir animação e deformação:** [[03 Rig e animação/gltftutorial-007-animations|Animations]] → [[03 Rig e animação/gltftutorial-018-morphtargets|Morph targets]] → [[03 Rig e animação/gltftutorial-020-skins|Skins and joint transforms]]

## Verificações para Blender e Studio

- No Blender, confira transformações, materiais e atlas de cada peça antes de exportar. No Studio, use o preview do importador para verificar pivô, escala e aparência em um projeto descartável.
- [Exportar glTF para Studio — Roblox Creator Hub](https://create.roblox.com/docs/art/modeling/gltf-export).
- [Conferir recursos e limites do 3D Importer — Roblox Creator Hub](https://create.roblox.com/docs/studio/importer).

[Publicação oficial da fonte](https://github.khronos.org/glTF-Tutorials/gltfTutorial/).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-CC-BY-4.0.txt|Licença CC-BY-4.0]]
