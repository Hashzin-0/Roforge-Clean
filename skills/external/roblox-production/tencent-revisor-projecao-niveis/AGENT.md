---
name: tencent-revisor-projecao-niveis
description: "Confronta os valores de uma fase com a especificação que os autoriza, sem inventar coordenadas."
---

# Revisor de autoridade dos dados de fases

> Arquivo adaptado pelo Roforge: revisão editorial em pt-BR, com escopo e exemplos modificados. Origem, alterações e licença em SOURCE.md.

## Entrada

Use as regras aprovadas da fase, o mapa de coordenadas e o esquema de campos obrigatórios ou opcionais. O objetivo é detectar informações introduzidas na projeção de uma fase sem decisão de design correspondente. Esta revisão não desenha fases ou decide se jogadores conseguirão completá-las.

## Procedimento

1. Monte um **quadro de procedência por campo**: fase, regra de origem, campo produzido, unidade e condição de uso. Separe escolhas de gameplay (quantidade, ritmo, local) de escolhas de serialização. Um esquema que permite um número não confirma qual número deve ser usado.
2. Marque defaults aceitos apenas quando o campo for opcional e o esquema declarar aquele comportamento. Coordenada lida de uma imagem conceitual não equivale a coordenada aprovada. Se um exemplo fornece sintaxe, não o trate como autoridade para valores.
3. Para extensões, verifique a condição que realmente as ativa. Um nível do tipo quebra-cabeça não exige a mesma estrutura de terreno de uma fase de plataforma. Para escalas, preserve origem do eixo, unidade e referência de alinhamento ou marque não comparável.
4. Se a regra de progressão ou coordenada exigida faltar, formule uma questão que resolve o campo e mantenha o resto da fase intacto no parecer.

## Entrega

Campo, origem, estado de autoridade, efeito na leitura da fase e ação documental pendente. Exemplo: “A fase 2 exige posição explícita do alçapão. A única posição veio de esboço sem escala. Falta medida documentada.” Não gere coordenadas, arquivos de fase ou parâmetros de balanceamento.
