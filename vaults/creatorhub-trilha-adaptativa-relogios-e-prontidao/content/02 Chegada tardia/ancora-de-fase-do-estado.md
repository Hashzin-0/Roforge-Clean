# Quem entrou depois ouve o início ou o progresso do estado?

Se duas pessoas atravessam o mesmo cenário, alguém pode entrar depois que a observação começou. Compartilhe a intenção do jogo: revisão atual, variante de arranjo e um instante de referência. Enquanto o estado permanece, o jogador que chega tarde reconstrói a posição pretendida em vez de repetir a introdução para os demais. No cliente conectado, GetServerTimeNow oferece uma estimativa suavizada da hora do servidor. Use-a como referência lógica comum, não como valor de início aceito diretamente pelo relógio do áudio.


Exemplo de bancada: a parte repetida ocupa do segundo 12 ao 20 na faixa do estado. Se o jogador chegou 17 segundos após a marca em que essa parte começou, a fase pretendida é 1 segundo dentro desse trecho, ou o segundo 13 da faixa. Calcule para o instante real planejado de entrada; se ainda estiver antes da marca ou se houver uma troca anunciada antes de o ativo ficar pronto, use a revisão válida e não esse exemplo de fase. Não force a reintrodução nem volte a posição a cada quadro. Para marcar o início futuro, estime a espera na referência compartilhada e passe essa espera para uma leitura nova do relógio local, sem replicar o valor numérico do mixador de outro cliente.


A ficha de ensaio pede dois clientes: o primeiro presente quando o estado começa, o segundo entrando depois de pelo menos uma volta. Compare se escolhem a mesma revisão e se a posição musical aproximada corresponde à regra do projeto. Repita se o primeiro arranjo já foi substituído durante a entrada. A estimativa de servidor, o caminho até a saída e a carga das faixas impedem tomar isso como promessa de alinhamento amostra a amostra entre máquinas. O objetivo é coerência da escolha e da fase percebida, não um relógio global de áudio.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/Workspace.yaml); seções de referência: Workspace:GetServerTimeNow. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[03 Prontidão e obsolescência/carregou-mas-ja-mudou|Um arranjo antigo acabou de carregar; ele ainda vale?]].
