---
name: roblox-figma-contorno-proporcional-degrade
description: Traduza um contorno linear do Figma para UIStroke com espessura responsiva, posição da borda e um UIGradient filho no Roblox Studio.
license: MIT
---

# Figma → Roblox: borda responsiva com degradê separado do preenchimento

Use ao especificar uma única borda em um contêiner de HUD para várias telas. A entrega é um papel de especificação e prova para propriedades nativas. Não presuma suporte à importação automática do arquivo Figma, ao editor atual ou a qualquer plugin. Não rasterize o texto e os estados do componente apenas para obter uma borda.

## 1. Leia a intenção e não as medidas externas

Registre a largura × altura do Frame de referência antes da borda, a espessura e a posição (Inside, Center, Outside). Separe preenchimento e stroke. Para uma primeira amostra, use um traço de espessura uniforme e pintura sólida ou linear de um único gradiente; trate pincel desigual, pontas, dashes, múltiplas tintas e gradiente rebatido como casos fora da receita.

No Studio, adicione UIStroke ao Frame. Use BorderStrokePosition nas correspondências Inside → Inner, Center → Center, Outside → Outer. Se o contêiner for um objeto de texto, defina ApplyStrokeMode = Border para não contornar as letras. Mantenha BorderOffset neutro antes do primeiro A/B. Arredondamento de UICorner ou recorte por ancestral pode mudar o resultado; compare posição com o componente fora de uma lista antes de testar dentro.

## 2. Calibre a largura pelo menor eixo do contêiner

Para o Frame, com StrokeSizingMode = ScaledSize, **Thickness = espessura de referência ÷ menor dimensão do Frame**. Um Frame 320 × 160 com borda 4 px vira Thickness = 0,025 (2,5%). Os exemplos da bancada são 4 px em 320 × 160, 2,3 px em 360 × 92 e 1,8 px em 360 × 72, antes de rasterização. Não grave 4 como valor relativo e não combine conversão com uma segunda multiplicação responsiva no exportador. A borda em texto no modo contextual tem referência diferente; esta receita é de borda do contêiner.

Se a borda perder legibilidade no menor tamanho real, ajuste o token do tamanho compacto ou escolha FixedSize por decisão consciente. Não force a mesma largura física para todos os componentes pequenos sob o nome de “responsivo”. Meça largura, altura e aspecto em execução em vez de apenas repetir as dimensões do design.

## 3. Pegue cor e transparência em canais separados

Para contorno sólido, use só UIStroke.Color e sua transparência. Para a pintura linear de prova, deixe UIStroke.Color branco neutro no primeiro A/B, e faça um UIGradient filho do **UIStroke**, não filho direto do Frame. Transcreva as posições ordenadas de 0 a 1 e envie cores para ColorSequence e transparências para NumberSequence. Sem opacidade global adicional na amostra, converta cada alpha de Figma em **1 − alpha**: opaco → 0, 25% opaco → 0,75, invisível → 1. Nunca aplique o mesmo alpha como transparência global e por parada sem especificar o efeito composto.

Comece com a configuração linear simples, 0° e rampas de cores diferentes em cada extremo para reconhecer esquerda/direita. A aparência do ângulo no Figma e no Roblox depende também das dimensões e do alcance do gradiente; não prometa converter todo transform de Figma por copiar um número. Revise com o mesmo fundo claro e escuro. O rótulo do botão permanece editável e o preenchimento não deve ganhar o gradiente do contorno.

**Aceite:** um Frame nativo com borda, peso proporcional no menor eixo, dois extremos identificáveis, preenchimento intacto e posição preservada no componente compacto. A régua numérica e a hierarquia podem ser verificadas sem o Studio; as capturas de celular/desktop, posição/recorte e leitura são um aceite visual separado.
