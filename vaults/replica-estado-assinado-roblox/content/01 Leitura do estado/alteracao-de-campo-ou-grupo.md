# Por que a contagem mudou, mas o texto não?

Um HUD mostra pontuação e fase da partida. A revisão dá resultados diferentes quando o servidor muda um campo sozinho e quando substitui vários valores no mesmo agrupamento. Os comentários da API do Replica diferenciam o observador OnSet, para o caminho escrito por Set, do observador mais geral OnChange, que registra também operações como SetValues. O tipo de operação importa tanto quanto a posição no estado.

Os comentários indicam que os observadores são chamados após a modificação dos dados. Para uma interface que precisa recalcular o cabeçalho inteiro quando dois campos mudam juntos, verifique qual operação dispara a notificação observada. A assinatura usada para receber novo e antigo valor de um campo não serve por si só para interpretar um conjunto de vários campos.

Roteiro de revisão: preencha a interface com dados iniciais, execute uma alteração isolada e depois uma alteração agrupada. Anote em que operação a interface deixa de refletir os dados. Isso distingue uma assinatura incompleta de uma exceção de renderização. A nota resume a API pública comentada; não contém o código da biblioteca.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Mad Studio (loleris) e colaboradores do Replica**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 9cae236ae](https://github.com/MadStudioRoblox/Replica/blob/9cae236aee840b1f436b6b1a63c76f4384e285b7/src/ReplicatedStorage/ReplicaClient.luau); seções de referência: Comentário inicial / Methods / OnSet; Comentário inicial / Methods / OnChange. [Licença da fonte e desta edição: Apache-2.0](https://github.com/MadStudioRoblox/Replica/blob/9cae236aee840b1f436b6b1a63c76f4384e285b7/LICENSE). Cópia integral no arquivo `LICENCA-Apache-2.0.txt`.

[[00 Start Here/Home|Índice da coleção]]
