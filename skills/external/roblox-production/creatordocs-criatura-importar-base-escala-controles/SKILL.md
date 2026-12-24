---
name: creatordocs-criatura-importar-base-escala-controles
description: "Use dois comprimentos, referências de orientação e uma marca de chão para não confundir escala, reposicionamento e pivô na importação."
---

# Conferir apoio, escala e silhueta de uma criatura 3D no Roblox

Uma criatura original de asas dobradas deve repousar num pedestal de exposição. A cauda torna o centro visual assimétrico: se você rotacionar pelo centro do volume em vez do centro de apoio, ela desliza para fora. O objetivo é homologar um modelo que já existe, não modelar a criatura ou criar um rig.

1. Na cena de autoria, escolha uma **marca de apoio** no plano que toca as patas e outra marca indicando frente. Registre duas medidas que não dependam da própria marca: largura entre os apoios e comprimento entre duas saliências da mesma peça, por exemplo. Use uma régua ou cubo conhecido em separado na bancada; não conte essa peça como parte ou complemento do ativo. Fixe a pose de repouso e a distinção entre frente e verso.
2. Confira uma cópia no Importer, no projeto de teste autorizado. Observe Scale Unit, World Forward e World Up, e registre separadamente Insert Using Scene Position e Set Pivot to Scene Origin. Manter a posição de cena não escolhe onde o modelo gira. Para o piloto local, verifique a opção **Upload to Roblox** desabilitada antes de qualquer importação de teste; se só puder comprovar pela prévia, reporte prévia, não importação. Não envie arquivos a serviços sem autorização.
3. Caso hipotético: larguras de 4 e 6 na régua do alvo dão 8 e 12 depois da importação. Os dois fatores são 2, compatíveis com **escala uniforme** incorreta. Se passam a 8 e 9, os fatores são 2 e 1,5: não aceite escolher uma escala única para esconder a diferença. Confira eixos medidos, mesma geometria de referência, transformações da autoria e unidade escolhida antes de propor a correção.
4. Coloque o pivô na marca aprovada, não na caixa inteira. O Reset centraliza a caixa e pode ser inadequado quando a cauda a estende. Gire 90° em torno da vertical e confirme que o centro de apoio permanece sobre a mesma marca e que frente e plano do chão continuam definidos. Em criaturas que se apoiam de maneira irregular, use os contatos definidos pelo artista; não imponha que toda a silhueta fique acima de um plano arbitrário.
5. Guarde duas capturas na distância útil, frente oblíqua e lado, com luz e qualidade estáveis, mais uma vista da marca no chão. Se a silhueta se confunde com a base na distância do jogo, anote como problema de leitura, não como prova de que a importação deslocou o pivô. Entregue medidas antes/depois, orientação, apoio e a diferença visual separadamente. Sem executar animação ou publicar modelo nesta verificação.
