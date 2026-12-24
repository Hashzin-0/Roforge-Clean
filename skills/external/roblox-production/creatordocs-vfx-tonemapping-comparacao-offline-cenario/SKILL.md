---
name: creatordocs-vfx-tonemapping-comparacao-offline-cenario
description: "Capture uma régua de cor em duas versões de tonemapping e julgue legibilidade sem confundir exposição, LUT, material ou ordem de instâncias."
---

# Comparar a leitura de um cenário com tons Default e Retro

Uma oficina de madeira precisa de visual nostálgico, mas placas de instrução e limites de degrau ainda precisam ser legíveis. Antes de trocar materiais ou ajustar luz, compare a conversão tonal do Roblox em evidências que dá para ler offline.

1. Faça uma régua com uma placa clara, uma média, uma escura e três cores úteis ao cenário, incluindo a cor do aviso e da borda do degrau. No projeto de teste, congele câmera, sol, qualidade, materiais, exposição e efeitos auxiliares. Escolha ao menos um detalhe que deve permanecer visível em sombra e outro perto do brilho máximo.
2. Configure um único ColorGradingEffect em Lighting e compare **Default e Retro** mexendo apenas no TonemapperPreset. A referência descreve Retro como aproximação da aparência anterior a 2019, não emulação exata de um jogo antigo ou sistema de LUT arbitrária. Os ColorGradingEffect **não são empilhados**: só o mais recentemente acrescentado ao Lighting é aplicado. Não crie cópias esperando misturar presets.
3. Guarde PNGs com o mesmo enquadramento e o **mesmo aparelho**. Faça um quadro lado a lado offline, com rótulos ocultos na primeira leitura se quiser evitar preferência pelo nome do modo. Compare a régua, dois detalhes de jogo e uma grade de legibilidade. Se medir pixels, use as mesmas posições e trate o resultado como comparação dentro desta captura, não como medidas em espaço linear garantidas ou aprovação de contraste em todos os monitores.
4. Registre graus de leitura simples: detalhe distinto, confundido ou perdido; anote em qual zona (sombra/brilho) ocorreu. Repita numa condição de qualidade mais baixa sem trocar aqui a cor de base. Se a revisão do tom perde uma indicação indispensável, use texto, forma ou contraste material independente do preset. A aparência 3D não equivale a aplicar uma transformação às interfaces nativas.
5. Entregue configuração única de Lighting, as duas capturas e critérios de escolha. Só faça outra rodada com exposição ou material diferente depois de concluir o A/B. Não aceite a direção de arte por um único recorte chamativo.
