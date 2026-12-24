---
name: creatordocs-editableimage-regioes-rgba
description: Valida buffers RGBA e agenda regiões sujas de superfícies editáveis, com fallback de memória.
---

# Atualização parcial de EditableImage no Roblox

## Use quando

Um mapa tático, editor ou HUD depende de pixels alterados em runtime. Receba as dimensões, frequência, número de superfícies visíveis e a imagem de fallback. Não use este fluxo para trocar um ícone estático nem amplie permissões do jogo para tentar carregar material não autorizado.

1. Escolha um tamanho dentro do limite da referência. A origem do retângulo é o canto superior esquerdo e a imagem não redimensiona. Valide coordenadas inteiras, posição não negativa, área positiva e limites inclusivos/exclusivos antes de repassar a operação.
2. Monte exatamente `largura × altura × 4` bytes RGBA para `WritePixelsBuffer`. O quarto byte é **alpha**, não transparência. Para um teste de composição 2×1, grave um pixel vermelho com alpha máximo e outro verde com alpha zero; leia de volta o retângulo e confirme os oito bytes. Inspecione também a composição sobre duas cores, pois o RGB invisível não é um resultado visual.
3. Una alterações do mesmo lote sem escrever fora da área válida. Não presuma atualização atômica de várias EditableImages exibidas: a atualização visual ocorre em uma por frame. Quando o HUD precisa trocar conteúdo em conjunto, use uma superfície compartilhada quando couber, ou estabilize a transição até todas as regiões serem atualizadas.
4. `CreateEditableImage` pode retornar nil por orçamento do dispositivo. Trate separadamente erro de criação/asset não autorizado e retorno vazio. Mantenha fallback já disponível (imagem normal ou UI vetorial) e libere referências editáveis quando encerrarem seu ciclo.

## Critério de aceitação

Valide um retângulo que toca cada borda, um byte extra inválido, dois painéis atualizados no mesmo frame de simulação e uma falha de alocação simulada. Registre sequência de gravações, resultado visual por frame e fallback selecionado. Sem testar Studio e cliente publicado separadamente, marque os dois ambientes como não verificados.
