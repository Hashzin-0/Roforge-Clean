---
name: creatordocs-audioecho-isolar-intervalo-realimentacao
description: "Isole atraso, ganho da repetição e realimentação de AudioEcho com um pulso seco, uma saída e dois intervalos conhecidos."
---

# Ajustar o eco de um sinal sonoro sem mascarar a segunda pista

Na tela de votação, o eco do primeiro clique parece uma segunda ação. Para corrigir sem abafar o som principal, separe o instante da repetição de seu volume e do número de repetições.

1. Use um clique curto próprio/autorizado, sem música e sem eco gravado. Numa cena de teste já preparada, faça um trajeto de áudio 2D com AudioPlayer → AudioEcho → AudioDeviceOutput, por Wire, com **uma única saída** audível. Remova da comparação qualquer trajeto direto paralelo. Use volume de monitoração baixo; trabalhe com um clique por observação, em intervalos largos.
2. Compare a passagem com Bypass ativo e depois inativo. No teste de eco, use DelayTime = 0,25 s, **Feedback = 0**, DryLevel = −12 dB e WetLevel = −18 dB como valores iniciais. No AudioEcho modular, feedback zero permite uma repetição; não significa silenciar a via processada. O evento direto marca 0 e a repetição nominal chega 250 ms depois. Se escutar mais, confira o arquivo original e os caminhos paralelos.
3. Mantendo o mesmo intervalo, aumente Feedback para 0,35. Procure repetições mais fracas separadas pelo mesmo intervalo, conforme o sinal e o nível de escuta permitirem. Não tente contar repetições inaudíveis. Depois restaure Feedback a zero e troque DelayTime para 0,40 s: a repetição se desloca para 400 ms sem que você precise aumentar seu nível. Espere o eco anterior terminar e estabilize os valores antes da nova tomada.
4. Sobreponha, agora, um segundo sinal seco distinto 250 ms após o primeiro. Compare uma captura com o atraso original e outra com o atraso a 400 ms. Se a segunda pista some somente quando o retorno coincide com ela, reduza WetLevel e preserve o direto; se o problema for uma sucessão de cópias, reveja Feedback. Não use ganho maior como substituto de inteligibilidade.
5. Entrega: tabela com horário do sinal seco, do primeiro eco e da segunda pista, mistura usada e decisão para o jogo. Esses milissegundos são referências relativas dentro do mesmo trajeto, não uma medição da latência do hardware.
