---
name: creatordocs-audioanalyzer-medidor-interface
description: "Distingue RMS, pico e espectro e posiciona o medidor no grafo de áudio."
---

# Medidor local de áudio para UI Roblox

Use para mostrar o nível de uma trilha ou efeito do próprio jogo. Não lide com microfone, chat de voz, gravação ou telemetria externa.

1. Desenhe o caminho audível e um ramo separado desde a origem até a entrada do AudioAnalyzer. O analisador é um ponto terminal de medição, não um componente que encaminha som. Registre se o medidor fica antes ou depois do ajuste de ganho.
2. Amostre RmsLevel no cliente para uma indicação estável e PeakLevel, se necessário, para destacar transientes. As propriedades não disparam eventos Changed; limite a frequência de atualização da UI e encerre a amostragem quando o painel fechar.
3. Desative SpectrumEnabled se o medidor só mostrar amplitude. Se o desenho usar faixas, documente a troca entre resolução e tempo de resposta em vez de escolher a maior janela por padrão.
4. Diferencie silêncio legítimo, origem indisponível, ausência de Wire e medição do lado servidor. Um nível igual a zero não prova qual condição ocorreu.

Fixture proposta: use uma trilha autorizada com silêncio e um pico curto. Compare ganho zero antes e depois do ramo de medição. Ao fechar, reabrir e desconectar a origem, o indicador não pode manter o pico anterior como valor atual.

Entregue hipóteses, evidência necessária e limites do teste. O cenário é proposto; esta skill não instala ferramentas nem concede permissões.
