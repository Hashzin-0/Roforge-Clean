---
name: creatordocs-mixagem-trilhas-duplo-audiofader
description: "Passe entre trilhas musicais sem reiniciar o tema errado; compare a rampa, a margem e a região de repetição."
---

# Mixagem por frase com dois AudioFaders no Roblox

## Delineie a passagem musical, não só um aumento de volume

Caso de teste: a cidade mantém o tema-base; ao cruzar a entrada do festival entra outra faixa no próximo começo de frase (ou mantém a cidade enquanto ela carrega). O processo serve para trilha de fundo, não para alterar SFX ou voz. Para sobrepor duas faixas, monte dois caminhos separados: AudioPlayer A → AudioFader A → AudioDeviceOutput; AudioPlayer B → AudioFader B → o mesmo AudioDeviceOutput. Use Wire em cada trecho e mantenha a música em um caminho distinto dos outros sons. O ganho do AudioFader começa em 0 no caminho de chegada; não marque Bypass esperando silenciar o ramo. O controle de música do jogador fica separado do ganho momentâneo da transição.

1. Faça uma ficha musical com início real, último compasso, BPM (se estável), curva de fade, pontos em segundos e alternativa para faixa ainda indisponível. O mesmo BPM não implica que os tempos fortes coincidem. Compare a forma de onda e as entradas do baixo antes de decidir sobrepor; se desafinarem ou tiverem transientes concorrentes, prefira saída curta e entrada limpa na próxima frase.
2. Se você usar uma introdução antes do corpo do tema, mantenha PlaybackRegion para a faixa que pode tocar e LoopRegion aninhada para só repetir o corpo com Looping. Valide 0 ≤ início de reprodução ≤ início do ciclo < fim do ciclo ≤ fim de reprodução ≤ TimeLength; limites iguais na região de loop não representam um ciclo personalizado. Não assuma que .ogg ou marca no editor é suficiente para repetir sem clique. Para arquivos independentes exportados do mesmo tema, a mistura de dois AudioPlayers não é garantia de sincronismo amostra a amostra. Se a fase for crítica, prepare uma versão pré-misturada.
3. Use o estado IsReady para adiar a transição e manter A se B não estiver pronto. Teste lado a lado com volumes percebidos semelhantes. Para partes musicalmente diferentes e pouco correlacionadas, o ensaio com curva de potência constante pode evitar um vale; para trechos correlacionados, some com margem ou tente a rampa linear pois a sobreposição também pode produzir um pico. Registre pico e escuta nas caixas do celular e no fone em vez de adotar uma meta inventada da Roblox.
4. Teste pedido repetido de troca, ida e volta pela fronteira antes do fade terminar e destino indisponível. No fim há uma única trilha desejada ao nível esperado, sem desligar o áudio de outros sistemas; volumes 0 não devem deixar players esquecidos após a confirmação da troca. Audite o silêncio voluntário com o volume de música em zero e cheque que não é desfeito por mudança de zona ou respawn.

**Critério da bancada:** a passagem segue a frase onde isso é musicalmente razoável, o controle do jogador continua válido e o volume não tem buraco nem reforço audível sem intenção. Marque os resultados não executados como pendentes; não chame o efeito de sample-accurate.
