---
name: nevermore-camera-cinematografica-retorno
description: "Use a pilha de câmera Nevermore para abrir, interromper e desmontar uma cena Roblox sem restaurar uma pose ou um efeito obsoleto."
---

# Devolver a câmera de uma cena temporária sem salto

## Quando usar

Um memorial abre uma tomada curta ao chegar perto da placa. Se o jogador sai ou abre um segundo memorial durante a volta, a câmera pula para o que existia cinco segundos antes ou deixa o controle padrão preso. Este guia pressupõe que a experiência já usa a pilha de câmera Nevermore.

## Procedimento

1. Descreva a câmera permanente e o efeito de cada tomada separadamente. A volta deve usar a câmera que está abaixo do efeito na pilha, não um `CFrame` salvo na primeira abertura. O `CameraStateTweener` expõe `GetCameraBelow`; isso ajuda a diferenciar “destino da volta” de “última pose mostrada”.
2. Associe a camada à sessão da tomada. Ao abrir outra, invalide a solicitação de fechamento anterior antes de associar a nova camada. Se o efeito de uma tomada antiga ainda estiver terminando, ele não deve remover a camada ou restaurar as configurações da nova.
3. Diferencie pedido de ocultar, conclusão da transição e desmontagem do efeito. A revisão da fonte recomenda a interface `PromiseHide` de TransitionModel em vez do atalho obsoleto `Finish`; em qualquer caso, trate interrupção e libere o efeito que pertence à sessão abandonada. Não trate o fechamento como uma espera fixa.
4. Se o projeto também altera `Workspace.CurrentCamera` fora da pilha, primeiro trace quem escreve cada quadro. Um controlador nativo em modo `Scriptable` e o controlador da pilha não devem disputar o resultado da mesma sessão.

## Caso de verificação proposto

Abra uma cena, mude a posição do personagem subjacente, feche-a, reabra no meio da volta e feche novamente. A câmera retorna à visão corrente do jogador, sem pose velha e sem camada órfã. Repita com a remoção do alvo antes do fim e registre qual camada foi descartada.

## Origem

[Autoria, proveniência e mudanças](SOURCE.md) · [Licença MIT](LICENSE.txt). Sem scripts embutidos; o caso é proposto e não foi executado no Studio.
