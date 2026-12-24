---
name: roblox-grade-pecas-modulares-encaixes
description: "Escolha Models de ponta, reta, curva e cruzamento pelo contrato de vizinhos e posicione com pivôs comuns no Roblox Studio."
---

# Encaixar bordas e cruzamentos em uma grade modular Roblox

## Quando usar

Um construtor de rotas ou de corredores usa peças 3D modulares. A reta funciona, mas a curva deixa uma abertura e tirar uma célula quebra a conexão da vizinha. Aqui não há um TileMap nativo que escolha a peça do jeito esperado: o projeto define a matriz e a materialização.

## Procedimento

1. Fixe a dimensão da célula em studs, eixos locais e orientação zero para um conjunto que você possui. Registre o pivô de cada Model no mesmo ponto de referência. Nomeie as quatro bordas de acordo com os eixos da grade, não pela câmera do jogador.
2. Para cada célula ocupada, descubra quais das quatro vizinhas são conectáveis. Use essa assinatura para escolher ponta, reta, curva, T, cruzamento ou peça isolada. Modele variantes rotacionadas como orientações de uma mesma peça, não novos itens. Uma peça desenhada como curva não tem conexão presumida: a tabela diz o que cada lado aceita.
3. Ao alterar uma célula, reevalue apenas ela e as quatro vizinhas pertinentes; confira reciprocidade. Coloque clones dos Models com `PivotTo` no CFrame da célula, com a rotação prevista, num contêiner de teste isolado. Não misture compensações do pivô com offsets arbitrários por peça.
4. Separe validação visual de colisão. Uma união parece lisa mas ainda pode ter barreira ou vão. Se faltar combinação compatível, sinalize o caso ou use uma peça neutra explicitamente documentada, sem afirmar que a conexão foi feita.

## Caso de verificação proposto

Faça uma reta, uma curva, um T e um cruzamento no mesmo plano. Retire a ponta de um braço e confirme que só os candidatos adjacentes são reavaliados. Compare alinhamento, reciprocidade e passagem no blockout. Isso é composição de Models, não edição do Terrain de voxels ou adaptação automática de um TileSet.

## Origem

[Autoria, licença e referências nativas](SOURCE.md) · [Licença do porte](LICENSE.txt). É um procedimento Roblox, não compatibilidade com código de outra engine. Caso de teste proposto, sem execução no Studio.
