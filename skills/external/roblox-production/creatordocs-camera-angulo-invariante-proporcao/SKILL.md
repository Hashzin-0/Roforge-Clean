---
name: creatordocs-camera-angulo-invariante-proporcao
description: "Compare modos de campo de visão numa câmera de cenário e documente o que permanece enquadrado em paisagem, quadrado e retrato."
---

# Manter a intenção de enquadramento ao girar a tela

Uma câmera em perspectiva enquadra a fachada de uma loja. Quando o aparelho gira, perde-se uma das vitrines. Antes de mexer na distância, escolha **qual ângulo deve ficar constante**. Esta receita usa a câmera da cena, não câmera ortográfica nem o tamanho aparente de um objeto em um ViewportFrame.

- Fixe a posição, direção, distância da fachada e projeção em perspectiva. Use três marcas no cenário: centro, batente esquerdo e batente direito. Compare vistas 16:9, 1:1 e 9:16 com a mesma pose; não misture tamanho de screenshots em pixels e extensão visível no mundo.
- Em **Vertical**, configure o ângulo vertical. Se ele for 60°, a altura visível numa parede perpendicular a 10 studs do centro óptico é cerca de **11,55 studs**. A largura visível cai de cerca de **20,53** em 16:9 para **6,50** em 9:16. Os batentes em x = −4 e +4 cabem na vista em paisagem, mas não na vista em pé. Controles teóricos, sem recortes físicos de tela.
- Teste **Diagonal** se o contrato for manter o ângulo de um canto ao oposto: leia DiagonalFieldOfView, não trate automaticamente o valor vertical como a diagonal. Ao redimensionar, a altura e a largura podem mudar. Compare quais marcas continuam visíveis, não a distância entre cantos em pixels.
- Use **MaxAxis** se o contrato exigir o mesmo ângulo no eixo mais comprido. Registre MaxAxisFieldOfView. O eixo de referência muda de horizontal em paisagem para vertical em retrato; não é uma garantia de que toda a fachada sempre caberá. Ajuste enquadramento/distância deliberadamente se sua regra de produto exigir ver os dois batentes em todas as telas.
- Entregue a tabela modo/proporção/marcas visíveis e a escolha editorial. No dispositivo alvo, verifique separadamente as oclusões físicas e a UI sobreposta: campo de visão da câmera e região segura do HUD não são a mesma medida. Nenhuma captura real está incluída.
