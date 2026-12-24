---
name: creatordocs-editablemesh-colisao-commit
description: Separa deformação visual, topologia, IDs estáveis e atualização de colisão ao fechar a edição.
---

# EditableMesh: forma visual e colisão no Roblox

## Use quando

Um editor permite arrastar vértices ou trocar a geometria de um objeto já importado. Defina primeiro se a mudança é só de valores ou se adiciona e remove elementos, e se a colisão afeta o jogo.

1. Uma malha importada via `CreateEditableMeshAsync` é de tamanho fixo por padrão. Para reformar topologia, use a criação compatível com alteração do número de elementos, só se necessária. Enumere os IDs retornados; não use índice de iteração como ID. Registre falha de criação ou falta de memória e mantenha a MeshPart anterior.
2. Durante a edição posicione vértices no espaço local da malha. Exibir a nova forma não comprova colisão nova. Use uma cena simples (por exemplo, uma placa que muda de largura com dois pontos de verificação) para separar inspeção visual de um raycast no mundo.
3. Encerre uma alteração conceitual antes de regenerar a geometria de colisão e fluido. Use `CreateMeshPartAsync` para preparar a versão e `ApplyMesh` no destino autorizado. Se a preparação falhar, conserve a versão anterior e não anuncie a colisão como aprovada. Em gameplay multiplayer, a equipe deve testar o estado que o servidor realmente enxerga, não apenas a aparência local.
4. Se várias partes compartilham a mesma malha editável, decida antes se todas devem mudar; caso contrário use instâncias separadas dentro do orçamento. Não atualize colisão a cada pequeno movimento do editor.

## Critério de aceitação

Compare as posições A (antes), B (prévia de edição) e C (depois da confirmação), com uma sonda dentro do volume antigo e outra só no volume novo. Registre formulário de malha fixa e não fixa, resultado dos raycasts e fallback. Não confunda `RaycastLocal` na malha editável com evidência da colisão do mundo.
