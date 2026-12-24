---
name: roblox-console-ferramenta-entrada
description: Verifique que um console SurfaceGui de seleção de cor e a ferramenta de pintura Roblox não disparam juntos, com controles independentes de UI, Tool e entrada mouse/touch.
license: MIT
---

# Fazer um console de pintura receber o toque sem pintar a cena

Use para um menu fixo no mundo: o jogador segura um pincel de uma experiência de construção e escolhe a cor numa bancada 3D. A intenção é separar **selecionar a cor** de **aplicar a cor**. Este fluxo é do jogo em Roblox Studio, não da ferramenta Plugin de edição, de um ScreenGui, nem de um atalho que força a ferramenta a disparar.

## 1. Prove botão e ferramenta em separado

- No cliente em execução, confirme que o SurfaceGui interativo está em PlayerGui (StarterGui pode ser o template), que Adornee referencia a parte correta, que Face corresponde ao lado tocado e que espessura/decoração não escondem a área. A BasePart precisa de CanQuery para receber a interação de SurfaceGui. Teste primeiro sem Tool equipado.
- Clique pressionando e soltando dentro do botão; observe GuiButton.Activated e apenas a escolha da cor. Verifique também se o retângulo decorativo não oferece ação própria. Não deduza sucesso só pelo destaque visual.
- Com o pincel equipado, fora do console, confirme a aplicação num alvo de prova, com a lógica de pintura autorizada. Diferencie o caminho de Tool.Activated do botão. Se a ferramenta já estiver com ManualActivationOnly ligado, o clique não é o controle de ativação nativa; marque esse fluxo explicitamente em vez de atribuir seu resultado ao SurfaceGui.

## 2. Isole a decisão de distância no mouse

ToolPunchThroughDistance é o limiar documentado para o clique esquerdo próximo ao console ter prioridade sobre o Tool equipado. Meça a distância do personagem à bancada de teste, não use o zoom da câmera como substituto. Use uma configuração positiva de teste com posições claramente dentro e fora do limiar, sem escolher a fronteira exata no primeiro A/B.

| Caso controlado | O que observar |
| --- | --- |
| Console com botão, sem pincel | Seleciona a cor uma vez e não pinta. |
| Pincel equipado, clique no botão dentro do limiar | Seleciona a cor uma vez; o clique não ativa a ferramenta nativa. |
| Pincel equipado, clique em alvo de pintura válido separado do painel | Aplica uma vez; a cor selecionada não muda. |
| Clique longe do console com a ferramenta equipada | Registre os dois eventos e a política do jogo. A ausência de supressão não autoriza pintar um console ou um alvo inválido. |

Mude uma variável de cada vez. Se o Tool dispara junto, audite se existe um caminho paralelo de gesto da própria experiência; não use o limiar de UI para validar permissão de escrita. A seleção e o alvo de pintura mantêm regras próprias.

## 3. Feche o teste de interação

Repita os casos em toque real quando possível: a documentação do limiar descreve clique esquerdo, e não garante que uma entrada customizada ou touch siga o mesmo caminho. Registre “mouse validado” e “touch pendente” separadamente se só houver mouse. Se a ferramenta não permite comprovar isolamento do clique, proponha um modo explícito de configuração que suspende a pintura durante a escolha de cor e mantém a saída clara.

**Aceite:** duas ações distintas, uma confirmação por gesto e nenhuma pintura em alvo inválido ou ao escolher cor. Entregue a matriz com distância, input, Tool equipado, evento de botão, evento do Tool e resultado observado; ausência de sinal ou gravação fica marcada como hipótese. Não altere jogos reais, controles globais ou permissões só para testar.
