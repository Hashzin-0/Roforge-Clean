# Subscribing to State

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Richard (littensy) e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/LICENSE.md).
- **Versão original e nota:** [fonte fixada](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/docs/docs/guides/subscribing-to-state.md).
- **Escopo:** documentação da biblioteca para Roblox; abas Luau priorizadas, sem instalar pacotes ou configurar telemetria. A lógica usa Reflex: não é recurso nativo do motor.

[[00 Start Here/Home|Voltar ao índice]]

On [[02 Observar e selecionar/using-selectors|Using Selectors]], we learned how to use selectors to read and subscribe to state from the store. Reflex provides a few more useful ways to subscribe to state changes with selectors.

:::note what you'll learn

-   🌎 Common use cases for subscribing to state
-   🔌 Different ways to subscribe to state
-   📚 How to use `subscribe` *(referência não incluída)*, `once` *(referência não incluída)*, and `wait` *(referência não incluída)*



---

## Player list

Say your state had a `players` slice that stored the health of each player in a game:


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

export type PlayersState = {
    entities: { [string]: PlayerEntity },
}

export type PlayersActions = {
    addPlayer: (id: string) -> (),
    setPlayerHealth: (id: string, health: number) -> (),
}

export type PlayerEntity = {
    health: number,
}

local initialState: PlayersState = {
    entities = {},
}

local playersSlice = Reflex.createProducer(initialState, {
    addPlayer = function(state, id: string)
        local nextState = table.clone(state)
        local nextEntities = table.clone(state.entities)
        nextEntities[id] = { health = 100 }
        nextState.entities = nextEntities
        return nextState
    end,

    setPlayerHealth = function(state, id: string, health: number)
        local nextState = table.clone(state)
        local nextEntities = table.clone(state.entities)
        nextEntities[id] = { health = health }
        nextState.entities = nextEntities
        return nextState
    end,
})

return { playersSlice = playersSlice }
```


The root state has a `players` slice with an `entities` field that contains your player entities. You will often need to run side effects for changes to state when working with entities. For example, you may want to play a sound when a player's health decreases.

### Conditional side effects

You can use `subscribe` *(referência não incluída)* to run side effects when a selector's value changes. In this example, we subscribe to the health of `Player1` and play a sound when their health decreases:


```lua
local producer = require(script.Parent.producer)

local function selectPlayerHealthById(id: string)
    return function(state: producer.RootState)
        return state.players.entities[id].health
    end
end

local selectHealth = selectPlayerHealthById("Player1")

producer:subscribe(selectHealth, function(health, lastHealth)
    if health < lastHealth then
        -- Play sound
    end
end)
```


There are a few things to note about this example:

-   **We defined `selectPlayerHealthById`,** a [[02 Observar e selecionar/using-selectors|selector factory]], to create a simple selector that returns the health of a player with a given ID.
-   **Our selector isn't [[02 Observar e selecionar/using-selectors|memoized]],** but that's okay. It's not a problem since it's fast and returns a value directly from the state.
-   Our subscription callback receives the **current value** and the **last value** that the listener received. This is useful for comparing values and running conditional side effects.

As a shorthand, you can pass a `predicate` argument to `subscribe` to only run the listener when the predicate returns `true`. In this case, we can use it to only run the listener if the player's health is lower than the last health:


```lua
local function didDecrease(current: number, previous: number)
    return current < previous
end

producer:subscribe(selectHealth, didDecrease, function(health, lastHealth)
    -- Play sound
end)
```


### One-time side effects

You can use `once` *(referência não incluída)* to only run a listener the next time a value changes. If you want to end the game once the player's health reaches `0`, you can use `once`:


```lua
local function isDead(health: number)
    return health <= 0
end

producer:once(selectHealth, isDead, function()
    -- End game
end)
```


Once the player's health reaches `0`, the listener will be disconnected and the game will end.

### Async side effects

You can also use `wait` *(referência não incluída)*, which returns a Promise that resolves with the new value. This is especially useful for running side effects in async functions:


```lua
function startGame()
    producer.setGameStatus("started")

    return producer:wait(selectHealth, isDead):andThen(function()
        producer.setGameStatus("finished")
    end)
end
```


This uses `wait` *(referência não incluída)* to determine when to end the game, and can be chained off of to start the next game. You can apply the same logic to other side effects, like ending multiplayer matches or showing a game over screen.

### Observing individual players

You learned how to run side effects for _one_ player, but what if you want to run individual side effects for _each_ player? We will learn how to use `observe` *(referência não incluída)* in the next section.

---

## Summary

-   You can create **conditional side effects** by passing a `predicate` function.
-   `subscribe` *(referência não incluída)* runs a listener when a selector's value changes.
-   `once` *(referência não incluída)* runs a listener the next time a selector's value changes, then disconnects.
-   `wait` *(referência não incluída)* returns a Promise that resolves with the next value of a selector.
