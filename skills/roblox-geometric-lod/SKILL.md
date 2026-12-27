---
name: roblox-geometric-lod
description: "Projeta e valida nível de detalhe geométrico no Roblox Studio por distância/área projetada; use para reduzir triângulos de objetos distantes preservando silhueta, materiais e comportamento."
---

# LOD geométrico por distância no Roblox Studio

O objeto visível continua na cena. De perto, use a malha original; ao se afastar, desenhe só o detalhe que ainda se percebe em tela. Esta skill reduz triângulos **de objetos visíveis**. Para decidir se um objeto precisa ser desenhado, use a skill `roblox-render-visibility`.

## Procedimento

1. **Meça o problema.** Só recomende simplificar depois de separar tempo de geometria de tempo de scripts, pré-carregamento, sombras, CPU de chamadas de desenho e GPU de pixels. Registre triângulos da origem já triangulada, material slots, tamanho do objeto, uso em cena e revisão.
2. **Teste o LOD nativo primeiro.** Inspecione `MeshPart.RenderFidelity` nas propriedades, compare `Automatic`, `Precise` e `Performance` em cópias. Os modos nativos não expõem uma curva de percentuais customizada. Não proponha mudar a fidelidade continuamente com Luau. Para modelos distantes e streaming, avalie SLIM/StreamingMesh separadamente; eles não substituem o controle por malha nem garantem percentuais.
3. **Defina os níveis pela leitura na tela.** Distância à câmera é uma aproximação. Priorize tamanho projetado: um prédio grande ainda pode preencher a tela longe, e uma peça pequena pode sumir perto. Leve em conta FOV, zoom, enquadramento, escala do asset e qualidade do dispositivo. Use os números do [guia de níveis](references/niveis.md) como ponto de partida.
4. **Se o nativo não bastar, faça variantes offline.** Mantenha LOD0 íntegro; gere LOD1/2 em cópias reduzidas, inspecione UVs, materiais, normais, bordas, buracos e silhueta. Em distâncias extremas, compare uma malha proxy, um impostor ou manter o último nível. Não force 0,01% se a geometria mínima não representar o objeto.
5. **Controle a troca somente na camada visual.** Se a experiência realmente precisa de variantes próprias, use representações por cliente com mesmo pivô e escala, mantenha a malha de gameplay/colisão separada e limite o custo da escolha. Não substitua a instância autoritativa. Use limiares de ida/volta distintos e preserve o nível mais detalhado durante transições incertas.
6. **Compare A/B em aparelho real.** Use o [protocolo](references/validacao.md) e registre o resultado em [Ficha](templates/receita-lod.md). Valide zoom, teleporte, bordas, shadows e ausência de alternância visível. Sem ganho acima da variabilidade, mantenha o nativo.

Veja [Casos de avaliação](evals/casos.md). Não instale nada nem faça mudanças globais sem autorização. Sem benchmarks disponíveis, entregue o plano e marque desempenho como não medido.
