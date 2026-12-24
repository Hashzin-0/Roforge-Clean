---
name: creatordocs-ambiencia-distance-rota-e-marcos
description: "Use uma comparação controlada de Atmosphere para preservar o primeiro plano e testar o marco distante sem trocar luz, céu ou partículas."
---

# Separar neblina distante e leitura da rota no Roblox

### Caso de produção
O caminho de uma vila leva a um relógio de torre. A luz deve sugerir manhã fria, mas a pessoa ainda precisa descobrir o caminho em uma tela pequena. O roteiro usa Atmosphere de forma estática, sem partículas.
1. Monte a mesma vista com referências a **35, 140 e 340 studs** da câmera. A primeira é a placa de entrada; a segunda é uma travessia legível; a última é só a silhueta do relógio. Registre a orientação de cada ponto, não só sua aparência numa captura.
2. **Separar início e densidade:** mantenha Density, cor, horário, exposição e direção de câmera fixos. Compare StartDistance 0 e 100 como valores ilustrativos. O início da acumulação é dado em relação à câmera; se o mundo continua legível perto e fica mais atmosférico ao longe, registre quais referências foram preservadas. Confira que a propriedade está disponível no Studio da equipe antes de usar a bancada.
3. Em uma segunda comparação, preserve a distância escolhida e varie um único ajuste de densidade. Não altere também o céu. Se o marco distante sumiu, o resultado pode estar bonito e ainda falhar como pista de navegação.
4. **O marco ainda orienta?** Verifique a mesma rota de perto, de longe e com a interface normal do jogo na tela. Se a placa virou silhueta mas o jogador ainda precisa ler a legenda, ajuste o contraste local ou reposicione-a antes de enfraquecer toda a ambientação.
5. Entregue capturas pareadas, as distâncias e um veredito para os três pontos. Os números são um ensaio sugerido e não uma regulagem universal ou teste já executado.
