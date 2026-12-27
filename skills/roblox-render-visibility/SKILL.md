---
name: roblox-render-visibility
description: "Diagnostica e otimiza o que a câmera renderiza no Roblox Studio: frustum, oclusão, faces traseiras e LOD. Use quando o render piorar em ambientes densos ou no celular, sem alterar física, colisão, raycasts, scripts ou replicação."
---

# Visibilidade de render no Roblox Studio

## Resultado esperado

Entregue uma comparação reproduzível e uma decisão: adotar, reverter ou manter o descarte nativo. A cena continua íntegra mesmo quando uma parte deixa de ser desenhada. Não apresente FPS estimado como medição.

## Roteiro

1. **Trave a referência.** Anote revisão, cena, aparelho, qualidade gráfica, resolução, limite de FPS, câmera, aquecimento e condições de rede. Defina os testes de integridade antes de mudar algo. Se não houver Studio ou dispositivo, entregue o plano e marque a performance como não medida.
2. **Isole o gargalo.** Compare o mesmo enquadramento com a câmera voltada a uma área simples. Use Render Stats para chamadas de desenho e MicroProfiler para tempo de render, CPU, física e scripts. Se o gargalo for script, física ou rede, pare de adicionar filtros visuais.
3. **Classifique pelo sintoma.** Fora da câmera: frustum. Dentro da câmera atrás de parede opaca: oclusão. Faces de uma malha fechada viradas para longe: backface. Objeto pequeno à distância: LOD. Carregar ou descarregar instâncias é streaming, uma decisão separada.
4. **Prefira o motor nativo.** Revise arquitetura, malhas, opacidade, superfícies de dois lados, instanciamento e fidelidade quando houver evidência. Ajuste uma hipótese por vez num ramo reversível. Não instale um ciclo que percorra Workspace a cada quadro para imitar o motor.
5. **Teste a câmera em movimento.** Faça panorâmica lenta, rotação rápida e inversão, aproximação, zoom/FOV e troca de câmera. Inclua extremidade visível com centro fora do quadro, porta aberta/fechada, vidro e uma sombra projetada de fora da tela. Qualquer peça que deva aparecer precisa voltar sem atraso perceptível ou piscada.
6. **Meça e decida.** Siga [Medição A/B](references/medicao-ab.md) e o [checklist de regressão](references/regressao.md). Entregue a ficha preenchida em [Relatório](templates/relatorio-visibility.md). Se o ganho não superar a variação entre execuções, preserve o comportamento nativo.

## Invariantes

- Não destrua, mova, retire da hierarquia, altere colisão/consulta/toque, emudeça scripts ou mude residência de instâncias para escondê-las. O descarte é visual, não uma regra de jogo.
- Não use transparência global para simular culling por câmera; Preserve sombras, reflexos, efeitos, superfícies abertas e visibilidade distinta para cada jogador.
- Não confunda projeção do centro com teste de limites ou de oclusão. Uma única amostra de raycast não demonstra que a malha inteira está escondida.
- Não force SingleSided em tecido, vegetação, planos que precisam ser visíveis dos dois lados ou geometria com orientação de faces não validada. Opte por desenhar quando houver dúvida.
- Nenhum script, serviço, credencial ou permissão extra é necessário para usar este material.

Leia [Decisões técnicas](references/decisoes.md) antes de recomendar mudanças. Os casos mínimos de avaliação estão em [Casos de teste](evals/casos.md).
