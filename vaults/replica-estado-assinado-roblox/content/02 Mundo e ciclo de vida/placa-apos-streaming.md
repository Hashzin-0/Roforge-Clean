# A placa voltou ao campo de visão: é a mesma leitura?

Num mapa extenso, a placa de um posto deve mostrar o palco da missão apenas enquanto o jogador observa aquele posto. A documentação de Replica distingue a inscrição de todos da inscrição seletiva e explica o vínculo de uma réplica a um objeto. Nesse vínculo, a entrada do objeto por streaming permite que o cliente observe seu estado; a saída encerra a cópia para aquele observador. Isso não significa apagar o posto nem reiniciar a missão no servidor.

Há duas decisões diferentes. Uma determina quais jogadores recebem estado. Outra determina por quanto tempo a interface local monta uma apresentação para o objeto que está presente. Para uma placa que só faz sentido junto ao cenário, trate a volta da instância como uma nova montagem da apresentação. Não reaproveite por suposição referências ou escutas criadas na aparição anterior.

Para revisar a cena, registre uma ida e uma volta a uma região distante. Ao sair, a apresentação antiga deve deixar de responder. Ao voltar, deve aparecer o estado atual e apenas uma apresentação. Repita com outra pessoa na área para distinguir uma transição local do ciclo da missão compartilhada.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Mad Studio (loleris) e colaboradores do Replica**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 9cae236ae](https://github.com/MadStudioRoblox/Replica/blob/9cae236aee840b1f436b6b1a63c76f4384e285b7/src/ServerScriptService/ReplicaServer.luau); seções de referência: Comentário inicial / BindToInstance; Comentário inicial / Replicate, Subscribe e Unsubscribe. [Licença da fonte e desta edição: Apache-2.0](https://github.com/MadStudioRoblox/Replica/blob/9cae236aee840b1f436b6b1a63c76f4384e285b7/LICENSE). Cópia integral no arquivo `LICENCA-Apache-2.0.txt`.

[[00 Start Here/Home|Índice da coleção]]
