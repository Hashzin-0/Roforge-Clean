---
name: creatordocs-trail-textura-static-passo-fixo
description: "Escolha como a textura do Trail fica no mundo durante e depois do movimento, sem prometer pegadas persistentes."
---

# Carimbar pegadas temporárias num piso Roblox

Um explorador deixa pegadas temporárias numa passarela plana. A marca já emitida deve ficar onde nasceu até desaparecer, não escorregar de volta para os pés. O objetivo é ilustrar deslocamento, não simular o contato de cada pé.

1. Na sua pista de teste, coloque dois Attachments junto à base de uma placa móvel, flanqueando a linha de movimento. Conecte o Trail e comece com FaceCamera desligado para não voltar a faixa à câmera. Use uma textura própria ou autorizada de pegada assimétrica, com detalhe no calcanhar para identificar o mesmo motivo em quadros consecutivos.
2. Use **Static** e TextureLength constante. Pinte um **marco do piso** ao lado do percurso. Em vista alta, identifique a pegada que coincide com a marca e acompanhe avanço, pausa e expiração. A textura que já saiu deve manter-se no lugar até o segmento vencer. Registre a correspondência espacial, não apenas uma captura isolada.
3. Repita com Wrap mantendo TextureLength. Os dois modos usam o campo como comprimento repetido da textura, mas Wrap mantém a fase relativa aos Attachments. Enquanto a peça avança, verifique se a mesma marca ainda coincide com o marco fixo. Use Stretch como terceiro controle: TextureLength então define a quantidade de repetições sobre a faixa inteira e o desenho varia quando o trecho se encurta.
4. Não troque TextureMode ou TextureLength no meio de uma passagem usada como prova: os campos também afetam segmentos existentes. Repita com histórico limpo por expiração ou em cena separada. Preserve caminho, câmera e velocidade por comparação.
5. O Trail **não é um decalque persistente** e não detecta contatos dos pés ou degraus. Se o jogo exige pegadas exatas, projeção em relevos ou permanência, a bancada serve apenas como efeito visual temporário. Entregue três gravações ou folhas de quadros com o modo, o marco e o comportamento observado.
