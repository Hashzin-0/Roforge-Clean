# Desabilitar uma caixa de seleção não deve apagar a preferência

Uma ferramenta de montagem permite mostrar a malha auxiliar. Essa preferência está marcada; quando não há objeto selecionado, a caixa deve ficar inativa e o efeito não pode aparecer. O StudioWidgets ilustra a diferença entre guardar a escolha do usuário e retornar outro valor enquanto o controle está desabilitado. Ao reabilitá-lo, retira a substituição do valor e volta a refletir a configuração guardada.

Separe o estado que a pessoa escolheu do valor que pode ser aplicado à cena naquele instante. Se ambos forem salvos como se fossem a mesma coisa, a pausa temporária pode gravar uma nova preferência que ninguém escolheu. O código legado também tem caminhos que notificam a mudança de valor efetivo; não suponha que só um clique da pessoa provoca esse tipo de sinal.

Para revisar, marque a opção, retire a seleção, mude para outro objeto que oferece suporte e confira se a preferência volta sem redescobrir o estado manualmente. Repita começando com a caixa desmarcada. A prévia só deve funcionar com seleção válida, mas a preferência guardada não deve se inverter durante a troca.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Corporation e colaboradores de StudioWidgets**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão c2be29292](https://github.com/Roblox/StudioWidgets/blob/c2be29292d3035b1d99e0d2b360d9594df97e9fc/src/LabeledCheckbox.lua); seções de referência: GetValue; SetDisabled; DisableWithOverrideValue. [Licença da fonte e desta edição: Apache-2.0](https://github.com/Roblox/StudioWidgets/blob/c2be29292d3035b1d99e0d2b360d9594df97e9fc/LICENSE). Cópia integral no arquivo `LICENCA-Apache-2.0.txt`.

[[00 Start Here/Home|Índice da coleção]]
