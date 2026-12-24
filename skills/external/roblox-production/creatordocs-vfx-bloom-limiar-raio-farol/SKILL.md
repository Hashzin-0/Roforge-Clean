---
name: creatordocs-vfx-bloom-limiar-raio-farol
description: "Escolha o que brilha, quanto brilha e qual é o raio do halo sem estourar o ambiente nem depender do Bloom para comunicar estado."
---

# Criar halo seletivo para um farol cenográfico no Roblox

O farol de um porto deve ganhar um halo sem fazer as janelas do fundo e o mar inteiro brilharem. Monte uma pequena régua de luminância visual em vez de aumentar tudo até enxergar o efeito.

1. Em uma cópia do cenário, prepare o emissor cenográfico e duas superfícies de comparação: um elemento de fundo claro que não deveria brilhar tanto e um mais escuro. Congele câmera, materiais, exposição e qualidade. Registre a base sem Bloom e teste com uma única instância habilitada sob Lighting; outras instâncias podem compor e invalidar a comparação. Não mude iluminação física junto.
2. Comece com intensidade e raio moderados e ajuste somente **Threshold**. Aumente até o halo se concentrar no ponto mais claro, verificando o fundo nas vistas diurna e noturna. Não trate o limiar como um seletor por objeto: uma janela com brilho compatível também pode entrar no efeito. Se não der para separar, ajuste contrastes da cena ou reduza a expectativa de seleção.
3. Localize o problema de forma: mantendo limiar e intensidade, compare um Size pequeno com um maior. Size é raio em pixels, não em studs; não use a distância física ao objeto para interpretar esse campo. **Size = 0** tira o espalhamento sem necessariamente retirar o realce de cor. Se a área ficou clara mas sem halo, desligar o efeito é a comparação negativa correta.
4. Mantendo o raio desejado, ajuste Intensity até o centro aparecer sem perder detalhe de forma. Bloom **não substitui iluminação**: se a parede precisa receber luz, valide isso num teste distinto de luminária, não no halo da câmera.
5. Faça a captura final na qualidade que o jogador terá e outra com qualidade baixa ou Bloom desligado, mantendo uma marca clara de estado no próprio objeto. Texto e sinal da interface não devem depender desse pós-processamento. Entregue comparação base, limiar e raio escolhidos e evidência da rota legível sem glow. Se o Bloom some só na qualidade baixa, não aumente o efeito para todos antes de verificar o estado de renderização.
