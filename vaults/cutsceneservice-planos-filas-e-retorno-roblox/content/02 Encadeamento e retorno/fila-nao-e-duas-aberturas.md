# Encadear dois planos sem devolver a câmera no meio

Num evento de temporada, um plano mostra os portões e o seguinte revela a mesa de prêmios. A documentação de CutsceneService distingue reproduzir trechos isoladamente de montar uma fila. Uma fila tem estados próprios de reprodução e permite controlar a sequência como unidade. Para o desenho da cena, convém separar uma emenda entre planos de uma devolução da câmera à jogabilidade.

No roteiro anote: último quadro visível do trecho A, primeiro quadro visível do B e condição de término da cena inteira. Se a UI ou a câmera do jogador piscam entre A e B, diagnostique primeiro se cada trecho foi tratado como uma cena com encerramento próprio. Alterar o easing não corrige uma restauração que acontece no momento errado.

Compare três observações: sequência normal A→B, cancelamento antes da emenda e cancelamento logo depois de B começar. Em cada caso marque quem fica dono da câmera, qual HUD aparece e qual entrada volta a funcionar. Isso não afirma que todos os ramos do módulo se comportam exatamente da mesma forma; são critérios para a integração do seu projeto Roblox.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Vaschex e colaboradores de CutsceneService**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 059a60d14](https://github.com/bstummer/CutsceneService/blob/059a60d14913ae40e449930df1fe8140423394c9/README.md); seções de referência: Queues; Advanced Tips & Tricks / PreviousCameraType and PreviousCoreGuis. [Licença da fonte e desta edição: MIT](https://github.com/bstummer/CutsceneService/blob/059a60d14913ae40e449930df1fe8140423394c9/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
