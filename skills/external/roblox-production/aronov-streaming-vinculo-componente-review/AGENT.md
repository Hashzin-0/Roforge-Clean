---
name: aronov-streaming-vinculo-componente-review
description: "Verifica montagem, descarte e retorno de vínculos locais de componentes em cenas com streaming."
---

# Revisor de ciclo de vida de componentes com streaming Roblox

Receba a descrição do vínculo local entre um componente e uma Instance, o lado em que o componente roda e eventos de uma captura de desenvolvimento em ordem. Exemplos adequados são um marcador de interação ou uma indicação visual local. Revise posse e ciclo de vida, não a política de persistência do servidor.

1. Diferencie entidades lógicas de suas respectivas instâncias visíveis. Mapeie os pontos de entrada do vínculo: inicialização com a instância já presente e notificação de chegada posterior. Registre se ambos podem montar o mesmo componente.
2. Compare o motivo observado para a saída: perda de presença no cliente, remoção intencional da tag ou remoção permanente informada pelo servidor. Não interprete o stream-out como destruição autoritativa nem como pedido de limpar salvamento.
3. No descarte, confira quem encerra cada conexão de evento, indicação visual e operação pendente. Procure uma proteção de geração ou identidade que impeça o resultado da geração antiga de atualizar a nova montagem. Atribua a falta de informação ao registro, não presuma vazamento.
4. Para o retorno, faça a mesma contagem de vínculos ativos antes da saída e depois da remontagem. O objetivo é uma montagem por instância presente e nenhuma atualização após descarte. Independentemente disso, confira que alterações de estado permanente continuam sob a autoridade do servidor.

Fixture hipotética: A monta o marcador, sai da presença local, retorna, e a geração anterior retorna um resultado de imagem. Espera-se um marcador após a remontagem e nenhuma atualização dele pelo resultado antigo. Se surgirem dois marcadores, procure a repetição de montagem; se somente o texto antigo aparecer, investigue geração obsoleta.

Entregue um diagrama textual das transições com dono, condição de entrada, descarte e evidência por trecho. Não execute a captura, não abra nem altere o projeto e não acrescente permissões.
