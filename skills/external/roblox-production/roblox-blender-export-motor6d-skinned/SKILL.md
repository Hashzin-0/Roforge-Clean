---
name: roblox-blender-export-motor6d-skinned
description: "Escolha a rota documental de exportação por evidência de rig e prepare uma conferência de retorno para Motor6D ou FBX skinned."
---

# Auditar a exportação Roblox de juntas ou malha skinned

## Quando usar

O clipe está correto na cena de autoria, mas o arquivo de entrega não anima mãos, chega com escala diferente ou leva controles que não deveriam aparecer. Já existe um rig autorizado, e a questão agora é escolher o artefato certo e provar o que ele preserva.

## Matriz de decisão para a ferramenta de autoria

| Evidência observada | Rota a conferir | Erro que a rota não corrige |
| --- | --- | --- |
| Partes articuladas com mapeamento confirmado de Motor6D | Fluxo de `.rbxanim` suportado pelo conjunto de ferramentas aprovado no projeto | mapa de juntas de outra versão ou boneco com nomes parecidos |
| Malha skinned compatível, com hierarquia deformadora confirmada | FBX apenas de animação, com movimento avaliado nas deformações | incluir controles não deformadores ou escolher uma raiz incongruente |
| Rig, plugin ou identidade da malha não comprovados | Mantenha a cena de trabalho e solicite a evidência necessária | inventar mapeamento para obter um arquivo com extensão esperada |

Estes são caminhos do fluxo de autoria da referência, não uma regra de que todo R15 usa FBX ou de que todo exportador aceita os mesmos dados. Não inclua scripts, modelos de catálogo alheios, complementos ou credenciais no pacote de validação. O arquivo mestre de autoria permanece separado da cópia usada para experimentos.

## Caso de verificação proposto

Escolha três momentos assimétricos: repouso, mão acima do ombro e inclinação da raiz. Em um lugar de teste autorizado, compare esses momentos com a cena de autoria se o desenvolvedor já puder importar por meios existentes. Registre escala, hierarquia, duração, membros animados e discrepância de cada etapa. A mera existência de um arquivo FBX ou `.rbxanim` não comprova paridade. Este procedimento não instala ferramentas, altera a cena original nem publica conteúdo.

## Origem

[Histórico, direitos e exclusões](SOURCE.md) · [Licença MIT](LICENSE.txt). Caso de verificação proposto, não executado no Blender ou no Studio.
