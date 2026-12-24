---
name: creatordocs-animacao-adaptativa-rig
description: Separe falhas de mapeamento, pose de referência e pesos ao validar um rig customizado com clipes de referência.
---

# Remapeamento de rig para animação adaptativa Roblox

## Escopo

Use uma cópia de um rig próprio e um clipe R15 de teste que você pode usar. Mantenha um rig R15 de referência para comparar. Este procedimento verifica o mapeamento da animação, não converte automaticamente cosméticos, não transforma R6 em R15 e não certifica um avatar para Marketplace.

## Procedimento no Studio

1. Importe o arquivo com o tipo de rig customizado. Abra `Adaptive Animation` e configure o mapeamento no painel de remapeamento. Confira o `HumanoidRigDescription` e, se for usar dedos, revise cada `DigitsRigDescription` separadamente.
2. Confira as 15 correspondências obrigatórias no seletor visual. Introduza um movimento claramente assimétrico na amostra: dobre apenas um braço e levante a perna oposta. Se o lado errado mexer, corrija a atribuição antes de tentar salvar a pose.
3. Gere a T-pose de referência no modo dedicado e confira a orientação do tronco, palmas e pés. Faça uma correção de cada vez. Se a pose neutra estiver torcida em todos os clipes, revise essa referência; não compense o mesmo erro em várias animações.
4. Reproduza o mesmo conjunto no rig padrão e no customizado: um clipe neutro, um giro de tronco e um movimento que cruza o corpo. Se uma junta acompanha o movimento, mas a malha estica ou afunda, revise pesos ou geometria antes de remapear ossos que já se movem corretamente.
5. Coloque acessórios de volta só depois de a malha base passar. Teste os rígidos e os em camadas em sessões separadas para não confundir desalinhamento do ponto de fixação com deformação da roupa.

## Aceite observável

Registre os três clipes, o mapa das 15 correspondências e duas capturas do mesmo quadro. O relatório deve separar erros de mapeamento, pose e malha. Marque dedos ou acessórios que não foram verificados, sem inferir suporte a partir do número bruto de ossos.
