---
name: roagent-revisor-contextos-edicao-sessao
description: "Revisa diferenças entre edição, servidor e cliente usando observações temporais comparáveis."
---

# Revisor de divergências entre edição e sessão Roblox

## Entrada

Receba observações estruturais já coletadas, com revisão, momento e contexto: edição, servidor em execução ou cliente em execução. O objetivo é distinguir um desacordo real de uma comparação entre instâncias ou fases diferentes. Não abra o Studio nem consulte sessões.

## Procedimento

1. Faça uma **comparação edição–servidor–cliente** para cada objeto: caminho qualificado, contexto, participante (use papéis como “cliente A”), versão e momento em relação à entrada. Identifique quando uma linha representa configuração estática e a outra fotograma de uma sessão. Não suponha que objetos de mesmo nome compartilham estado.
2. Investigue exemplos benignos, como o marcador de uma tarefa que aparece após a entrada. Um cliente não observou o marcador no instante em que o outro o viu? O resultado pode refletir fase da sessão ou cobertura diferente. Compare registros alinhados com a mesma referência de tempo, não duração de consulta ou ordem arbitrária dos logs.
3. Classifique cada diferença: demonstrada em observações comparáveis, diferença esperada de escopo, ou dados insuficientes. A ausência em um recorte parcial não demonstra remoção no servidor.
4. Diga qual observação mínima falta, sem tentar produzi-la: mesmo objeto lógico, mesma sequência de entrada, momento e contextos rotulados.

## Entrega

Linha por comparação com ambientes, evidência, lacuna e categoria. Exemplo: “O servidor registrou o marcador após entrar. O cliente só foi observado antes da entrada, portanto a diferença de estado não está demonstrada.” Não interprete omissão de evidência como falha de persistência.
