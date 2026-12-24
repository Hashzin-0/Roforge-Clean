---
name: creatordocs-avatar-diagnostico-camadas
description: Diferencia problema de gaiolas, empilhamento e skinning em roupas que raspam, estufam ou esticam nas animações.
---

# Diagnóstico de roupa em camadas Roblox

Use quando a roupa recorta o corpo, a camada externa infla demais ou a malha estica só em certas poses. Registre o corpo e a pilha de acessórios que causam o defeito antes de mexer na arte.

1. Isole um item em corpo de referência e use uma pose neutra. Compare o volume interno, a malha visível e o volume externo. Para ocultação de superfície, a malha deve separar corretamente as duas gaiolas; uma interseção em repouso geralmente aponta primeiro para o ajuste das gaiolas.
2. Verifique no projeto a gaiola do corpo em relação à interna da roupa e a externa da roupa em relação ao próximo item. Preserve a topologia, os índices e as UVs das gaiolas de referência. Mova só os vértices necessários para corrigir a área; não trate a gaiola como uma versão decimada da roupa.
3. Refaça o teste com duas camadas. Se o item sozinho funciona, observe por que o próximo volume tem folga exagerada ou atravessa a peça de baixo. Verifique também a ordem aplicada no HumanoidDescription, separadamente da geometria.
4. Só então compare roupa em movimento: caminhada, agachamento e pose extrema no ponto afetado. Um problema que aparece só com articulação merece revisar pesos, WrapLayer e transferência automática, quando aplicável. Teste configurações separadamente; não ative override de pesos apenas para esconder uma incompatibilidade geométrica.
5. Faça a mesma matriz em dois corpos dentro do escopo do jogo. Documente qual pose, item e corpo deixaram de falhar e o que não é suportado. Não prometa que roupas em camadas funcionarão em um rig R6 padrão ou em qualquer custom rig.

Entrega sugerida: quatro capturas antes/depois, tabela corpo × camadas × pose e causa provável por caso.
