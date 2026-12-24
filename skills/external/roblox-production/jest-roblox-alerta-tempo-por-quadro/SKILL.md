---
name: jest-roblox-alerta-tempo-por-quadro
description: "Prove o instante de abertura, cancelamento e encerramento de avisos Roblox com relógio falso por quadro no Jest Roblox."
---

# Testar o tempo de um aviso sem depender do relógio real

## Quando usar

Um aviso de entrega some após um intervalo. Ao encadear dois avisos, o temporizador do primeiro apaga o segundo. O teste anterior só drenava todos os alarmes; era incapaz de mostrar qual aviso estava vivo em cada ponto.

## Procedimento

1. Registre a regra: antes de vencer o prazo, o aviso atual permanece; depois de vencer, só ele pode encerrar. Defina se a regra depende de tempo lógico contínuo ou se agendar no próximo quadro muda o que se observa.
2. Use temporizadores falsos no cenário que depende deles. O padrão contínuo é útil para testar a regra matemática. Quando interessa a fila por quadros, configure `setEngineFrameTime` em milissegundos e declare a duração de quadro simulada. Não use essa simulação para afirmar FPS fixo no Roblox real.
3. Meça antes e depois do limite com `advanceTimersByTime`. No modo por quadros, até um avanço solicitado de zero pode processar o próximo quadro, conforme a revisão documentada. Não use “zero” como prova de que nada deve ocorrer. Confira o callback e a identidade do aviso que ele recebeu.
4. Se um callback agenda o próximo alarme, avançar em passos ou drenar apenas os pendentes atuais preserva marcos do cenário. Drenar tudo pode esconder o erro ou repetir indefinidamente. Deixe claro como o cenário descarta seu próprio alarme e devolve o relógio padrão ao encerrar.

## Caso de verificação proposto

Enfileire A, substitua por B um quadro antes de A vencer e avance até o marco de A. B ainda aparece. Depois avance até o marco de B e verifique um único encerramento. Rode uma variação com quadro mais longo e compare a ordem, não uma taxa de quadros que não foi medida.

## Origem

[Referências, autoria e alterações](SOURCE.md) · [Licença MIT](LICENSE.txt). Guia documental sem exemplos executáveis. O teste de jogo é proposto, não executado no Roblox Studio.
