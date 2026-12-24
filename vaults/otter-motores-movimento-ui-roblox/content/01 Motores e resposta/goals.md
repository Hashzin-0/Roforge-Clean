# Goals

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Roblox Corporation e colaboradores de Otter. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/Roblox/otter/blob/0f708f43fd7037418974934ee0a668c1c807015e/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/Roblox/otter/blob/0f708f43fd7037418974934ee0a668c1c807015e/docs/usage/goals.md).
- **Escopo:** documentação da biblioteca na revisão fixada; trechos de instalação e componentes dinâmicos do site não acompanham a nota. Não é garantia universal de desempenho ou disponibilidade de versões posteriores.

[[00 Start Here/Home|Voltar ao índice]]

**Goals** are what you use to tell [[01 Motores e resposta/motors|motors]] what to move towards. There are two kinds of goals: spring *(referência não incluída)* and instant *(referência não incluída)* goals. Spring goals replicate the motion of a spring, and allow you to specify a frequency and a damping ratio. Instant goals immediately move the motor to a value, and are useful for resetting a motor's value.

Goals are given to a motor using the motor's `setGoal` method. For group motors, you can specify a different goal for each value.

## Spring goals

Spring goals use a model of a physical spring to animate towards a value over time. Spring goals animate faster for larger values automatically - moving over a small distance will visually move slower than moving over a large one. They also preserve velocity and will take time to decelerate. These two properties make your user interface feel more realistic and fluid.

Spring goals are created using the `Otter.spring` constructor. This constructor takes two arguments: the value to move towards and an optional table of parameters. This table supports two sets of configurations:

1. `frequency` and `dampingRatio`
    * `frequency`: A number that represents how quickly the spring responds to changes. Higher values move faster, lower values move slower. Defaults to 1.
    * `dampingRatio`: A number that represents how dampened the spring is. Defaults to 1.
2. `stiffness`, `damping` and `mass`
    * `stiffness`: influences the number of “bounces” in the animation.
    * `damping`: influences the level of spring in the animation.
    * `mass`: influences the speed of the animation and height of the bounce.

## Instant goals

Instant goals immediately move the motor to the goal. They're useful for resetting a value so that you can animate it again.

Instant goals are created using the `Otter.instant` constructor. This constructor takes one argument: the value to jump to.

> Nota editorial: este capítulo da versão fixada enumera spring e instant. A referência de API desta mesma versão também documenta ease.
