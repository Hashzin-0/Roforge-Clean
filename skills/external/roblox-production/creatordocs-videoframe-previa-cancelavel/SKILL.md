---
name: creatordocs-videoframe-previa-cancelavel
description: "Define um ciclo de carregamento e cancelamento para cards com VideoFrame, inclusive quando o jogador troca o vídeo antes de carregar."
---

# Prévia de vídeo cancelável em cards Roblox

## Quando usar

Um painel recicla cards e a prévia do item anterior começa a tocar no novo card, ou o indicador divide por zero antes da mídia chegar. Use com IDs de vídeo já autorizados para a experiência e um poster alternativo. Não envie vídeo, não obtenha credenciais nem publique mídia.

## Procedimento

1. Separe a identidade do item da identidade da tentativa de carregamento. Ao trocar de card, invalide a tentativa antiga, pause a reprodução e desconecte os ouvintes daquela tentativa. Mantenha poster e ação de fechar utilizáveis; um carregamento nunca deve bloquear navegação.
2. Associe o novo vídeo e observe `IsLoaded` e o evento `Loaded`. Proteja tanto a carga já concluída quando a interface liga o observador quanto o callback tardio: compare o item, a tentativa e a mídia selecionada antes de exibir ou iniciar. Se o prazo de espera definido para a interface expirar, volte ao poster e permita nova tentativa; isso não comprova que o arquivo é inválido.
3. Só calcule progresso quando `TimeLength` for positivo. Para continuar o mesmo item após uma pausa, preserve `TimePosition`; para oferecer replay deliberado do início, redefina a posição antes de reproduzir. Diferencie `Ended` de uma pausa ou de um ciclo em modo repetido.
4. No fechamento, invalide callbacks mesmo quando ainda não houve frame visível, interrompa o áudio e devolva o controle ao card. Registre transições de estado e evidência visual sem expor dados pessoais ou URLs privadas.

## Caso de verificação proposto

Selecione A, depois B antes de A carregar. Entregue um quadro com a ordem dos eventos: A termina de carregar atrasado e deve ser ignorado; só B pode assumir a prévia. Feche durante B, reabra e compare as ações explícitas de continuar e de reiniciar. Se não houver mídia autorizada para a experiência, use um roteiro simulado e marque a renderização do Studio como não verificada.

## Origem e escopo

Consulte [fontes e mudanças](SOURCE.md) e a [licença](LICENSE.txt). Procedimento documental, sem ferramenta, instalação ou permissão de execução. O caso é proposto para verificação pelo desenvolvedor, não um resultado de Studio.
