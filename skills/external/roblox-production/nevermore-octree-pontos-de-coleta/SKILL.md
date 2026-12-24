---
name: nevermore-octree-pontos-de-coleta
description: "Separe índice por posição, movimentação e autoridade das regras de coleta em uma experiência Roblox com Octree do Nevermore."
---

# Manter pontos de coleta consistentes em uma octree

## Quando usar

Em um simulador de plantio, o mapa de pontos colhíveis mostra itens que já foram recolhidos, deixa de mostrar os que mudaram de posição ou degrada à medida que as parcelas crescem. O índice deve responder onde está um candidato, não se ele pode ser reivindicado.

## Procedimento

1. Defina uma posição de referência por item e mantenha um registro único do nó do índice para cada ID de jogo. Uma peça grande tocando o círculo com a borda pode ficar fora se o índice guarda apenas o centro; especifique se a regra real mede centros ou volumes.
2. Ao mover um ponto, atualize seu nó com `SetPosition`; mover a instância visual não atualiza automaticamente a octree. Ao remover ou descarregar um ponto que o índice local possui, libere o nó e a associação ID→nó. Se o streaming apenas ocultar a representação, documente se o índice autoritativo ainda conserva o ponto.
3. Use `RadiusSearch` como lista de candidatos. Verifique disponibilidade e pertencimento à sessão no responsável pela mecânica, antes de conceder qualquer resultado. Se a seleção exige “primeiro mais próximo” ou limite por tipo, ordene e filtre explicitamente, ou use a operação de vizinhos mais próximos quando adequada.
4. Compare o custo combinado de registrar, mover, remover e consultar com uma busca simples ou com a consulta espacial do motor. Conjunto pequeno e muitos movimentos não são boas razões, sozinhos, para manter uma estrutura adicional.

## Caso de verificação proposto

Prepare dois pontos iguais em lados opostos da borda de consulta, desloque um para dentro, recolha outro e recarregue uma parcela. A união final não pode conter duplicatas ou ponto vencido. Compare com um filtro simples da mesma regra de distância para conferir o conjunto de IDs. Faça a medição com partes estáticas e móveis separadas.

## Origem

[Autoria, proveniência e mudanças](SOURCE.md) · [Licença MIT](LICENSE.txt). Sem scripts embutidos; o caso é proposto e não foi executado no Studio.
