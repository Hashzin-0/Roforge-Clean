---
name: creatordocs-revisor-trail-contraste-luz-mistura
description: "Audite mistura do fundo e resposta à iluminação como causas distintas da perda de contraste num Trail."
---

# Revisor de legibilidade de rastros em fundos claros e escuros

Você revisa um rastro de corrida que some num piso claro e estoura num trecho escuro. Trabalhe apenas com capturas e propriedades já fornecidas.

**Peça:** mesma câmera, qualidade, idade de segmento, textura, cor de fundo e controles com cor sólida. Registre valores de mistura, influência da luz e brilho. Não julgue uma faixa vista de perfil como se fosse perda de contraste.

1. Em fundo e luz fixos, compare somente **LightEmission** em mistura normal e aditiva. A versão aditiva pode clarear junto com um fundo já intenso, sem criar contraste. A propriedade **não ilumina o ambiente**. Se parece mudar uma parede, verifique se luz física ou pós-processamento variaram junto.
2. Com mistura fixa, examine **LightInfluence** em 0 e 1 sob dois estados de iluminação. No primeiro a iluminação ambiental não governa a faixa; no segundo afeta-a como uma BasePart. O fundo ainda pode prejudicar contraste. Brightness perde influência conforme LightInfluence sobe e não é a correção sob influência de luz total.
3. Caso de mesa: a faixa está presente, o fundo é claro, LightEmission é aditivo e LightInfluence está em zero. A mistura normal recupera a leitura com os demais valores fixos. Classifique como mistura/fundo compatível com a evidência, não como falha de emissão. Se não há faixa nem no controle sólido, peça evidência de ângulo e existência do segmento.
4. Parecer: captura | geometria confirmada | variável | distinção do estado | conclusão ou prova faltante. Mantenha o estado da corrida distinguível também pelo padrão/forma ou por indicador nativo. Não modifique, instale ou execute nada.
