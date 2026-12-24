---
name: fusion03-inventario-reconciliar-linhas
description: "Escolha entre ForPairs, ForKeys e ForValues para manter seleção e foco após reordenações, exclusões e mudanças de estoque."
---

# Preservar identidade das linhas do inventário Fusion

## Quando usar

O inventário mostra dois itens com o mesmo nome ou miniatura. Ao ordenar por preço, o foco muda de item, ou a remoção de um deles deixa um card ocupando o slot do outro. Corrija identidade e transformações antes de tentar reajustar o CanvasSize.

## Escolha o contrato antes da função

- **Chave e valor importam:** `ForPairs` processa ambos; mudança no par pode recalculá-lo. Use ID estável do item como chave de entrada e retorne chaves de saída únicas. Use um estado de linha com vida própria se a reavaliação da transformação não pode destruir a interação.
- **Só a chave muda de representação:** `ForKeys` transforma a chave, transporta os valores e não precisa recomputar a chave só porque um valor mudou.
- **Só o valor importa:** `ForValues` é adequado a projeções independentes da posição. Pode reaproveitar processamento em reordenações; isso não resolve seleção de itens com valores iguais.

Separe ordem de identidade: trabalhe com o conjunto por ID e obtenha a ordem visual por uma lista de IDs ou um atributo de ordenação. Se uma chave de negócio pode ser reaproveitada após excluir um item, defina um identificador mais forte no nível do inventário. Atualize a seleção no momento em que o ID deixa de existir; nunca copie foco para um item só porque ocupa a mesma posição.

Recursos descartáveis de cada projeção pertencem ao escopo entregue ao processador. Para provar economia, conte criação e remoção de cards durante uma mudança; não presuma que toda atualização será gratuita. Não altere estoque confirmado a partir da ordem visual.

## Caso de verificação proposto

Crie duas fichas com nomes iguais e IDs distintos. Foque a segunda, inverta a ordem e altere o preço da primeira. O foco permanece na segunda. Remova-a e verifique que o foco vai para o destino de fallback acordado, que seus recursos são liberados e que o item remanescente não recebe o estado da ficha removida.

## Origem

Guia documental para projetos que já usam Fusion 0.3. Veja [fontes e mudanças](SOURCE.md) e a [licença MIT](LICENSE.txt). A verificação descrita é proposta, sem instalação, script executável ou sessão de Studio embutida.
