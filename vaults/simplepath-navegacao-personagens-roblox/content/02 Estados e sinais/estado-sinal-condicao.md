# Distinguir obstáculos, atrasos e erros de rota

Ao ver o mascote parado, comece pela causa: uma chamada recente demais pode cair no limite de recálculo; outro caso é não haver caminho até o destino. Um agente que parou de avançar não é necessariamente um destino inalcançável. A opção de salto para tentar sair de um ponto parado é específica de Humanoid, não uma forma universal de mover qualquer modelo. Em um personagem próprio, distinguir os sinais de passagem, bloqueio e chegada deixa o controlador de movimento decidir como avançar.

## Sobre esta edição

Material documental baseado na revisão [`f072cb396`](https://github.com/grayzcale/simplepath/blob/f072cb39630c42ceb50fb993ef5862664a3234c7/docs/api-reference.md), de **grayzcale e colaboradores de SimplePath**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MIT](https://github.com/grayzcale/simplepath/blob/f072cb39630c42ceb50fb993ef5862664a3234c7/LICENSE); o texto da licença acompanha o cofre em `LICENCA-MIT.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Leitura da fonte

## Configuration

The settings below are default values that can be accessed directly from the SimplePath modulescript.

    *Changing default settings will only affect agents that don't already have overridden settings.*

    To override settings for a single agent, pass in a dictionary (with a setting as the key) to the constructor and include values in the dictionary to override. See constructor for more info.

### TIME_VARIANCE
&gt; `Settings.TIME_VARIANCE: number` [default: 0.07]

Represents the minimum time in seconds elapsed between Path.Run calls. The default setting is roughly 14 computations per second. This is necessary to allow the agent the freedom for movement (give the agent some time to reach the next waypoint before computing a new path).

### COMPARISON_CHECKS
&gt; `Settings.COMPARISON_CHECKS: number` [default: 1]

During pathfinding, in the case where the agent is stationary at the same position for 1 + COMPARISON_CHECKS consecutive Path.Run calls, the agent attempts to avoid the obstruction by jumping. This is necessary in order to prevent the agent from being at rest for infinity (unless otherwise moved by an external object).

### JUMP_WHEN_STUCK
&gt; `Settings.JUMP_WHEN_STUCK: boolean` [default: true] [humanoid only]

`Settings.JUMP_WHEN_STUCK` is directly dependant on `Settings.COMPARISON_CHECKS`. If this is false, the agent will not attempt to jump.

    Overriding this setting to `false` will prevent the agent from jumping which can cause the agent to remain at rest for infinity. Do not disable this setting without properly handling it using ErrorType.AgentStuck.

## ErrorTypes

1. This code block will run whenever there's a ComputationError.

    Use ErrorTypes to determine the type of error received from the Path.Error event. For additional debug options, see Path.LastError.

### LimitReached
&gt; `ErrorType.LimitReached: ErrorType and string`

The elapsed time between Path.Run calls is less than Settings.TIME_VARIANCE. For stability purposes, this error is invoked after `Path:Run()` yields for Settings.TIME_VARIANCE.

It is recommended to avoid depending on this ErrorType.

### TargetUnreachable
&gt; `ErrorType.TargetUnreachable: ErrorType and string`

Target is unreachable.

### ComputationError
&gt; `ErrorType.ComputationError: ErrorType and string`

Path computation failed.

### AgentStuck
&gt; `ErrorType.AgentStuck: ErrorType and string`

Agent is stuck (possibly due to an obstruction of some kind).

    This is different from Path.Blocked in the sense that it is detected by SimplePath itself when the agent does not move for Settings.COMPARISON_CHECKS + 1 consecutive Path.Run calls.

## StatusTypes

Read the Path.Status property to get the current Path status.

### Idle
&gt; `StatusType.Idle: StatusType and string`

Path is in idle state.

### Active
&gt; `StatusType.Active: StatusType and string`

Path is in active state.

## Path

#### Constructor

&gt; `<Path> SimplePath.new(agent: model, agentParameters: Dictionary or nil, override: Dictionary or nil)`

Creates a new Path object using the `agent` with optional `agentParameters`. Pass in `override` as a dictionary that includes a setting and its overridden value.

    `SimplePath.new()` is a constructor that creates a new Path and it should only be created once per agent. You can call `Path:Run()` on the same Path object multiple times without having to create a new Path every time you need to do pathfinding.

    Use agent parameters for custom characters to compute the best path. Find out more about agent parameters and how to use them at Roblox Developer Hub.

    Refine the path computation further by using pathfinding modifiers. To use this feature with SimplePath, Simply include modifier data in `agentParameters` normally. Find out more about pathfinding modifiers at Roblox Developer Hub.

### Properties

#### Visualize
&gt;`Path.Visualize: boolean` [default: false]

Set this property to `true` before the first `Path:Run()` to visualize waypoints.

#### Status
&gt;`Path.Status: SimplePath.StatusType` [readonly]

Returns the current StatusType of Path.

    This will return `SimplePath.StatusType.Idle` always for non-humanoids since pathfinding for a non-humanoid is meant to be handled manually.

#### LastError
&gt;`Path.LastError: SimplePath.ErrorType` [readonly]

Returns the last ErrorType.

### Methods

#### Run
&gt;`<boolean> Path:Run(target: Vector3 or BasePart)`

This method returns `true` if the computation was successful. If it returns `false`, the Path.Error event is fired with a ComputationError. This method automatically yields if the elapsed time between consecutive calls is less than Settings.TIME_VARIANCE.

#### Stop
&gt;`<void> Path:Stop()`

Stops the navigation of the current Path if Path.Status is in an active state and fires the Path.Stopped event.

    This method cannot be used for non-humanoids since pathfinding is meant to be handled manually.

#### Destroy
&gt;`<void> Path:Destroy()`

Destroy Path.

### Events

#### Reached
&gt;`<RBXScriptSignal> Path.Reached(agent: model, finalWaypoint: PathWaypoint)`

This event is fired after the `agent` reaches its target and returns the final `PathWaypoint`.

    Find out more about `PathWaypoint` at Roblox Developer Hub.

#### WaypointReached
&gt;`<RBXScriptSignal> Path.WaypointReached(agent: model, last: PathWaypoint, next: PathWaypoint)`

This event is fired every time the next `PathWaypoint` is reached.

    Make use of this event when pathfinding for non-humanoids.

    For stabililty purposes, this event will **not** fire for the second-last waypoint when used for Humanoids.

#### Blocked
&gt;`<RBXScriptSignal> Path.Blocked(agent: model, blocked: PathWaypoint)`

`blocked` is a `PathWaypoint` such that: `currentWaypoint.Index <= blocked.Index <= currentWaypoint.Index + 1`.

#### Error
&gt;`<RBXScriptSignal> Path.Error(error: ErrorType and string)`

Fires when an error from any of the ErrorTypes occurs.

#### Stopped
&gt;`<RBXScriptSignal> Path.Stopped(agent: model)`

Fires after `Path:Stop()` is called.

    Just like the Path.Stop method, this event should only be used for humanoids.

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
