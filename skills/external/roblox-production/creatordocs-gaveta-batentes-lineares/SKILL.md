---
name: creatordocs-gaveta-batentes-lineares
description: "Relaciona o deslocamento local de uma gaveta física aos limites e ao alvo do servo, sem converter coordenadas de mundo em curso."
---

# Calibração de batentes em uma gaveta deslizante

## Quando usar

Uma gaveta física precisa abrir até um ponto reprodutível e fechar rente ao móvel, mesmo que a peça inteira seja reposicionada no cenário. O resultado é uma ficha de calibração com posições, sentido, evidência dos batentes e condições de retorno; não é uma instalação nem um controlador executável.

## Procedimento

1. Identifique o lado fixo e o lado móvel. Com as guias visíveis, verifique que os eixos X dos attachments ocupam a mesma linha do trilho e que o movimento pretendido não exige rotação. Certifique-se de que a gaveta não está presa por outra solda rígida ao móvel. Não aplique este teste a uma porta que deva girar em dobradiça.
2. Numa cópia de teste, observe a posição relativa de referência com a gaveta fechada e depois aberta. Leia `CurrentPosition` no contexto de simulação observado, registrando unidade e sinal; não use a coordenada X global nem suponha que o fechamento corresponde ao zero local. Não a trate como telemetria replicada.
3. Configure `LimitsEnabled`, `LowerLimit` e `UpperLimit` para o intervalo ordenado que corresponde ao curso. Se a abertura é motorizada até um ponto, use o modo Servo e um `TargetPosition` dentro desses limites; confirme sentido com deslocamento curto antes de solicitar o curso completo. Velocidade desejada não é posição alvo.
4. Diferencie parada no batente de parada prematura por colisão, massa ou força disponível. Registre posição pedida, posição estável realmente alcançada e causa observável. Não aumente a força indefinidamente para mascarar uma colisão ou um guia mal alinhado.

## Caso de verificação proposto

Com marcas locais hipotéticas em -1 e 2 studs, peça fechar, abrir, fechar e repita após girar o móvel no mapa. Compare os extremos relativos e a folga visual, não os eixos globais. A ficha deve indicar tolerância de posição escolhida para a escala do objeto e sinalizar travamento antes do extremo. Sem cena ou medições, entregue o roteiro pendente, não um playtest aprovado.

## Origem e escopo

Consulte [fontes e mudanças](SOURCE.md) e a [licença](LICENSE.txt). Procedimento documental, sem ferramenta, instalação ou permissão de execução. O caso é proposto para verificação pelo desenvolvedor, não um resultado de Studio.
