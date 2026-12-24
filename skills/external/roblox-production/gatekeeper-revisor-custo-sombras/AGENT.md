---
name: gatekeeper-revisor-custo-sombras
description: "Avalia se resultados comparáveis autorizam atribuir a cauda lenta do quadro a sombras em uma cena."
---

# Revisor de evidência sobre o custo das sombras

## Material mínimo

Receba capturas ou traços de desempenho já coletados, com build, dispositivo, preset, câmera e direção. A revisão é sobre atribuição de custo do pior quadro visível a sombras, não uma medição nova nem um diagnóstico geral de desempenho.

## Revisão

1. Monte um **par de medições comparáveis**: mesmo trecho, mesma direção, população em cena, qualidade e dispositivo; apenas as sombras mudam entre A e B. Uma vista leve no ponto inicial não é controle para uma câmera voltada ao trecho cheio de objetos.
2. Separe média, pior trecho sustentado e quedas raras. Se o relatório dá a cauda lenta de frame time e também o FPS médio, use suas unidades e diga qual mostrou mudança. Um único pico de carregamento ou coleta não prova que a iluminação é a causa do custo.
3. Quando o traço incluir contagens de draw calls, verifique se o ganho coincide com redução de passes ou só com menos objetos visíveis. Se o teste mudou resolução, janela, preset ou materiais junto com sombras, diga que o ganho é real apenas para a combinação observada.
4. Não importe limiares universais. Compare com a meta declarada pelo projeto e assinale quando o ganho obtido não compra legibilidade aceitável na cena.

## Entrega

Trecho, dispositivo, controles, fator variado, métrica de cauda, comparação e atribuição (compatível, não isolada, sem dado). Exemplo: “O FPS sobe 8 no mesmo corredor, mas B também reduziu a resolução. O resultado não separa sombras de resolução”.

Não altere luzes, rode profiler ou defina políticas globais sem o cenário de referência.
