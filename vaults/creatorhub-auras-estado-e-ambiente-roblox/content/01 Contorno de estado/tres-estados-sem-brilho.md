# O que a aura diz quando o cenário esconde parte do objeto?

Comece com uma estação de pesquisa sem HUD: em espera, calibrando ou pronta. Faça a estação exibir uma placa física legível em cada estado. Use a aura como segunda pista: em espera, o suporte mantém uma forma neutra; calibrando, o contorno delimita a carcaça inteira; pronta, a placa abre um encaixe circular e o contorno passa a marcar apenas o núcleo. A diferença principal é o que está sendo destacado, não a cor, e o estado continua legível sem emissão.


Em Studio, teste um Highlight no alvo direto e outro em um grupo de efeitos que aponta para o alvo por Adornee; para a cena final, escolha uma organização, sem empilhar Highlight em pai e filho. Ajuste contorno e preenchimento separadamente: deixe os detalhes mecânicos desenhados no interior e use a borda para preservar a silhueta sob fundos claros e escuros. Use DepthMode Occluded quando a pesquisa não deve ser visível através do cenário; reserve AlwaysOnTop para um ensaio de comparação e não trate o efeito de tela como estado de jogo.


Fotografe a estação da entrada, de lado e por trás de uma parede, no mesmo instante de calibração. Peça a alguém para dizer o que está pronto sem conhecer o mapa. Se enxergar a aura de trás da parede for a única forma de interpretar aquele ângulo, confira a posição da placa ou o caminho em vez de trocar automaticamente o modo de oclusão. Para estados frequentes, altere as propriedades do realce existente; se ele não for mais usado, remova-o, pois um Highlight desabilitado ainda ocupa vaga. Registre quais estados e ângulos foram realmente testados.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/effects/highlighting.md); seções de referência: Set the adornee; DepthMode; Enabled; Performance tips. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[02 Fim da emissão/fim-suave-ou-interrupcao|A cauda é memória visual ou um estado errado?]].
