---
name: jest-roblox-assertiva-assincrona-comprovada
description: "Faça o Jest Roblox aguardar sucesso ou rejeição e prove que a asserção foi executada ao testar um resultado assíncrono de jogo."
---

# Impedir que um teste assíncrono passe sem verificar a entrega

## Quando usar

O teste de prévia da recompensa está verde mesmo quando a promessa nunca devolve um resultado. A asserção existe, mas está dentro de um callback que o teste não esperou.

## Procedimento

1. Dê um contrato observável ao cenário: a operação aceita retorna o ID esperado; a operação recusada conclui pelo caminho de erro e não entrega o item. Separar os dois testes ajuda a atribuir a falha sem esconder a rejeição.
2. Devolva a promessa ao runner, ou aguarde o método assíncrono pelas convenções do projeto. Se a interação só expõe callback, use o sinal de conclusão do teste e reporte erros pelo mesmo caminho, sem combinar mecanismos incompatíveis.
3. Use `expect.assertions` com uma contagem intencional quando as asserções vivem numa ramificação condicional. Para testar rejeição, não deixe “resolveu sem erro” virar simplesmente “pulou a asserção”. Também não engula falha da expectativa dentro de captura genérica.
4. Inclua um controle de falsificação: mude a resposta do colaborador de teste para o contrário e confirme que o cenário realmente falharia. Esse controle é local e sobre fixtures; não chama compras, teleporte, armazenamento ou qualquer serviço real.

## Caso de verificação proposto

Modele uma promessa atrasada de recompensa com três resultados controlados: ID esperado, rejeição esperada e sucesso indevido num caso que deveria ser rejeição. Confira o caso correto, a espera pela conclusão e a falha do sucesso indevido. Um teste sem nenhuma expectativa efetiva não pode ser apresentado como prova.

## Origem

[Referências, autoria e alterações](SOURCE.md) · [Licença MIT](LICENSE.txt). Guia documental sem exemplos executáveis. O teste de jogo é proposto, não executado no Roblox Studio.
