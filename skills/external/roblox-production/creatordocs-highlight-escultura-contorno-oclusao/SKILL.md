---
name: creatordocs-highlight-escultura-contorno-oclusao
description: "Limite o Highlight ao elemento de curadoria desejado e confira preenchimento, contorno e oclusão em três vistas."
---

# Realçar uma escultura sem desenhar por cima da vitrine

Uma exposição precisa indicar a escultura ativa sem contornar o pedestal nem deixar o visitante ver a indicação através da divisória opaca. Em vez de desenhar uma cópia translúcida da malha, trabalhe com dois controles independentes do Highlight.

1. Na sua cena de teste, separe a escultura (Part ou Model) do pedestal na hierarquia. Configure Adornee explicitamente na escultura e confirme que nenhum modelo inteiro por engano contém o pedestal. Com o efeito habilitado e a escultura visível, compare com/sem o efeito. Se a base também for realçada, corrija a referência antes de retocar cores.
2. Faça um controle chamativo com preenchimento opaco e contorno contrastante, sem alterar textura, luz ou pose. Em seguida, passe para **FillTransparency = 1** e use OutlineTransparency abaixo de 1 (por exemplo, 0,2). O contorno deve continuar visível enquanto o material da peça volta a aparecer sem a camada interior do realce. Se tudo sumir em vista direta, confira o contorno, o alvo e Enabled; não conclua que o efeito respeitou a divisória.
3. Coloque um anteparo fosco opaco entre a câmera e o alvo. Com **DepthMode = Occluded**, capture de frente para a peça sem barreira, **perto do canto do anteparo** com o alvo parcialmente visível e num ponto em que a peça fica totalmente encoberta. Na vista encoberta o contorno não aparece sobre a barreira. Compare o limiar entre atrás do anteparo e à vista; use material opaco como controle, não presuma comportamento idêntico para vidro.
4. Faça um teste negativo sem modificar as propriedades: coloque a câmera de volta na primeira vista. O realce deve reaparecer. Com isso você distingue “efeito oculto por enquadramento” de “efeito desativado durante o teste”.
5. Entregue a referência Adornee, configuração de contorno/preenchimento e as três capturas identificadas. Não aprove a montagem se o efeito pegar um objeto fora da escultura ou se não for possível reconhecer a peça na vista aberta.
