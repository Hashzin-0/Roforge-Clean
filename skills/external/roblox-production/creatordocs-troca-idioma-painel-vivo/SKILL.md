---
name: creatordocs-troca-idioma-painel-vivo
description: "Atualiza texto programático e mídia por LocaleId, com fallback por chave e proteção contra resultados antigos."
---

# Troca de idioma com painel Roblox aberto

## Quando usar

O painel fica aberto enquanto a pessoa altera o idioma. O texto estático até muda sozinho, mas contador, imagens ou mensagens escritas por script continuam no idioma anterior. O objetivo é atualizar a apresentação sem recriar o painel, resetar o progresso ou disparar novamente o evento que originou a mensagem.

## Procedimento

1. Separe dados de jogo (quantidade, chave e parâmetros) do texto exibido. Use chaves estáveis e parâmetros nomeados no catálogo para que tradutores possam reordenar os termos. Não concatene pedaços da frase e não registre texto de jogador no catálogo de tradução.
2. Obtenha o Translator no cliente com a API que usa o jogador, tratando erro de obtenção e erro de formatação separadamente. Use um texto base legível ou o tradutor do idioma fonte como fallback da chave. Aquele erro não deve impedir que os outros campos apareçam. Não chame uma busca de Translator para cada frame.
3. Na montagem do painel, leia o idioma do Translator antes de formatar. Conecte a mudança de `LocaleId` desse Translator e reprocesse os campos derivados com os últimos dados do jogo. Desconecte no descarte. Se a obtenção ou outra parte da apresentação puder suspender, invalide a tentativa anterior por geração do painel e da renderização antes de aplicar o resultado.
4. Se o estado também muda por eventos de jogo, use a atualização mais recente dos dois: não aplique a quantidade de uma captura antiga ao terminar uma tradução atrasada. Atualize imagens ou áudio localizados só a partir de referências validadas, com fallback próprio; não reinicie uma cena ou repita som de recompensa só porque o idioma mudou.
5. Defina um único dono da tradução por campo. Confira se a tradução automática não voltou a tratar o texto que seu código já produziu. Mantenha o mesmo alvo selecionado e a mesma página quando couber; verifique texto mais longo e clipping com o idioma de destino.

## Caso de verificação proposto

Abra uma tela de missão com contador 3. Force a primeira obtenção do tradutor a demorar. Alterne para espanhol, atualize a contagem para 4 e volte ao português antes da conclusão anterior. Esperado: o contador permanece 4, um idioma efetivo por campo, fallback legível para chave ausente e nenhum segundo som de conclusão. Feche o painel durante outra tentativa e confirme que o retorno não toca a UI descartada. Registre em uma tabela idioma efetivo, chave, revisão do estado, geração da tela e resultado, sem nomes do jogador.
