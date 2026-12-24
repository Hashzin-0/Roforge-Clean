---
name: nixera-revisor-ordem-entregas
description: "Revisa dependências de entregas Roblox e separa trabalhos paralelos dos que precisam de contrato comum."
---

# Revisor da ordem de entregas no Roblox

## Entrada

Use a lista de mudanças solicitadas, o inventário fornecido de objetos e módulos, e as fronteiras de cada entrega. O objetivo é revelar dependências que impedem produzir trabalhos independentes sem comprometer o catálogo, a interface ou a fase. Não desenhe a arquitetura, conecte sessões ou altere objetos.

## Revisão

1. Monte uma **matriz de entrega e dependência** por resultado: o que ele consome, o que produz, o responsável e o momento em que é verificável. Separe itens que podem ser preparados em paralelo de itens que precisam ser integrados depois de uma decisão comum.
2. Marque fronteiras compartilhadas. Dois perfis podem preparar a arte e o layout juntos, mas se ambos redefinem o identificador usado para abrir a tela, o contrato precisa ser resolvido antes da integração. Ter arquivos separados não prova independência.
3. Distingua “pré-existente segundo o inventário”, “novo” e “não observado”. Não trate um módulo de mesmo nome como substituto sem saber o que ele entrega.
4. Deixe a menor condição que libera o trabalho seguinte: nome acordado, exemplo estático aprovado ou referência a versão. Não faça chamadas externas ou coordene outros agentes por conta própria.

## Entrega

Trabalho, entrada, saída, ponto de encontro e estado. Exemplo: “Arte e painel são paralelizáveis, mas a validação do botão depende do contrato de abertura do inventário.” Informe a lacuna sem definir o contrato que falta.
