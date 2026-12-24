# Observers and Entities

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Richard (littensy) e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/LICENSE.md).
- **Versão original e nota:** [fonte fixada](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/docs/docs/guides/observers-and-entities.md).
- **Escopo:** documentação da biblioteca para Roblox; abas Luau priorizadas, sem instalar pacotes ou configurar telemetria. A lógica usa Reflex: não é recurso nativo do motor.

[[00 Start Here/Home|Voltar ao índice]]

Often, you'll want to run code over the lifetime of an entity. You can use `observe` *(referência não incluída)* for all kinds of lists and records of entities, from players to in-game matches.

:::note what you'll learn

-   📚 What entities and observers are
-   🔍 How to track an entity manually
-   🔗 How to use `observe` to track entities
-   1️⃣ How to use `observeWhile` to track one value



---

## The Observer pattern

In Reflex, an **entity** is a record of data that represents a player, match, or other object in your game. You can use entities to store data about the object, like its health or position.

An **Observer** is a function that binds some logic to an entity over its _lifetime_. The lifetime of an entity is the time between when it's created and when it's removed from the record.

An Observer can be used to:

-   Spawn players when they're added to an ongoing game
-   Apply temporary status effects to players
-   Clean up connections when players are eliminated or disconnect

And much more! [Read more about the Observer pattern →](https://sleitnick.github.io/RbxObservers/docs/observer-pattern)

---

## Understanding Observers

On [[02 Observar e selecionar/subscribing-to-state|Subscribing to State]], you learned how to use `subscribe` *(referência não incluída)*, `once` *(referência não incluída)*, and `wait` *(referência não incluída)* to run side effects for a player's health bar. But the examples only covered running side effects on _one_ player. How can you bind this extra logic for the lifetime of _every_ player?

We can use `observe` to do this, but to understand how to use `observe`, let's first look at how you might write your own Observer.

A general implementation of Observers requires a few things:

1. A record of entities to track
2. Call the Observer when an entity is **added**, and clean up when it's **removed**
3. A way to identify the entity to track its whole lifetime

### Selecting entities

To track entities, you need a record of them. In the [[02 Observar e selecionar/subscribing-to-state|Player list]] example, the `players` slice stores a map of players by their ID. You can write a selector that returns this record:


```lua
local producer = require(script.Parent.producer)

local function selectPlayersById(state: producer.RootState)
    return state.players.entities
end
```


### Tracking additions

To track when an entity is added to the record, you can use the current and previous states passed to `subscribe` *(referência não incluída)*. When a player is added to the record, the previous state will not have the player, but the current state will. You can use this to filter out new players:


```lua
local function entityAdded(entity: players.PlayerEntity)
    -- Player was added
end

producer:subscribe(selectPlayersByid, function(current, previous)
    for id, player in current do
        if previous[id] == nil then
            // highlight-next-line
            entityAdded(player)
        end
    end
end)
```


### Waiting for deletion

To track when an entity is removed from the record, you can use `once` *(referência não incluída)* to create a listener that runs when the entity is not in the new state:


```lua
local function entityAdded(entity: players.PlayerEntity)
    local function doesNotHaveEntity(entities: players.PlayerEntityRecord)
        return entities[entity.id] == nil
    end

    // highlight-start
    producer:once(selectPlayersById, doesNotHaveEntity, function()
        -- Player was removed
    end)
    // highlight-end
end
```


### Calling the Observer

Now that you have a way to track entities, you can connect an Observer to the entity's lifetime:


```lua
local function playerObserver(player: players.PlayerEntity)
    -- Player was added

    return function()
        -- Player was removed
    end
end
```

```lua
local function entityAdded(entity: players.PlayerEntity)
    local function doesNotHaveEntity(entities: players.PlayerEntityRecord)
        return entities[entity.id] == nil
    end

    // highlight-next-line
    local cleanup = playerObserver(entity)

    producer:once(selectPlayersById, doesNotHaveEntity, function()
        // highlight-next-line
        cleanup()
    end)
end

producer:subscribe(selectPlayersById, function(current, previous)
    for id, player in current do
        if previous[id] == nil then
            entityAdded(player)
        end
    end
end)
```


**We've brought the Observer pattern into Reflex!** You can run side effects in the `playerObserver` function, and clean them up when the Observer is removed.

While this works, it's a lot of code to write for something that should be simple. This is where `observe` comes in.

---

## Observers in Reflex

The `observe` *(referência não incluída)* method is a shorthand for creating Observers. It takes a _selector_, a _discriminator_, and an _Observer_ function.

1. The **selector** is used to select a record of entities to track, and it can return an array or a dictionary. We will use the [`selectPlayersById`](#selecting-entities) selector from earlier.
2. The **discriminator** is a function that takes an entity and its index, and returns a value that uniquely identifies the entity. Here, we will use the `id` property of the entity.
3. The **Observer** function runs when an entity is added, and returns an optional cleanup function that runs when the entity is removed.


```lua
local function getPlayerId(player: players.PlayerEntity, index: string)
    return player.id
end

producer:observe(selectPlayersById, getPlayerId, function(player, index)
    -- Player was added

    return function()
        -- Player was removed
    end
end)
```


**This is essentially the same as our custom Observers, but with _much_ less code!** The `observe` method will automatically track when the entity is added and removed, and run the Observer function accordingly.

**Tip**

-   **The discriminator function is optional.** If you don't provide one, the entity itself will be used as the discriminator. This is only recommended if the entity is a primitive value, like a string or number.

-   **If your entity doesn't store a unique ID,** you can identify it by the `index` argument passed to the discriminator. This is only recommended if the entities are instead mapped to an ID, and the index is stable.



### Observing entities

On [[02 Observar e selecionar/subscribing-to-state|Subscribing to State]], we left off at playing a sound when one player gets damaged. We made a [[02 Observar e selecionar/using-selectors|selector factory]] to select the health of a player by ID, and subscribed to a specific player's health.

But now that we can observe the lifetime players, we can use `observe` to play a sound when _any_ player gets damaged:


```lua
local function selectPlayerHealthById(id: string)
    return function(state: RootState)
        return state.players.entities[id].health
    end
end

local function didDecrease(current: number, previous: number)
    return current < previous
end

producer:observe(selectPlayersById, getPlayerId, function(player, index)
    local selectHealth = selectPlayerHealthById(player.id)

    // highlight-start
    local unsubscribe = producer:subscribe(selectHealth, didDecrease, function()
        -- Play sound
    end)
    // highlight-end

    return unsubscribe
end)
```


### Observing a condition

Alternatively, you might only want to create an Observer while a certain condition is met, and destroy it when the condition becomes falsy. With `observeWhile` *(referência não incluída)*, you can create an Observer that only runs while a selector or predicate returns a truthy value.

For example, your state might have a `round` record that contains a `status` property. To create an Observer while the round is in-progress, and destroy it when the round ends, you can use `observeWhile` like so:


```lua
local function selectRoundStatus(state: RootState)
    return state.round.status
end

local function isRoundInProgress(status: RoundStatus)
    return status == "in-progress"
end

producer:observeWhile(selectRoundStatus, isRoundInProgress, function(status)
    -- Round is in-progress

    return function()
        -- Round is not in-progress
    end
end)
```


**Tip**

If your Observer doesn't need the value of your selector, you can omit the `predicate` argument and just return whether the status is `"in-progress"` in the selector:


```lua
local function selectRoundInProgress(state: RootState)
    return state.round.status == "in-progress"
end

producer:observeWhile(selectRoundInProgress, function()
    -- Round is in-progress

    return function()
        -- Round is not in-progress
    end
end)
```




---

## Summary

**You're now ready to use Reflex in your games!** The guides from here on out will focus on more advanced topics, but you can always refer back to the earlier guides if you need a refresher.

Let's recap what we've learned about Observers:

-   **Entities** are unique objects that can be added and removed from the state.
-   **Observers** are functions that run over the lifetime of some value.
-   Use `observe` *(referência não incluída)* to create Observers for unique entities.
-   Use `observeWhile` *(referência não incluída)* to create an Observer while a condition is met.
