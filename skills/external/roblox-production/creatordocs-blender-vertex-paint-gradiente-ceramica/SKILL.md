---
name: creatordocs-blender-vertex-paint-gradiente-ceramica
description: "Valide Color Attributes com uma amostra neutra e compare se a topologia dá resolução suficiente antes de usar textura de imagem."
---

# Pintar uma família de vasos por vértice para o Roblox

Você está criando vasos estilizados para um jardim Roblox: base terracota, bojo claro e borda escura. Antes de criar uma textura inteira para cada cor, teste a variação por vértice e descubra quanto detalhe a sua malha suporta.

1. Duplique um vaso autorizado, com material neutro e sem imagem de cor na primeira amostra. Guarde a **mesma malha sem pintura** como controle. Na cópia, crie um atributo nomeado em **Color Attributes**, no domínio Vertex, tipo Color. No modo Solid, compare com Color configurado para Attribute; se estava olhando o sombreamento de Material ou uma cor uniforme, a aparência anterior não prova o conteúdo desse atributo.
2. Pinte as **faixas de vértices** inferiores, centrais e superiores com cores marcadamente diferentes no piloto. Mantenha uma pequena área neutra como referência para saber se o que mudou foi a cor ou a luz. Olhe de frente e em rotação: com poucos vértices entre duas regiões, a cor se interpola no espaço entre eles e não descreve um filete tão fino quanto um traço pintado numa imagem.
3. Monte um controle que mantenha a silhueta: numa segunda cópia, adicione um anel apenas na altura onde o friso deve mudar, confira a ordem dos anéis e pinte novamente o mesmo conjunto de cores. Compare a espessura aparente da transição. Adicionar vértices só para ornamentação pode custar mais que reutilizar uma faixa de textura; documente a decisão por família, não presuma redução de custo.
4. Importe os pilotos para um projeto de teste do Studio com o mesmo percurso de exportação, mantendo luz e material neutros. Confira a diferença em relação à cópia sem pintura. Se ambas parecem idênticas, veja qual atributo foi exportado no seu fluxo e valide na prévia antes de aumentar saturação. Não confunda uma cor que existe na prévia do Blender com confirmação de que chegou ao Studio.
5. Só depois teste combinar a cor de vértice com o material/textura final, um de cada vez. Entregue captura Blender em Attribute, captura Studio em material neutro, a resolução de topologia e a decisão entre degradê por vértice, faixa em imagem, ou simplificar a arte. Não conte recolorizações de controle como novos modelos.
