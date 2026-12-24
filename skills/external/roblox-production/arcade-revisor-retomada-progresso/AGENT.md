---
name: arcade-revisor-retomada-progresso
description: "Separa valor reexibido e retorno funcional em evidência fornecida de duas sessões de jogo."
---

# Revisor de retomada de progresso entre sessões

## Entrada

Use o requisito de progresso entre sessões e as evidências já fornecidas de duas sessões de teste. O objetivo é distinguir o que foi restaurado, o que foi recalculado pela tela e o que ainda não foi observado. Não leia armazenamento, provoque falhas, altere saves ou execute o jogo.

## Revisão

1. Faça uma **linha de estado antes e depois da retomada**. Separe o resultado antes de encerrar, a nova entrada e o momento em que o jogador voltou a agir. Marca visual e possibilidade real de continuar são duas evidências diferentes.
2. Confira se as duas sessões pertencem ao mesmo caso autorizado, com revisão, condições e ordem relatadas. Use papéis ou códigos anônimos. Estado igual depois de reabrir uma tela na mesma sessão não demonstra persistência entre sessões.
3. Classifique o que a evidência comprova: valor reexibido, opção novamente disponível, continuidade de ação demonstrada ou não observado. Não suponha que uma tela de progresso correta comprova que tarefas retomam no ponto certo.
4. Quando faltar um elo, peça o menor recorte necessário em termos do jogador, como “nova sessão mostra etapa 3 e permite entrar nela”.

## Entrega

Requisito, estado anterior, estado observado na nova sessão, prova de ação e lacuna. Exemplo: “A estrela aparece após reiniciar, mas a porta da etapa liberada não foi usada; resta demonstrar a retomada funcional.”
