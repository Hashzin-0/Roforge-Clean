---
name: gltf20-cena-transformacoes-pivo
description: "Compare cena, transformação de nó e geometria em um import antes de compensar no Studio com escala, espelhamento ou fusão de malhas."
---

# Rastrear perda de pivô ou posição entre glTF e Studio

## Quando usar

Uma placa é importada longe do ponto de montagem ou uma das cópias aparece invertida. O arquivo usava a mesma malha em dois nós. Não recalcule todos os vértices ou gire tudo no Explorer sem descobrir onde o desvio começou.

## Procedimento

1. Escolha a cena que representa o produto; confira `scene`, quando declarada, e suas raízes. Registre cadeias de pais e filhos e quais nós apontam para a mesma malha. O índice de uma malha identifica geometria, não seu pivô ou sua colocação em cada cópia.
2. Em cada nó de interesse, diferencie matriz local de componentes de transformação. Para TRS, pense em **T × R × S**: primeiro escala, depois rotação e depois translação ao aplicar aos vértices. Combine a transformação do pai com a do nó para conferir a pose no espaço da cena. A transformação global também influencia a orientação das faces quando há escala que inverte o sistema.
3. Use um marco assimétrico, como um adesivo apenas perto da ponta esquerda. Valide distância, lado e orientação em pelo menos duas vistas. Um teste simétrico, como uma caixa sem marca, pode passar mesmo quando o modelo foi espelhado.
4. Na bancada Studio, mantenha registrados o eixo, unidades, uso do pivô importado e opção de mesclar malhas. Comece sem mesclar quando o objetivo é preservar uma hierarquia articulável. Não trate um sufixo do importador ou um Model de agrupamento como perda de malha sem comparar a árvore resultante.

## Caso de verificação proposto

Uma malha de placa é referenciada por dois nós. Um deles está sob um pai rotacionado e a marca esquerda aparece em ambos. Antes e depois de importar, confira origem local, posição no mundo, dimensão e o lado da marca. Se a árvore divergir, identifique se a alteração nasce no arquivo, na conversão de eixos ou nas opções de importação.

## Origem

[Autoria e escopo das fontes](SOURCE.md) · [Licença CC BY 4.0](LICENSE.txt). Guia documental sem binário, script ou comando embutido. O caso de verificação é proposto, não foi executado no Roblox Studio.
