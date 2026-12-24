---
name: roblox-blender-controle-osso-mapeamento
description: "Rastreie controles Blender até a deformação ou as juntas de um rig Roblox confirmado, sem confundir nomes, controles visuais e ossos que exportam."
---

# Diagnosticar controles que não movem o rig Roblox

## Quando usar

Um controle se move no Blender, mas a malha ou a peça do personagem fica no lugar. Em outro caso, o Studio mostra movimento no membro errado apesar de os ossos terem nomes semelhantes. Este roteiro começa com uma cópia já autorizada do próprio rig; não busca nem ativa rigs externos.

## Procedimento

1. Anote a origem da cópia de trabalho e identifique `armature`, controles visíveis, estrutura de deformação ou partes articuladas do modelo. Rig de seis peças, rig de quinze peças e malha com skin não são formas intercambiáveis de inferir a exportação pelo nome.
2. Inspecione o caminho **controle movido → restrição avaliada → osso deformador ou junta → alteração visível**. Em um rig de peças, indique qual peça e junta recebem o movimento. Em uma malha skinned, confira que ela está de fato ligada à armature e reage à cadeia esperada. Um gizmo mexendo, sozinho, não prova nada sobre a última etapa.
3. Faça um deslocamento de diagnóstico pequeno e assimétrico em um único lado com o restante do corpo neutro, usando apenas a cópia de trabalho. Registre hierarquia e lado antes de corrigir vínculos. Se as duas mãos se mexem ou a mão oposta recebe a pose, não comece renomeando todos os ossos: descubra qual vínculo consome o controle incorreto.
4. Valide o sentido nos eixos frontal e lateral. Se não há origem verificável ou a hierarquia não coincide, classifique o rig como não validado. Não substitua por um boneco genérico só para obter resultado visual.

## Caso de verificação proposto

Eleve de leve a mão esquerda e depois dobre o cotovelo, sem alterar torso ou braço direito. Anote os dois pontos de controle que mudaram e quais deformações ou peças resultaram. Sucesso é a ligação comprovada nas duas vistas; ausência de mapa de origem torna o teste inconclusivo, não aprovado.

## Origem

[Histórico, direitos e exclusões](SOURCE.md) · [Licença MIT](LICENSE.txt). Caso de verificação proposto, não executado no Blender ou no Studio.
