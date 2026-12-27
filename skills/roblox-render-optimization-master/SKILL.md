---
name: roblox-render-optimization-master
description: "Orquestra visibilidade e LOD geométrico no Roblox Studio em uma única estratégia: render por câmera, orçamento de detalhe, simulação intacta e validação mobile."
---

# Otimização master de render no Roblox Studio

Use **roblox-render-visibility** para decidir **se** a câmera precisa do objeto e **roblox-geometric-lod** para decidir **com que detalhe** ele aparece. Se as skills irmãs não estiverem instaladas, use os resumos operacionais desta página e [Pipeline](references/pipeline.md); não instale nada automaticamente.

## Ordem do trabalho

1. **Preserve o projeto canônico.** Identidade, transformação, colisão, consultas, scripts, física e replicação são a fonte de verdade e independem da câmera. Orçamento visual não é autorização para mudar estado de jogo.
2. **Diagnostique uma vez.** Compartilhe cena, câmera, rota e baseline entre as duas skills. Determine se o custo é GPU geométrica, GPU de pixels, CPU render, scripts, física ou rede. Se não for render, não aplique estas técnicas por padrão.
3. **Avalie visibilidade pela câmera atual.** Use o descarte nativo do Roblox antes de propor qualquer filtro manual. Objetos parcialmente visíveis, atrás de vidros e em casos incertos permanecem elegíveis. Não use a posição central como única prova.
4. **Resolva LOD só no que precisa aparecer.** Para a mesma pose de câmera, use tamanho/erro em tela, limiares de entrada e saída distintos e a melhor variante já pronta. Se o objeto reentra no quadro, calcule o nível antes de exibir, mas nunca oculte a reentrada esperando um proxy baixar.
5. **Mantenha luz e sombra à parte.** Um objeto que não está no passe visual da câmera ainda pode projetar sombra ou contribuir para o ambiente. Não reutilize o frustum da câmera para eliminar esses efeitos.
6. **Valide causas e interação.** Execute [Matriz A/B/C/D](references/benchmark.md) e [Casos](evals/casos.md), preencha [Relatório](templates/relatorio.md). Se o modo combinado piorar p95, criar sumiços ou mexer no jogo, volte ao melhor controle validado.

## Entrega mínima

Uma hipótese com métricas, decisões por ativo, exemplos de câmera e sombra, evidência funcional e instrução de rollback. Se a evidência for insuficiente, não invente ganho: reporte o que foi e o que não foi medido.

Fontes: [Desempenho Roblox](https://create.roblox.com/docs/performance-optimization/improve), [MicroProfiler](https://create.roblox.com/docs/performance-optimization/microprofiler), [Meshes e LOD](https://create.roblox.com/docs/parts/meshes#level-of-detail).
