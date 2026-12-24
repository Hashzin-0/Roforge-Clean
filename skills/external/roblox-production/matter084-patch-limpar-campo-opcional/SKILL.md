---
name: matter084-patch-limpar-campo-opcional
description: "Use patches imutáveis e a distinção entre campo ausente e limpeza explícita para corrigir o estado de estações ou bancadas em Matter 0.8.4."
---

# Atualizar e limpar campos sem perder patches no Matter

## Quando usar

Uma bancada de criação reduz seu contador e encerra o operador selecionado na mesma fase. Depois de inserir dois patches, a leitura mostra o contador velho ou o operador ainda preso. O problema está no valor usado como base da alteração, não na animação do painel.

## Procedimento

- Leia o componente atual uma vez por unidade de trabalho. Calcule os campos finais, derive uma nova instância com `patch` e insira essa instância. A variável anterior continua representando a versão anterior; decisões que precisam da nova versão devem ler a nova instância ou consultar o World novamente.
- Diferencie **não tocar** de **limpar**: omitir uma chave preserva seu valor na mesclagem, pois um literal com `nil` não traz aquela entrada. Para um campo opcional sem default que o reintroduza, use o marcador `Matter.None` no patch para remover a chave. A remoção de campo não retira o componente.
- Confira o contrato dos defaults: a implementação 0.8.4 recria o componente depois de mesclar o patch; um default para a mesma chave pode recolocá-la. Se é necessário representar “desocupado” e há um default não vazio, trate esse estado de forma explícita no modelo ou torne o campo verdadeiramente opcional. Não suponha congelamento profundo do conteúdo aninhado.
- Se mais de um sistema escreve a mesma propriedade, readeque a posse e a ordem. Dois patches feitos sobre a mesma fotografia antiga podem perder atualizações mesmo quando as chaves parecem independentes.

## Caso de verificação proposto

Inicie a bancada com contador 3 e operador ativo; confirme a passagem para contador 2 e operador ausente no mesmo tick, sem alterar a fotografia antiga. Rode um caso que deixa o operador intocado e outro que usa a constante de remoção. Compare o resultado com default e sem default, e valide que em ambos o componente inteiro continua ligado à bancada.

## Origem

Guia documental para projetos que já usam Matter 0.8.4. Veja [fontes e mudanças](SOURCE.md) e a [licença MIT](LICENSE.txt). A verificação descrita é proposta, sem instalação, script executável ou sessão de Studio embutida.
