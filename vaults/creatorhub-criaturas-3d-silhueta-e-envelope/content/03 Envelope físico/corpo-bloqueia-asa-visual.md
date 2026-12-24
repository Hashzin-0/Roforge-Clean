# O que deve ocupar lugar físico sob a pele animada?

Defina a regra do cenário antes de mirar precisão: o tronco ocupa o caminho; ponta de asa e membrana são só visuais neste NPC de ambiente. Construa uma bancada com uma passagem pouco mais larga que a zona física pretendida do tronco. Na cópia de ensaio, desabilite CanCollide na malha que desenha a criatura e use partes simples para representar apenas o volume que realmente deve bloquear. Sob essa regra do protótipo, uma asa aberta não precisa impedir passagem. Movimentar um osso da pele não modifica a forma física de colisão; não use a captura de uma pose como prova de contato físico.


A documentação diferencia o volume de colisão de uma MeshPart do seu desenho e recomenda visualizar a forma de colisão no Studio. Compare em cópias distintas: com a malha visual colidindo e com o volume dedicado ocupando somente a região do tronco. As opções de CollisionFidelity oferecem aproximações diferentes, e uma aproximação mais cara não significa que a forma acompanhe a articulação da pele; evite escolher PreciseConvexDecomposition só para tentar entender uma silhueta grande.


| Situação de ensaio | Leitura visual proposta | Resultado físico esperado |
| --- | --- | --- |
| Andar pelo lado do tronco | O corpo ocupa parte da passagem | O trajeto fica bloqueada no volume definido |
| Cruzar apenas sob a ponta da asa dobrada | A asa encobre parte da vista | Não há bloqueio pela asa |
| Repetir com a asa aberta | A extremidade ocupa uma nova área na imagem | Mesmo resultado físico para o tronco nas duas poses |


Se o projeto realmente exigir contato na asa, trate essa regra como outra tarefa física e valide a geometria e o comportamento por separado. Não declare esse contato testado neste guia. As três linhas acima são resultados esperados para a bancada, não medições obtidas no Studio.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/workspace/collisions.md); seções de referência: Collision filtering; Mesh and solid model collisions. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[01 Leitura da silhueta/pose-dobrada-e-aberta|A criatura continua legível quando dobra asas e cauda?]].
