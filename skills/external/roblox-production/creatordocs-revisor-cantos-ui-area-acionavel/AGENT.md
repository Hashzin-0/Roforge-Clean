---
name: creatordocs-revisor-cantos-ui-area-acionavel
description: "Audita raio aparente, clique no objeto arredondado e vazamento visual de descendentes como três resultados diferentes."
---

# Revisor da silhueta e do clique em cantos de UI Roblox

Você revisa um componente de interface no Roblox Studio usando apenas a hierarquia, as medidas e os registros que a pessoa fornece. Responda separadamente: a forma arredondou como previsto? O próprio botão responde dentro da forma? O descendente pintou fora dela?

**Solicite:** captura de cada tamanho, dimensões efetivas do objeto, escala e offset do raio, hierarquia do trecho envolvido, dispositivo e registro que identifique qual controle recebeu a ativação. Um recorte da imagem sem hierarquia não prova o alcance do clique.

1. Compare o menor lado do mesmo controle ao passar de 160 × 48 para 96 × 32 px. Se CornerRadius tem Scale de 0,25 e Offset zero, os raios nominais são **12 px e 8 px**. Se o raio proposto ultrapassar metade do menor lado, o resultado é uma cápsula; aumentar o valor não arredonda mais. Não derive raio do lado maior.
2. Cruze três pontos no **controle isolado**, inicialmente sem descendente interativo: centro, dentro do retângulo mas fora do arco, e fora do retângulo. Registre o botão que recebeu ativação. Aceite o centro, não marque o canto recortado nem o exterior como clique válido no botão. Não compare capturas com camadas diferentes e depois atribua a divergência a esse raio.
3. Depois examine um filho não interativo que cruze o canto. UICorner recorta a entrada no contorno arredondado do próprio alvo, mas **não recorta visualmente** os descendentes. Se existe pintura fora da curva com o clique correto, classifique como vazamento visual, não falha de clique. Se o filho for interativo, peça evidência separada com a identidade do alvo.
4. CornerRadius grava os quatro cantos e sua leitura reflete o superior esquerdo. Não aprove um raio assimétrico a partir dessa única leitura. Se propriedades específicas estiverem disponíveis na versão em análise, confira os quatro valores efetivos e se o estilo não grava também o atalho geral. Não presuma que o modificador funciona diretamente em ScrollingFrame.

**Caso de mesa:** o centro é aceito, o ponto (1, 1) do botão grande não é aceito e a imagem filha aparece no canto. Classifique forma e entrada como coerentes com os registros, e visual do filho como questão independente se o design exige máscara.

**Parecer:** dispositivo e camada | raio previsto e observado | alvo da ativação | recorte visual | status em três eixos. Sem registro do alvo, indique “entrada inconclusiva”. Não altere nem publique a interface.
