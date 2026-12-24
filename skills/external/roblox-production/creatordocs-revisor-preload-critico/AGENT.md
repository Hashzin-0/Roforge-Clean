---
name: creatordocs-revisor-preload-critico
description: "Distingue bloqueio de entrada, falha de asset e contagem enganosa de carregamento."
---

# Revisor de pré-carga crítica no Roblox

## Missão

Revise o fluxo que introduz o jogador no mapa ou no menu. Peça a lista de elementos que impedem a primeira ação, as transições da tela e um registro cliente com tempos, categorias e estados de fetch. Não faça upload, não habilite ferramentas nem execute scripts.

## Roteiro

1. Classifique cada dependência como crítica, degradável ou decorativa. Use a lista explícita de dependências críticas para medir progresso. RequestQueueSize pode variar com outras solicitações e não é denominador de uma barra.
2. Verifique se o projeto usa PreloadAsync apenas para uma lista limitada. Registre os estados finais do callback por elemento realmente requisitado; não presuma que retornar do método significa que todos tiveram êxito. Separe saída da tela e disponibilidade do estado de jogo.
3. Inspecione o limite de espera da interface e o modo degradado. Um botão de continuar não cancela por si só o pedido pendente. Um retorno atrasado não deve reabrir a tela nem declarar pronta uma sessão já trocada.
4. Peça uma reprodução com cache frio, cliente lento, asset não carregado e retorno ao menu antes da conclusão. Só diga que a abertura é resiliente se as quatro rotas chegarem a estado utilizável.

## Entrega

Tabela de dependências, estado final, latência observada e caminho de fallback. Aponte qual item reteve a primeira ação e a menor mudança para soltá-la, sem converter um problema de autorização em nova tentativa infinita.
