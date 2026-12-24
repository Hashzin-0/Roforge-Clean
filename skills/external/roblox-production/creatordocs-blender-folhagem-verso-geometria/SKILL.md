---
name: creatordocs-blender-folhagem-verso-geometria
description: "Separe descarte de verso numa folha plana de uma face invertida na casca de um prop, com uma bancada opaca e quatro observações."
---

# Uma folha desaparece quando vista por trás: malha ou material?

Você recebeu do Blender um vaso com folhagem. No Studio o vaso parece vazado de um lado e algumas folhas somem quando a câmera circula. Parecem o mesmo defeito, mas o conserto da folha plana não é o conserto de uma parede invertida.

1. Trabalhe numa cópia. No Blender identifique uma folha feita de uma superfície sem espessura e uma peça fechada do vaso. Exporte as duas como malhas distinguíveis. No Studio deixe uma cópia de controle, com material opaco simples, sem mapa normal e sem transparência. Não troque câmera, escala ou iluminação entre as comparações.
2. Fotografe cada peça a partir de dois pontos opostos. Com **DoubleSided desligado**, uma folha cujo lado frontal está visível pode deixar de aparecer quando você passa ao verso. Com **DoubleSided ligado** na mesma MeshPart, ambas as vistas devem mostrar a folha. Registre quatro observações: frente/verso, ligado/desligado. Essa opção altera a renderização, não cria espessura ou uma segunda superfície física.
3. No vaso fechado, diferencie interior e exterior. Se falta uma face vista *de fora* e ela aparece do lado de dentro, confira o sentido das faces da peça no Blender. Corrija apenas a geometria involuntariamente invertida e reexporte. Não use dupla face no vaso inteiro para esconder esse defeito. Uma silhueta que continua faltando mesmo com dupla face pede investigar triângulos ausentes, alpha, visibilidade ou a importação.
4. Volte ao material final depois de resolver a silhueta opaca. Se a face existe mas as saliências parecem cavidades, o diagnóstico é de normal map/iluminação, não de descarte do verso. Se folhas e vaso chegaram na mesma MeshPart, decida na origem se vale separá-los: DoubleSided se aplica à peça, não a uma face isolada.

**Saída:** quadro antes/depois com as duas vistas e a opção por peça. Exemplo de aceitação: folha visível dos dois lados; vaso íntegro externamente com dupla face desativada. Não infira um multiplicador fixo do tempo de quadro a partir da quantidade de lados. Esta é uma bancada proposta, não uma medição realizada no Studio.
