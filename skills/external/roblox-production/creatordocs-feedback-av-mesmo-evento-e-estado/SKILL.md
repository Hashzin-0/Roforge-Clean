---
name: creatordocs-feedback-av-mesmo-evento-e-estado
description: "Fluxo de um evento lógico para textura, etiqueta sonora, silêncio e movimento acessível, com captura separada da medição no arquivo."
---

# Sincronizar som e imagem pelo mesmo resultado no Roblox

**Imagem e som comunicam o resultado; não produzem o resultado.** Use atualização de inventário como recorte: clique em Salvar → Aguardando, a operação responde → Confirmado ou Não salvo. O clique não confirma uma operação que ainda não terminou. A transição do painel e o fim de um som também não confirmam.

1. Escreva os três estados em texto. Associe uma forma distinta a cada resultado e planeje um evento local único, identificado pela tentativa, para acionar tanto a imagem quanto a pista de áudio. Descarte duplicatas ou respostas que não pertencem mais à tentativa ativa.
2. Para o frame inicial do resultado, aplique texto e glifo imediatamente no cliente, preserve foco e contraste. Num modo normal você pode mostrar um contorno com fade curto; se GuiService.ReducedMotionEnabled estiver ativo, não mova nem pulse a interface. A forma e o texto continuam suficientes sem cor, som ou movimento.
3. Use um som curto de interface com o primeiro trecho proeminente perto do início. Compare a forma de onda antes de substituir um efeito curto por uma amostra com silêncio no começo. No fluxo de áudio 2D documentado, AudioPlayer e AudioDeviceOutput podem ser ligados por Wire; no legado, confira Sound.IsLoaded. Para AudioPlayer, use IsReady como verificação do recurso antes de disparar. Não atrase a confirmação visual nem reproduza uma confirmação atrasada quando o arquivo finalmente carregar. Mantenha controle de volume de feedback separado da música.
4. O evento lógico compartilhado não garante simultaneidade acústica e visual. Valide o instante do primeiro quadro legível e o primeiro som realmente ouvido numa gravação autorizada, sem usar somente IsPlaying, tempo de Tween ou o pico da forma de onda como prova de saída. Um pico no arquivo informa a edição do efeito, não prova o horário de renderização ou saída do aparelho.
5. Ensaios: inicialização a frio, mudo, movimento reduzido, resposta fora de ordem, duas ativações rápidas e foco por teclado/toque. Use um alvo interno, não norma, como diferença menor que 50 ms em condição local estável, com métricas por dispositivo; se não houver captura do som, escreva “latência não medida”. Para mudo, confirme que o resultado é distinguível pela forma/rótulo; nunca marque como erro só porque o efeito não tocou.
6. Entregue contrato evento → estado, os arquivos de som e de imagem com direitos, e medições com hipótese e método. Não publique um AssetId de áudio automaticamente e não conte duas pistas de um kit como novos kits.
