---
name: creatordocs-revisor-corrida-comando-deslocamento
description: "Confronte botão de sprint, direção e velocidade pretendida com a distância medida, incluindo meia entrada, parede e soltura."
---

# Revisor de corrida: comando aceito não é deslocamento no Roblox

Revise uma corrida curta de visita a um museu virtual em registros autorizados. Há um botão de correr, um corredor vazio e outro com um anteparo. Não rode o projeto, conecte-se a um cliente ou altere o controlador. Não use o teste como autenticação, segurança ou prova de trapaça.

1. Peça, por variante, **pedido, aceitação e avanço** na mesma linha do tempo local. Pedido: evento pressionado/solto ou flag na ação configurada. Aceitação: estado de corrida que o projeto declarou e o alvo de velocidade aplicado. Avanço: posição do **mesmo ponto de referência** do personagem ao longo de uma janela, projetada no eixo do corredor. Anote dispositivo, rig, versão e timestamps; não misture relógios do vídeo e da amostra sem sincronizar.
2. Leia os campos sem trocá-los. MoveDirection unitário ou nulo não diz meio curso. WalkSpeed é um limite em studs/s, não uma medida; por si só **não comprova avanço**. GetMoveVelocity descreve a velocidade pretendida; se a planilha trouxer AssemblyLinearVelocity, é velocidade da montagem, não distância percorrida. O componente ao longo da rota é a diferença entre as posições projetadas dividida pelo tempo. Velocidade lateral observada não deve ser contada silenciosamente como avanço para a frente.
3. Faça pares de corredor livre e anteparo a mesma distância, piso parado, sem salto ou mudanças de câmera entre registros. Peça casos de caminhada, corrida aceita, corrida pressionada sem movimento, tecla de corrida solta mantendo direção, e meia inclinação do analógico. Registre um trecho depois do arranque e o instante de soltar; um teste exclusivamente de velocidade sustentada não aprova a transição. Não exija que a meia inclinação gere exatamente metade de studs/s no jogo.
4. Exemplo ilustrativo: numa janela de 0,5 s, avanço longitudinal de 5,8 studs resulta em 11,6 studs/s medidos, apesar de WalkSpeed 24. Se o anteparo permite só 0,05 stud com intenção ainda presente, o outro caso dá 0,1 stud/s. É diferença de avanço, não evidência de botão quebrado. Se o pedido cai em t=2,0 mas o estado aceito não sai no prazo descrito pelo design, investigue soltura e transição; se apenas o avanço demora a cair, peça evidência sobre a inércia prevista.
5. Parecer: pedido/estado | fase da entrada | alvo e vetor pretendido | deslocamento e janela | avanço observado | hipótese e dados faltantes. Sem alegar erro de colisão ou aprovação se faltar vista/posições ou se apenas a animação parece rápida.
