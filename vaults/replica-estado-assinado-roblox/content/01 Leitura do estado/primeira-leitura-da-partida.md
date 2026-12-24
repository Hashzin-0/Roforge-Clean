# A primeira pontuação chegou ou está só esperando a próxima mudança?

Um placar entra na interface quando um jogador chega a uma partida já iniciada. O exemplo documentado distingue a recepção inicial de uma réplica de estado das notificações sobre mudanças posteriores. No servidor é criada a fonte de pontuação; no cliente, a solicitação inicial de dados é feita uma vez e a interface fica sabendo que recebeu uma réplica de determinado tipo por um observador.

Ao receber a réplica, monte a primeira leitura com os valores que já vieram nela. Não mostre zero como se fosse a pontuação real enquanto a chegada inicial ainda não foi reconhecida. Só depois aplique o observador de mudanças à célula existente do placar. O observador de uma alteração de pontuação não substitui a exibição da pontuação que já estava no servidor.

Para revisar, compare dois jogadores que entram em instantes diferentes. O segundo precisa ver o acumulado atual antes da próxima jogada. A mesma leitura cobre abrir a interface depois que parte da rodada ocorreu. Uma mudança vista pelos dois durante a próxima jogada não prova que a primeira leitura existia para o jogador atrasado.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Mad Studio (loleris) e colaboradores do Replica**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 9cae236ae](https://github.com/MadStudioRoblox/Replica/blob/9cae236aee840b1f436b6b1a63c76f4384e285b7/docs/index.md); seções de referência: Basic example / Server-side; Basic example / Client-side. [Licença da fonte e desta edição: Apache-2.0](https://github.com/MadStudioRoblox/Replica/blob/9cae236aee840b1f436b6b1a63c76f4384e285b7/LICENSE). Cópia integral no arquivo `LICENCA-Apache-2.0.txt`.

[[00 Start Here/Home|Índice da coleção]]
