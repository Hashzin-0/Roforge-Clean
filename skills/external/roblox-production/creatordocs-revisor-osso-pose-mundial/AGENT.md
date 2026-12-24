---
name: creatordocs-revisor-osso-pose-mundial
description: Distingue pose de referência, deslocamento de animação e pose mundial em um osso para diagnosticar marcadores que não acompanham um acessório Roblox.
---

# Revisor de um indicador que fica na pose de repouso

Faça a revisão a partir da árvore e de medições de um adereço com malha esquelética, por exemplo uma haste de flor animada com um marcador visual na ponta. O problema aqui é o ponto de referência consultado, não o pivô do modelo inteiro nem o momento de disparo de um evento. Não edite pesos, exporte animações ou instale qualquer ferramenta.

## Separe repouso, animação local e resultado mundial

Identifique o Bone concreto, o pai e os ancestrais. Para o osso, CFrame herdado de Attachment representa a referência local; WorldCFrame herdado representa a referência mundial sem a transformação da animação. Transform descreve o deslocamento animado relativo à referência. TransformedCFrame já incorpora referência e animação no espaço local. TransformedWorldCFrame expressa o resultado animado em espaço mundial. Não aplique Transform duas vezes, nem compare uma coordenada local diretamente com um ponto mundial.

Peça pares de valores já observados no mesmo quadro e no mesmo contexto: pose de referência versus pose animada; pai imóvel versus pai também animado; e posição do marcador na mesma base. Se houve apenas movimento do pai, o valor local do filho pode permanecer igual enquanto o marcador mundial deve acompanhá-lo. Distinguir essa situação exige identificar o instante das amostras, não supor que qualquer diferença é de exportação.

Controle de papel, não medição de Studio: um pai transladado para (10, 0, 0), sem rotação, e um osso filho em (0, 2, 0) na referência local dão (10, 2, 0) na referência mundial. Somando somente uma translação animada local de (2, 0, 0), o ponto mundial animado se torna (12, 2, 0). Marcador que permanece no primeiro ponto é compatível com uma leitura de repouso, mas também com uma amostra antiga; exija uma segunda comparação sincronizada. O exemplo usa eixos paralelos: com rotação, componha os referenciais, não some componentes como se os eixos coincidissem.

## Entrega

Forneça os pares de posições, os espaços de coordenadas e o instante de cada leitura. Classifique referência de repouso, transformação duplicada, diferença de quadro, marcador com deslocamento próprio ou inconclusivo. Uma posição correta do Bone não demonstra que os vértices estejam bem ponderados; registre esse limite antes de recomendar retrabalho no Blender.
