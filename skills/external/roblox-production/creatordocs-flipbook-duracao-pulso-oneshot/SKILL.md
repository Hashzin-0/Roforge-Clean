---
name: creatordocs-flipbook-duracao-pulso-oneshot
description: "Calibre um flipbook de quatro fases para terminar com a partícula e faça um controle separado no modo de repetição."
---

# Temporizar um pulso de partículas sem repetir o último ciclo

Um selo mágico deveria abrir, brilhar e se apagar uma vez. O arquivo está certo, mas no Studio o brilho volta ao início ou dura mais que o evento. Antes de redesenhar a arte, identifique qual relógio comanda os quadros.

1. Prepare uma textura quadrada própria e importada para seu projeto, com quatro quadros distintos numerados 1–4 em grade 2 × 2. Use uma peça parada, emissor 3D com velocidade zero e fundo contrastante. Fixe tamanho e opacidade para que um fade não esconda o quarto quadro. Comece com um pulso isolado de prévia; não empilhe emissões enquanto lê a sequência.
2. Escolha Grid2x2 no FlipbookLayout, FlipbookStartRandom desativado e **OneShot** no FlipbookMode. Fixe mínimo e máximo de Lifetime em 0,80 s. Com quatro quadros, o orçamento nominal é de **0,20 s por quadro**. Isso é duração planejada, não garantia de que cada fase aparecerá num dispositivo que desenha poucos quadros.
3. Registre a prévia; aumente só FlipbookFramerate e repita. Em OneShot essa mudança não controla a cadência. Agora dobre apenas Lifetime para 1,60 s: cada fase passa a ocupar nominalmente 0,40 s e o pulso inteiro dura o dobro. Se não consegue ver o fim, confira o tempo da captura e a transparência antes de concluir que falta imagem.
4. Controle: mude para Loop, mantenha Lifetime em 1,60 s e fixe os dois limites de FlipbookFramerate em 8 fps. Quatro quadros formam um ciclo nominal de 0,50 s; a fase inicial volta antes da partícula morrer. Esse retorno, desejável em uma roda contínua, é o defeito no selo de uma só aparição. Não use este teste para inferir ordem em modo Random.
5. Entrega: anexe a folha de teste e anote modo, grade, duração e o instante aproximado do primeiro retorno (ou “sem retorno”). Se números já aparecem embaralhados na primeira sequência, valide grade e início aleatório antes de ajustar o tempo.
