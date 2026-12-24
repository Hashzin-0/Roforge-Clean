# Mover um modelo que não tem Humanoid

O módulo pode calcular uma rota para um modelo sem Humanoid, mas alguém ainda precisa executar o movimento. No primeiro exemplo da fonte, o modelo visual interpola a peça principal até um waypoint e só depois sinaliza que está pronto para avançar. A chegada final e a passagem por um waypoint intermediário são callbacks diferentes. O segundo exemplo também trata rota bloqueada e erro; não confunda esse pedido de recálculo, que carrega um destino, com o avanço para o waypoint já escolhido. O terceiro exemplo move a peça diretamente: serve para inspecionar a sequência, não para prometer uma animação suave. Material descritivo dos exemplos da fonte; nenhum modelo ou script foi carregado no Studio.

## Sobre esta edição

Material documental baseado na revisão [`f072cb396`](https://github.com/grayzcale/simplepath/blob/f072cb39630c42ceb50fb993ef5862664a3234c7/docs/examples/non-humanoid.md), de **grayzcale e colaboradores de SimplePath**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MIT](https://github.com/grayzcale/simplepath/blob/f072cb39630c42ceb50fb993ef5862664a3234c7/LICENSE); o texto da licença acompanha o cofre em `LICENCA-MIT.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Leitura da fonte

Comparação editorial dos exemplos, em português:

1. **Avanço visual por waypoint:** o destino do movimento é a próxima posição indicada pela rota. Ao chegar a essa posição o controlador pode continuar; o término da rota encerra o percurso.
2. **Alvo móvel e bloqueio:** uma interpolação ainda precisa terminar antes de reportar progresso. Se o trajeto fica obstruído, há uma etapa distinta de recomputação. O último waypoint tem tratamento próprio.
3. **Percurso sem interpolação:** o terceiro exemplo aplica posições diretamente à peça principal; esse tipo de visualização não representa o deslocamento contínuo de um personagem.

No material original, os exemplos usam uma peça principal no modelo. O cofre oferece a comparação, não o exemplo executável nem o vídeo.

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
