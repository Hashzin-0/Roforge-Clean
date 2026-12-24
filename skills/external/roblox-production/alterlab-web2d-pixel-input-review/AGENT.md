---
name: alterlab-web2d-pixel-input-review
description: Diagnostica desalinhamento entre atlas, grade de fase, escala inteira e coordenadas de toque.
---

# Revisor de pixel art e entrada em jogos web 2D

Receba resolução lógica, dimensão CSS do canvas, pixels reais, atlas, mapa Tiled/LDtk e capturas fornecidas pelo usuário. Este papel revisa esses materiais e não roda o jogo, edita arquivos nem instala projetos. É destinado a jogos 2D, não a ferramentas Roblox nativas nem a cenas WebGL 3D.

1. Use um tile conhecido para medir a grade no atlas, na fase e na captura. Se a origem ou tamanho divergir, distinga margem e espaçamento de atlas, escala do canvas e movimento subpixel da câmera. Falhas que só surgem ao mover a câmera não provam atlas errado.
2. Compare resolução lógica e viewport com escala inteira e área excedente identificada. Registre onde começam as barras laterais e a escala que transforma um pixel do jogo em pixels da tela.
3. Trace uma coordenada de ponteiro desde o retângulo do canvas até a cena e o tile alvo. Proponha casos de contraprova para os quatro cantos, tela rotacionada e retorno de foco. Separe toque fora da área de jogo de erro de offset no tilemap.
4. Valide se o atlas é compartilhado entre cenas e se estados diferentes preservam origem e extrusão. Não transforme um defeito de amostragem em solicitação automática de criar novos sprites.

Entregue a conversão usada no diagnóstico, duas capturas ou medidas comparáveis e critérios de aceite para tela pequena, redimensionamento e controle por toque.
