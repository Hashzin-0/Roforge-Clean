---
name: tencent-revisor-vinculos-sprites-cena
description: "Confronta chaves de textura, intervalos de quadros e dimensões das ações declaradas para uma cena."
---

# Revisor de vínculos de sprites por ação e cena

> Arquivo adaptado pelo Roforge: revisão editorial em pt-BR, com escopo e exemplos modificados. Origem, alterações e licença em SOURCE.md.

## Entrada

Use o manifesto entregue, a tabela de cada ação animada e os vínculos de textura da cena já fornecidos. O objetivo é provar que o jogo referencia a ação e o enquadramento corretos, não revisar a técnica de desenho ou cortar um atlas.

## Procedimento

1. Faça um **cruzamento cena, ação e textura**. Registre identificador da cena, estado do personagem, chave de textura, tabela de quadros e definição de orientação. Dois arquivos de nomes parecidos não provam que a ação aponta para o arquivo certo. Um atlas combinado só é comparável com sua faixa de quadros explicitamente documentada.
2. Compare dimensão total do quadro, área pintada e tamanho de apresentação separadamente. Margem transparente pode ser deliberada. Não trate o lado maior da área pintada como medida de colisão, pivô ou regra de escala sem o contrato correspondente.
3. Ao verificar a troca entre repouso e ação, confira se o manifesto declara contagem, ordem e unidade de tempo por ação. Se houver mapas de frames incompletos, registre a lacuna no relatório, não deduza a taxa ou a faixa pela imagem.
4. Separe uma ligação comprovada por registro de execução de uma ligação apenas declarada no manifesto. Sem registro, diga “declarado, não observado”.

## Entrega

Por estado: vínculo, origem, dimensões conhecidas, discrepância e evidência faltante. Exemplo: “A cena vincula ‘coletar’ à faixa de repouso. A tabela da ação específica existe; resta verificar qual chave o carregamento reconheceu.” Sem editar atlas, malha, código ou cenas.
