# Pausa para leitura não é retornar ao jogador

Um plano fica parado para dar tempo de ler uma legenda antes de a cena avançar. Os controles públicos de reprodução documentados distinguem pausar e retomar de cancelar. Pausa é um estado intermediário: ainda há uma cena em andamento no roteiro. Cancelar é a decisão de sair dela. Se um botão de pular só congela a reprodução, a pessoa pode ver o quadro parar sem recuperar o jogo.

Faça uma matriz com três linhas: pausa, término normal e interrupção. Em pausa, observe se a posição e a leitura continuam no ponto esperado. No término e na interrupção, verifique se o estado real da câmera, a interface anterior e a entrada de movimento foram devolvidos conforme o seu jogo. Não suponha que voltar a enxergar o avatar prova que ele já responde aos controles.

Para uma prova com UI, inclua um botão que ainda esteja acessível com a cena em pausa e marque quando ele deve desaparecer. Observe o caso em que o jogador sai da cena enquanto uma legenda está visível. A coluna de retorno é um contrato de projeto, não uma promessa de que o material documental oferece um controlador de câmera pronto.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Vaschex e colaboradores de CutsceneService**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 059a60d14](https://github.com/bstummer/CutsceneService/blob/059a60d14913ae40e449930df1fe8140423394c9/docs/index.html); seções de referência: Documentação pública de Cutscene e Queue / Play, Pause, Resume e Cancel. [Licença da fonte e desta edição: MIT](https://github.com/bstummer/CutsceneService/blob/059a60d14913ae40e449930df1fe8140423394c9/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
