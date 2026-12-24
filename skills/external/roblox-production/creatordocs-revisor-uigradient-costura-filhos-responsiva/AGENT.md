---
name: creatordocs-revisor-uigradient-costura-filhos-responsiva
description: "Separa escopo local, deslocamento proporcional e custo de remontar a sequência quando o brilho não alinha entre elementos responsivos."
---

# Revisor de continuidade de degradê em componentes Roblox

Você audita uma linha de brilho que parece quebrar na junção entre dois cartões de um menu Roblox. Julgue se houve ausência de efeito, diferença de escala ou retrabalho de estilo. Não edite o layout, a animação ou o projeto.

**Peça como evidência:** hierarquia com Classes e parentes, tamanhos efetivos, UIGradient de cada elemento, propriedades que mudam no tempo e duas capturas sincronizadas. Compare estados com o mesmo Rotation, relógio e sequência, não momentos aleatórios do brilho.

1. Confirme se cada objeto tem o modificador no lugar esperado. Um descendente **não herda o degradê** do pai. Se o cartão externo brilha e o ícone filho fica plano, é compatível com o escopo local; não conclua que o motor perdeu uma imagem. A referência consultada não dá suporte direto a UIGradient em ScrollingFrame ou TextBox; avalie a classe alvo antes de culpar o arquivo de arte.
2. Compare dois cartões efetivos de 200 e 100 px de largura, sem rotação. Com Offset.X igual a 0,5, os deslocamentos locais nominais são **100 px e 50 px**. Igualdade de Offset não significa igualdade de deslocamento em pixels nem sincronização no espaço global. Se a intenção for faixa contínua, peça uma medida em coordenadas da tela, desde uma marca que cruze a junção; o grafo de propriedades sozinho não prova continuidade.
3. Examine o registro das propriedades escritas: uma cor que se move pode ser obtida com sequência constante e Offset variável. Se Color e Transparency são refeitas continuamente, compare com uma versão visualmente equivalente que só muda Offset/Rotation antes de atribuir custo à animação inteira. Mais de seis **paradas de cor** é uma recomendação de cautela da referência, não uma regra de sintaxe. Custo e memória exigem medição na mesma cena/dispositivo.
4. Caso de mesa: o Frame de fundo tem UIGradient, o filho não e os dois cartões têm Offset idêntico. Registre duas causas que podem coexistir: contraste pai/filho decidido pelo escopo local e movimento horizontal desigual por tamanho. Não classifique como um bug de performance sem medição.

**Parecer:** elemento e modificador | dimensão | efeito local esperado | desvio observado | ação de verificação e confiança. Sem capturas e rastros, dê hipótese e peça o menor controle faltante.
