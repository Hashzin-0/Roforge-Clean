# Understanding the Lifecycle

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Michael_48, SirMallard e colaboradores de Iris. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/SirMallard/Iris/blob/1043909bccf0c532811d60f915a1ce1ec28db867/LICENSE.txt).
- **Versão original e nota:** [fonte fixada](https://github.com/SirMallard/Iris/blob/1043909bccf0c532811d60f915a1ce1ec28db867/docs/about/cycle.md).
- **Escopo:** documentação de Iris para ferramentas visuais desenvolvidas pela comunidade; o ciclo de Iris não descreve o cronograma oficial de renderização do motor.

[[00 Start Here/Home|Voltar ao índice]]

## Iris Lifecycle

Iris needs to run every frame, called the cycle, in order to update global variables and to
clean any unused widgets. This is equivalent to calling `ImGui::EndFrame()` for Dear ImGui,
which would then process the frame buffers ready for use. This order is important for Iris,
which by default uses the `RunService.Heartbeat` event to process this all on. Therefore, for
each frame, any Iris code must run before this event. It is possible to change the event Iris
runs on when initialising, but for most cases, `RunService.Heartbeat` is ideal.

Understanding this is the key to most effectively using Iris. The library provides a handy
`Iris:Connect()` function which will run any code in the function every frame before the
cycle. This makes it the most convenient. However, any functions provided here will also run
on the initialised event, `RunService.Heartbeat` here, so will run after physics and animations
are calculated. Thankfully, Iris does not constrain you to use only `Iris:Connect()`. You are
able to run Iris code anywhere, in any event, at any time. As long as it is consistent on
every frame, and before the cycle event, it will work properly. Therefore, it is very possible
to put Iris directly into your core game loops.
