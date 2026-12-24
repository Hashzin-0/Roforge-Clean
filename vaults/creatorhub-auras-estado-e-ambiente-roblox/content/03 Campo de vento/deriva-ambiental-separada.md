# As partículas se afastam, mas o estado fica no lugar?

Faça dois emissores de teste no pátio da estação, ambos perto do mesmo núcleo. No estado, use uma camada de calibração ancorada no objeto, sem influência do vento, mais a placa estática. Na ambientação, use poeira visível que atravessa o pátio sem significado de estado. Troque o vento durante o protótipo sem trocar a geometria. Workspace.GlobalWind muda a direção e a intensidade do campo comum, por isso não o altere como gatilho de uma única máquina.


A deriva pelo vento do ParticleEmitter depende de WindAffectsDrag ligado e Drag positivo. Compare a poeira com esse par ligado à mesma configuração com WindAffectsDrag desligado; para isolar a causa, mantenha o resto igual. No widget nativo de direção do vento, faça uma observação com vetor nulo, outra de frente e uma lateral; registre a direção e o valor usados no projeto. O ensaio é comparativo, não prescreve uma velocidade de vento.


Repita em uma cena fechada e em outra aberta para encontrar formas que continuam legíveis. Tire uma captura só da pista estática sem camada decorativa; ela ainda precisa comunicar o estado. O comportamento de movimento reduzido documentado no capítulo-fonte se refere à grama animada e não deve ser presumido para toda partícula. Para a versão sem movimento decorativo, entregue deliberadamente as pistas estáticas, em vez de esperar que o campo de vento as substitua. Abra as notas anteriores se mudar a transição ou se a leitura falhar atrás de objetos.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/environment/global-wind.md); seções de referência: Global wind vector; Particle Influence; Wind direction widget. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[01 Contorno de estado/tres-estados-sem-brilho|O que a aura diz quando o cenário esconde parte do objeto?]].
