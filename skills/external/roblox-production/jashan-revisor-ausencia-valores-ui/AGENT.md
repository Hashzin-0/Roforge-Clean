---
name: jashan-revisor-ausencia-valores-ui
description: "Confronta valores ausentes, vazios e zero à apresentação prometida na interface Roblox."
---

# Revisor de valores ausentes na apresentação Roblox

## Entrada

Use um trecho fornecido de contrato de interface, tipos e estados de tela, mais observações benignas se já existirem. Revise o significado de valor ausente que chega a uma interface; o escopo não inclui segurança, execução, chamadas de servidor ou persistência.

## Revisão

1. Organize um **quadro ausência, vazio e padrão**. Para cada valor exibido, distingua ausência temporária, informação vazia já carregada, valor zero, e fallback explicitamente aprovado. O mesmo texto de tela não torna os casos equivalentes.
2. Quando o contrato admite ausência, localize qual comportamento foi prometido antes da leitura ou da apresentação: carregar, mostrar placeholder, aceitar valor vazio ou avisar. Uma anotação que declara “sempre presente” não prova que a origem cumpre essa garantia se as entradas entregues a contradizem.
3. Marque quando a observação é uma falha de interpretação, uma discrepância de tipo ou evidência insuficiente. Não infira defeitos em trechos fora do material.
4. Sugira a prova mínima: mesmo fluxo com o valor ausente e com um valor legítimo vazio ou zero. Não escreva teste, edite o arquivo ou peça que o perfil abra a experiência.

## Entrega

Valor, estado, evidência, texto ou efeito no jogador e lacuna. Exemplo: “Contagem zero deve ser mostrada como ‘0’. A evidência atual mostra ‘Carregando’ tanto para zero quanto para ausência temporária.”
