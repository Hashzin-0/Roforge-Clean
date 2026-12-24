# Tweens

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Daniel P H Fox (Elttob). Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/docs/tutorials/animation/tweens.md).

[[00 Start Here/Home|Voltar ao índice]]

Animation and graph showing basic tween response. *(ilustração disponível na origem)*

Tweens follow the value of other state objects using a pre-made animation curve.
This can be used for basic, predictable animations.

-----

## Usage

To create a new tween object, call `scope:Tween()` and pass it a state object to
move towards:

```lua
local goal = scope:Value(0)
local animated = scope:Tween(goal)
```

The tween will smoothly follow the 'goal' state object over time.

As with other state objects, you can `peek()` at its value at any time:

```lua
print(peek(animated)) --> 0.26425...
```

To configure how the tween moves, you can provide a TweenInfo to change the
shape of the animation curve. It's optional, and it can be a state object if
desired:

```lua
local goal = scope:Value(0)
local style = TweenInfo.new(0.5, Enum.EasingStyle.Quad)
local animated = scope:Tween(goal, style)
```

You can use many different kinds of values with tweens, not just numbers.
Vectors, CFrames, Color3s, UDim2s and other number-based types are supported;
each number inside the type is animated individually.

```lua
local goalPosition = scope:Value(UDim2.new(0.5, 0, 0, 0))
local animated = scope:Tween(goalPosition, TweenInfo.new(0.5, Enum.EasingStyle.Quad))
```

-----

## Time

The first parameter of `TweenInfo` is time. This specifies how long it should
take for the value to animate to the goal, in seconds.


Animation and graph showing varying TweenInfo time. *(ilustração disponível na origem)*

-----

## Easing Style

The second parameter of `TweenInfo` is easing style. By setting this to various
`Enum.EasingStyle` values, you can select different pre-made animation curves.


Animation and graph showing some easing styles. *(ilustração disponível na origem)*

-----

## Easing Direction

The third parameter of `TweenInfo` is easing direction. This can be set to one
of three values to control how the tween starts and stops:

- `Enum.EasingDirection.Out` makes the tween animate out smoothly.
- `Enum.EasingDirection.In` makes the tween animate in smoothly.
- `Enum.EasingDirection.InOut` makes the tween animate in *and* out smoothly.


Animation and graph showing some easing directions. *(ilustração disponível na origem)*

-----

## Repeats

The fourth parameter of `TweenInfo` is repeat count. This can be used to loop
the animation a number of times.

Setting the repeat count to a negative number causes it to loop infinitely. This
is not generally useful for transition animations.


Animation and graph showing various repeat counts. *(ilustração disponível na origem)*

-----

## Reversing

The fifth parameter of `TweenInfo` is a reversing option. When enabled, the
animation will include a reverse motion, before snapping to the goal at the
end.

This is not typically useful.


Animation and graph toggling reversing on and off. *(ilustração disponível na origem)*

-----

## Delay

The sixth and final parameter of `TweenInfo` is delay. Increasing this delay
adds empty space before the beginning of the animation curve.

It's important to note this is *not* the same as a true delay. This option does
not delay the input signal - it only makes the tween animation longer.


Animation and graph showing varying delay values. *(ilustração disponível na origem)*

-----

## Interruption

Because tweens are built from pre-made, fixed animation curves, you should avoid
interrupting those animation curves before they're finished.

Interrupting a tween halfway through leads to abrupt changes in velocity, which
can cause your animation to feel janky:


Animation and graph showing a tween getting interrupted. *(ilustração disponível na origem)*

Tweens also can't track constantly changing targets very well. That's because
the tween is always getting interrupted as it gets started, so it never has time
to play out much of its animation.


Animation and graph showing a tween failing to follow a moving target. *(ilustração disponível na origem)*

These issues arise because tweens don't 'remember' their previous velocity when
they start animating towards a new goal. If you need velocity to be remembered,
it's a much better idea to use springs, which can preserve their momentum.
