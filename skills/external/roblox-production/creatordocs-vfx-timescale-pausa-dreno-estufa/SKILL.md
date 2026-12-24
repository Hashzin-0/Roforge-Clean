---
name: creatordocs-vfx-timescale-pausa-dreno-estufa
description: "Separe congelamento visual, interrupção de novos nascimentos e limpeza ao trocar o modo de uma demonstração cenográfica."
---

# Pausar ou drenar partículas ao mudar o estado de uma estufa

Uma estufa exibe pólen decorativo quando está em operação. A pessoa pode pausar a demonstração para inspecionar o plantio ou encerrá-la deixando a nuvem sumir. Se você tratar toda interrupção como “desligar o emissor”, a retomada e o encerramento vão parecer o mesmo comando.

1. Em uma cópia da cena, isole um emissor com imagem própria estática e deslocamento claramente visível contra a régua. Fixe Lifetime, Speed e Rate para que o mesmo piloto gere uma amostra inicial reconhecível. Mantenha câmera e peça paradas. Defina os rótulos separadamente: pausa preserva o quadro, encerrar impede nascimentos e espera a cauda, limpar descarta a coorte forçosamente se o projeto realmente pedir corte.
2. No controle de pausa, detenha nascimentos com **Enabled = false** e compare **TimeScale = 0** com TimeScale 1; siga apenas as partículas que já estavam visíveis. Em zero, o relógio do efeito congela; isso não é o mesmo que permitir que a nuvem se dissipe. Se precisa de retomada, marque o estado preservado e compare quando o relógio voltar, sem iniciar uma nova coorte antes de reconhecer a antiga.
3. Para encerrar, use **Enabled = false** com TimeScale de volta a 1. Desse modo as partículas existentes ainda podem envelhecer e sumir. Se a experiência congela primeiro e depois muda para “encerrar”, deve **recuperar o relógio** para drenar, ou escolher conscientemente a limpeza existente do projeto. Desabilitar um emissor já congelado não é evidência de que a nuvem terminou.
4. Faça uma comparação à parte em TimeScale de 0,5: a referência documenta meia velocidade do efeito. Registre deslocamento/aspecto num intervalo e depois refaça na mesma qualidade. Não suponha pelo gráfico quantas partículas novas são renderizadas em baixa qualidade nem converta o tempo total do jogo em tempo do emissor.
5. Entregue tabela estado → emissão, relógio, destino da coorte antiga e próxima indicação visual. Nenhuma escolha depende de script deste pacote. Se a pausa cognitiva do menu pretende tirar distrações, prefira um estado estático de UI validado, não um conjunto de partículas em destaque congelado sobre a leitura.
