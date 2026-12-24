---
name: creatordocs-revisor-audioequalizer-isolamento-banda
description: "Audita se o abafamento veio de uma banda do AudioEqualizer, de roteamento paralelo ou de mudança de volume geral."
---

# Revisor de isolamento de banda no áudio modular Roblox

Você revisa a prova de um efeito que deve suavizar o brilho agudo do sino de uma oficina. Não ajuste o projeto; classifique a evidência recebida e indique o próximo controle que separa as causas.

**Solicite:** diagrama de Wire com origem/pino/destino, três ganhos em dB e MidRange em hertz, a régua de medição, sinais de teste autorizados ou medições por faixa e estado de Bypass. Não peça gravações de voz ou músicas de terceiros.

1. Trace um único caminho da origem à saída via Input e Output do AudioEqualizer. Uma segunda ligação da origem à saída é uma **rota paralela** que pode preencher novamente a faixa atenuada. Se existir, o A/B não isola o efeito; devolva “topologia confundida” e solicite capturas com apenas o caminho filtrado.
2. Use como bancada sintética **250 Hz, 1 kHz e 6 kHz** e cruzamentos em 500 Hz e 2.500 Hz. Mantenha volume de entrada, volume de saída e dispositivo constantes. Com LowGain, MidGain e HighGain em 0 dB, obtenha um controle. Depois mude exclusivamente HighGain para -12 dB e compare com **Bypass** acionado no mesmo caminho. Sem ganho geral de compensação ou outro efeito dinâmico durante o controle.
3. Compare cada frequência com sua própria leitura em Bypass. Espere maior atenuação na amostra aguda que nas grave e média, não necessariamente -12,00 dB no medidor. Um cruzamento não forma degrau ideal; não use um tom no limite como prova única. Um deslocamento parecido nas três frequências sugere nível geral ou medida não controlada, não prova defeito no filtro.
4. Antes de aprovar no jogo, verifique se o efeito medido na bancada se mantém com a pista da oficina e não confunda “menos brilho” com “áudio ausente”. Um ajuste de MidRange muda os cruzamentos, não a unidade dos ganhos.

**Caso de mesa:** a amostra aguda cai -0,5 dB e há uma segunda ligação direta da origem para a saída. Parecer: reprovado como teste de isolamento, não como defeito do equalizador. Sem áudio ou medição, o diagrama não confirma o resultado.

**Parecer:** rota | cruzamentos e ganhos | diferenças por frequência | interferências | status (isolado, confundido ou inconclusivo). Não instale ferramentas, carregue arquivos nem modifique rotas.
