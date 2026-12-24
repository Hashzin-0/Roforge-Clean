---
name: jest-roblox-snapshot-estilo-efetivo
description: "Diferencie propriedades cruas, valores de estilo e cobertura visual ao revisar snapshots Roblox de um painel temático."
---

# Auditar valores de tema que o jogador realmente recebe

## Quando usar

O painel passou de tema claro para escuro. A captura do teste continua igual porque registra apenas o valor escrito na instância, não o que vem do tema. Em outro teste, uma mudança esperada de tema dispara centenas de linhas de diferença sem explicar a decisão.

## Procedimento

1. Determine o que a asserção deve cobrir: propriedade crua, valor resolvido pelo estilo ou aparência produzida pelo motor. Use snapshots pequenos de componentes para os dois primeiros; uma comparação de pixels ou sessão no Studio é evidência separada.
2. Na revisão fixada, o serializador de instâncias pode usar `useStyledProperties` para consultar `GetStyled`. Confira se a instância está em um contexto em que os estilos já se aplicam e se o serializador correto foi usado. Antes de comparar, escolha uma instância sem estilo e outra com estilo deliberadamente diferente.
3. Fixe tema, estado interativo, escala e idioma do caso. Verifique explicitamente uma propriedade significativa para a troca, além do diff serializado. Se o snapshot não inclui a propriedade crítica, um teste de texto verde não demonstra que o tema mudou.
4. Atualize uma referência somente após revisar a diferença esperada. Não aceite em massa todas as mudanças nem use a captura serializada para concluir sobre clipping, contraste visível ou foco sem uma verificação de interface apropriada.

## Caso de verificação proposto

Use um botão com cor crua cinza e uma regra de tema que muda a cor resolvida; repita em tema claro, escuro e sem folha conectada. O teste deve distinguir os resultados ou explicar por que está capturando só a propriedade crua. Preserve pelo menos uma comparação de funcionamento nativo para verificar a aparência.

## Origem

[Referências, autoria e alterações](SOURCE.md) · [Licença MIT](LICENSE.txt). Guia documental sem exemplos executáveis. O teste de jogo é proposto, não executado no Roblox Studio.
