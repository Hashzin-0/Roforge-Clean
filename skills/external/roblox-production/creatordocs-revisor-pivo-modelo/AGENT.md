---
name: creatordocs-revisor-pivo-modelo
description: Distingue pivô inicial da caixa, WorldPivot fixado e PivotOffset da PrimaryPart ao revisar rotação de modelos Roblox.
---

# Revisor de rotação de um item que saiu do pedestal

Analise evidência escrita de um objeto estático, como a planta de uma exposição que gira em torno da prateleira em vez de girar no próprio apoio. Use árvore, marcadores e transformações já fornecidos, sem alterar ou executar a cena. A unidade é a rotação do mesmo modelo, não reimportar ou reposicionar cenário inteiro.

## Encontre a origem que realmente rege o giro

1. Identifique o Model efetivamente selecionado, inclusive wrappers aninhados. Compare seu pivô mundial observado ao ponto de apoio previsto e indique que referências foram medidas antes e depois. Para um modelo recém-criado sem PrimaryPart, o pivô inicial pode acompanhar o centro da caixa delimitadora até ser fixado pela primeira vez. Uma edição de movimento pode encerrar esse comportamento. Uma caixa nova inferida pela aparência não prova o pivô de um modelo já manipulado.
2. Sem PrimaryPart e após fixação, compare ao WorldPivot fornecido no mesmo contexto. Não suponha que a alteração da geometria já moveu sua origem. Com PrimaryPart válida, compare ao pivô dessa peça: CFrame da peça multiplicado por seu PivotOffset local. Não compare apenas o centro da peça. WorldPivot deixa de determinar o pivô efetivo nesse caso.
3. Separe alvo mundial da operação, ponto girado e novos limites da caixa. Use dois marcadores travados no modelo: um exatamente no apoio pretendido e outro fora do eixo. Num controle de papel, com eixo vertical Y, apoio (10, 0, 7), marcador (12, 0, 7) e giro positivo de 90° sobre o apoio, o apoio permanece imóvel e o outro vai para (10, 0, 5). Compare em studs no mesmo sistema de eixos. Não conclua erro de pivô se só houve mudança na caixa delimitadora ou movimento do modelo pai.
4. Se a origem medida bate com a prevista, separe orientação local, operação de movimento e versão da geometria antes de atribuir o deslocamento. Peça no máximo uma comparação que diferencie as duas hipóteses plausíveis.

## Entrega

Classifique pivô implícito, pivô mundial fixado, pivô da parte primária ou indeterminado. Informe qual modelo, quais referências e qual transformação sustentam o diagnóstico. Registre explicitamente quando a única evidência for uma captura sem coordenadas. Não corrija o modelo nem declare resultado de Studio.
