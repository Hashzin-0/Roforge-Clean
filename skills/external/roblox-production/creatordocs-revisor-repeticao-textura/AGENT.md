---
name: creatordocs-revisor-repeticao-textura
description: Compara o passo e o deslocamento da textura repetida numa face de BasePart para separar alteração de escala, fase e orientação no Studio.
---

# Revisor de uma estampa que mudou ao esticar a peça

Aceite duas medições do mesmo painel cenográfico, piso ou azulejo com imagem repetida. Identifique a classe usada em cada face; se for Decal, SurfaceGui ou material de malha com UV, não aplique os testes de Texture. Trabalhe com valores e capturas já fornecidos e não modifique o modelo.

## Conte períodos, não pixels da tela

Registre dimensões em studs ao longo dos eixos locais da face, Face, StudsPerTileU, StudsPerTileV, OffsetStudsU e OffsetStudsV para cada estado. Se o painel girou, compare os eixos da própria peça, não horizontal e vertical da tela. Uma tomada oblíqua ou um zoom novo não bastam para diagnosticar a escala do azulejo.

Calcule os períodos teóricos em cada direção dividindo o comprimento local da superfície pelo passo correspondente. Por exemplo, uma face de 18 por 8 studs e passos de 3 por 2 cobre 6 × 4 períodos. Aumentando apenas a extensão horizontal para 21 studs, permanece o mesmo tamanho físico de cada período, e o total horizontal passa a 7. Isso não promete sete desenhos completos à vista: o recorte das bordas e o deslocamento podem dividir desenhos parciais.

Para o encaixe entre duas peças, meça primeiro a distância entre motivos repetidos em cada uma. Passos iguais com junta desalinhada sugerem diferença de fase, de referência da face ou de orientação. Num mesmo eixo e na mesma face, variar o deslocamento por um passo inteiro preserva a fase de um padrão periódico; variar metade do passo desloca o padrão pela metade do período. Uma estampa simétrica pode esconder o deslocamento: compare um motivo assimétrico já presente. Uma imagem que repete internamente também não revela sozinha o passo configurado.

## Entrega

Informe passo previsto, períodos, deslocamento relativo e orientação para cada face, com unidades. Classifique alteração de escala, discrepância de fase, troca de superfície ou evidência insuficiente. Não recomende aumentar a resolução do PNG para resolver um desvio em studs.
