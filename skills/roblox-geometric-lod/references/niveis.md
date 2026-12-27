# Níveis, proporções e autoria

| Nível de exemplo | Malha origem: 120.000 triângulos | Prioridade |
|---|---:|---|
| LOD0, perto | 120.000 (100%) | Forma original, junções, UVs, materiais, animação. |
| LOD1, média/longa | 60.000 (50%) | Silhueta, volumes dominantes e marcos visuais. |
| LOD2, muito longe | 12 (0,01%) | Só se uma proxy simples sustentar a leitura à distância. Em muitos assets, use um nível intermediário ou impostor. |

Percentual = triângulos exportados / triângulos originais × 100. Calcule após triangulação com a mesma metodologia. Exemplo negativo: 0,01% de 2.000 = 0,2 triângulo, sem significado como volume. Mesmo 12 triângulos só são adequados quando a forma, a escala na tela e as sombras tolerarem simplificação. Números de artistas representam malhas exportadas, não um contador garantido do render Roblox.

## Técnica de autoria

- Simplifique offline em uma cópia do mesh por colapso de arestas ou outra técnica apropriada. Malhas rígidas permitem agressividade interior; proteja limites, silhueta, encaixes, bordas de materiais e UVs. Para skinned meshes, valide pesos, juntas e poses extremas em cada LOD; se não for possível preservar a deformação, fique com a alternativa nativa.
- Preserve pivô, escala, orientação, limites e IDs de encaixe; valide materiais e mapas. Defeitos como rachadura branca, normais invertidas, fuga de UV, remoção de aberturas e sombras maiores que a silhueta são regressões.
- Remova detalhe realmente subpixel; não reduza o custo de triângulos à custa de várias chamadas novas, texturas maiores ou sobreposição transparente cara. Um impostor pode custar mais na GPU se a área transparente crescer.
- Para propor cortes, utilize tamanho projetado em pixels ou fração da tela. Para uma câmera perspectiva, o raio projetado pode ser aproximado a partir do raio do objeto, profundidade positiva na câmera e escala focal em pixels. Nada de raio inválido atrás ou atravessando o plano próximo; nesses casos não rebaixe a qualidade. Use cortes diferentes para voltar ao LOD mais detalhado.

Fontes: [Roblox MeshPart](https://create.roblox.com/docs/reference/engine/classes/MeshPart), [RenderFidelity](https://create.roblox.com/docs/reference/engine/enums/RenderFidelity), [ModelLevelOfDetail](https://create.roblox.com/docs/reference/engine/enums/ModelLevelOfDetail), [Manual Blender: Decimate](https://docs.blender.org/manual/en/latest/modeling/modifiers/generate/decimate.html).

## Particularidades do Roblox

- No pipeline clássico, o Creator Hub descreve três faixas para `Automatic` (alta a menos de 250 studs, média a partir de 250 e baixa a partir de 500). `Precise` mantém a fidelidade alta; `Performance` favorece menor custo sem garantir percentuais. Confirme o pipeline e a cobertura na tela, não transforme os cortes clássicos em regras do projeto. `RenderFidelity` é não replicada.
- Se `Workspace.MeshStreamingAndImprovedLoDs` estiver ativo, o [anúncio da equipe Roblox](https://devforum.roblox.com/t/introducing-mesh-streaming-and-improved-cloud-lods-in-published-experiences-opt-in-phase/4601232) informa que a configuração individual `RenderFidelity` é ignorada. Verifique a configuração em vez de presumir o valor de Default. [SLIM](https://create.roblox.com/docs/workspace/streaming/slim) e StreamingMesh são opções separadas para modelos no contexto de streaming. Proxies não substituem colisores reais. `ApplyMesh()` também afeta geometria de colisão; não use no colisor canônico para trocar apenas o visual.
- O diâmetro projetado aproximado é `H × raio / (z × tan(FOVvertical/2))`, com altura H em unidades de viewport e z como profundidade em câmera para um objeto pequeno comparado a z. Em projeção ortográfica, o tamanho depende da escala da câmera, não da distância. Conserve LOD0 se o alvo cruza o plano próximo ou os limites forem incertos.
- Use [QEM](https://publications.ri.cmu.edu/surface-simplification-using-quadric-error-metrics) como técnica de colapso de custo geométrico, não como garantia de UVs. Valide atributos explicitamente; os delimitadores de Decimate Planar não equivalem aos controles do modo Collapse. Encaixes importantes devem manter o `WorldCFrame` do Attachment canônico.

Fonte para faixas clássicas: [Meshes: Level of Detail](https://create.roblox.com/docs/parts/meshes#level-of-detail).
