---
name: roblox-blender-icones-ortograficos-inventario
description: Transforme malhas autorizadas em ícones estáticos de inventário com uma bancada ortográfica Blender e aceite de recorte, legibilidade e carregamento no ImageLabel de Roblox Studio.
license: MIT
---

# Blender → Roblox: uma bancada para ícones de inventário

Use quando uma coleção mistura itens altos, largos e curvos e cada miniatura parece pertencer a um jogo diferente. A saída é **um PNG quadrado por item** para uma grade Roblox, sem Viewer 3D vivo, atlas, modelos novos ou alteração na escala dos objetos jogáveis. Use malhas e materiais que sua equipe pode renderizar e disponibilizar como imagens.

## 1. Congele a bancada antes de renderizar a coleção

1. Em um arquivo de iconografia separado do jogo, escolha uma vista de três quartos que funcione para a família. Teste um item alto, um largo e um assimétrico. Na câmera de render, configure a lente como **Orthographic**; alternar apenas a projeção do viewport não muda a exportação.
2. Fixe a rotação da câmera, o fundo, a luz principal, a luz de preenchimento e o mesmo gerenciamento de cor. Registre esses valores com uma versão da bancada. Deixe no render só o objeto-alvo e as luzes; um plano de chão visível permanece opaco, ainda que o fundo do filme esteja transparente.
3. Configure a saída quadrada. Para a primeira amostra, use 256 × 256 a 100%, **Film → Transparent** em EEVEE e **PNG RGBA**. Esses valores são um ponto de partida interno, não exigências da plataforma. Guarde render e resultado exportado separados para não confundir uma boa prévia Blender com um PNG que perdeu o alpha.

## 2. Meça escala visual no PNG, não na posição da malha

Mantenha a mesma caixa de tela por família. Ajuste a posição da cópia de render no plano da câmera e, quando necessário, altere a escala **só dessa cópia**, não do objeto jogável. Use a maior dimensão do contorno visível para guiar tamanho, em vez de ocupar a mesma área com uma flor fina e um baú maciço.

- Exemplo de régua: para o PNG de 256 px, aceite a caixa que contém `alpha >= 16` com margem mínima de 24 px nos quatro lados. Conte coordenadas com borda final exclusiva. A maior dimensão dessa caixa deve medir de 136 a 208 px, salvo exceções de legibilidade justificadas por item. Alpha mais fraco não entra no cálculo da régua, mas ainda precisa ser inspecionado por fora para detectar halos.
- Uma caixa `[46, 24, 210, 224)` dá margens 46, 24, 46 e 32 e extensão maior 200: passa. Se o objeto cabe mas some no tamanho pequeno, preserve sua silhueta e simplifique a luz ou o detalhe na cena de autoria em vez de esticar a imagem. Se a caixa termina em x = 251, sobraram só 5 px naquele lado: não compense cortando o PNG.
- Documente o item, revisão da bancada, caixa, ajustes de posição/escala e razão de eventual exceção. Antes de gerar o restante, compare os três pilotos sobre fundos claros e escuros.

## 3. Feche o circuito no inventário Roblox

Associe o PNG autorizado ao `ImageLabel` da célula, sem trocar o ID lógico do item. Para mostrar a imagem inteira, mantenha `ImageRectOffset` e `ImageRectSize` em zero, `BackgroundTransparency = 1` e `ScaleType = Enum.ScaleType.Fit`. Use a mesma cor sem tingimento no primeiro A/B. Mantenha o nome do item como texto separado; o ícone não é o botão nem a fonte do estado de seleção. Comece com a reamostragem padrão para renders antisserrilhados e só troque mediante comparação; não aplique ajuste de pixel art por hábito.

Compare o PNG renderizado e a mesma imagem em célula quadrada e retangular. Rode também na menor célula real do jogo; 48 e 96 px são dois controles potenciais, não um limite fixo. Para ativo ainda não carregado ou indisponível, preserve a célula e o rótulo com um ícone neutro ou espaço reservado. Use `IsLoaded` como progresso da imagem, não como prova de licença ou aprovação do asset; não bloqueie a tela esperando indefinidamente.

**Aceite:** arquivo RGBA e escala óptica aprovados para os três pilotos, imagem inteira sem distorção, sem halo que atrapalhe o fundo claro/escuro e sem saltos de layout na troca/ausência do asset. Registre a evidência da régua e a captura do Studio separadamente. Documente como pendente o que não foi executado.
