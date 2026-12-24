# combineProducers

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Richard (littensy) e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/LICENSE.md).
- **Versão original e nota:** [fonte fixada](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/docs/docs/reference/reflex/combine-producers.md).
- **Escopo:** documentação da biblioteca para Roblox; abas Luau priorizadas, sem instalar pacotes ou configurar telemetria. A lógica usa Reflex: não é recurso nativo do motor.

[[00 Start Here/Home|Voltar ao índice]]

import TOCInline from "@theme/TOCInline";

# combineProducers

`combineProducers` lets you combine multiple producers *(referência não incluída)* into a single producer.

```ts
const producer = combineProducers({
	foo: fooSlice,
	bar: barSlice,
});
```

<TOCInline toc={toc} />

---

## Reference

### `combineProducers(producers)`

To combine multiple producers *(referência não incluída)*, pass them into `combineProducers` as a map of slices by name.


```lua
local fooSlice = createProducer(0, {
    incrementFoo = function(state, value: number)
        return state + value
    end,
})

local barSlice = createProducer(0, {
    incrementBar = function(state, value: number)
        return state + value
    end,
})

local producer = Redux.combineProducers({
    foo = fooSlice,
    bar = barSlice,
})
```


`combineProducers` will return a new producer *(referência não incluída)* with state organized under the keys passed in `producers`. Actions are inherited from the original slices and will update the state of their corresponding state slices.

```ts
producer.incrementFoo(1); // { foo: 1, bar: 0 }
producer.incrementBar(1); // { foo: 1, bar: 1 }
```

A game managed by Reflex will typically have a single root producer that contains all of the game's state. State can be organized into producer slices to make it easier to manage and update.

[See more examples below.](#usage)

#### Parameters

-   `producers` - An object containing the producer *(referência não incluída)* slices to combine. The combined producer's state will organize the state by the keys of this object. Actions will be inherited from the original slices.

#### Returns

A new producer *(referência não incluída)* with the combined initial states and actions of the given slices.

:::info Caveats

-   The producer returned by `combineProducers` is **decoupled** from the slices. Updating the state of the combined producer will not update the state of the slices.

-   **Actions can be stacked.** If two actions with the same name are dispatched, they will both be called and update their respective sub-states. This can be useful for [batching updates](#dispatching-one-action-to-multiple-producers), but make sure the functions have identical signatures.

-   **[[03 Interface e ordem de efeitos/middleware|Middleware]] is not inherited from the slices.** If you want to use middleware, you should apply it to the combined producer.



---

## Usage

### Using multiple producers

It's good practice to organize state into different _producer slices_ and then combine them with [[01 Projetar o estado/combine-producers|`combineProducers`]] to use in your game. This makes it easier to manage state and update it in a predictable way.

Let's say we have a game that has a page router and a leaderboard. We can create a file for each slice, and combine them into a single root producer:

```text
producer
├── router
└── leaderboard
```


```ts
import { createProducer } from "@rbxts/reflex";

export interface LeaderboardState {
	readonly players: readonly number[];
}

const initialState: LeaderboardState = {
	players: [],
};

export const leaderboardSlice = createProducer(initialState, {
	addPlayer: (state, player: number) => ({
		...state,
		players: [...state.players, player],
	}),

	removePlayer: (state, player: number) => ({
		...state,
		players: state.players.filter((p) => p !== player),
	}),
});
```


```ts
import { combineProducers, InferState } from "@rbxts/reflex";
import { routerSlice } from "./router";
import { leaderboardSlice } from "./leaderboard";

export type RootProducer = typeof producer;

export type RootState = InferState<RootProducer>;

export const producer = combineProducers({
	router: routerSlice,
	leaderboard: leaderboardSlice,
});
```


```ts
import { producer } from "./producer";

producer.setPage("leaderboard");
// --> { router: { page: "leaderboard" }, ... }

producer.addPlayer(123);
// --> { leaderboard: { players: [123] }, ... }
```




**Info**

In Luau, you should exporting the types from each producer file and manually combine them in the root producer file. This allows you to have a type-safe root producer with intellisense for state and actions.




```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

export type RouterState = {
    page: string,
}

export type RouterActions = {
    setPage: (page: string) -> (),
}

local initialState: RouterState = {
    page = "home",
}

local routerSlice = Reflex.createProducer(initialState, {
    setPage = function(state, page: string)
        return { page = page }
    end,
})

return {
    routerSlice = routerSlice,
}
```


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

export type LeaderboardState = {
    players: { number },
}

export type LeaderboardActions = {
    addPlayer: (player: number) -> (),
    removePlayer: (player: number) -> (),
}

local initialState: LeaderboardState = {
    players = {},
}

local leaderboardSlice = Reflex.createProducer(initialState, {
    addPlayer = function(state, player: number)
        local nextState = table.clone(state)
        local nextPlayers = table.clone(state.players)

        table.insert(nextPlayers, player)
        nextState.players = nextPlayers

        return nextState
    end,

    removePlayer = function(state, player: number)
        local nextState = table.clone(state)
        local nextPlayers = table.clone(state.players)

        table.remove(nextPlayers, table.find(nextPlayers, player) or -1)
        nextState.players = nextPlayers

        return nextState
    end,
})

return {
    leaderboardSlice = leaderboardSlice,
}
```


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)
local router = require(script.router)
local leaderboard = require(script.leaderboard)

export type RootProducer = Reflex.Producer<RootState, RootActions>

export type RootState = {
    router: router.RouterState,
    leaderboard: leaderboard.LeaderboardState,
}

export type RootActions = router.RouterActions &
    leaderboard.LeaderboardActions

return Reflex.combineProducers({
    router = router.routerSlice,
    leaderboard = leaderboard.leaderboardSlice,
}) :: RootProducer
```


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)
local producer = require(script.Parent.producer)

producer.setPage("leaderboard")
--> { router = { page = "leaderboard" }, ... }

producer.addPlayer(123)
--> { leaderboard = { players = { 123 } }, ... }
```




Remember that the combined producer is decoupled from the producer slices. Updating the state of the combined producer will not update the state of the original slices, and vice versa.

---

### Selecting combined state

[[01 Projetar o estado/combine-producers|`combineProducers`]] will organize state by the keys of the given `producers` object. This makes it easy to select state from the combined producer.

Assuming we have the [same producers from above](#using-multiple-producers), we create selectors for the leaderboard like so:


```lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Reflex = require(ReplicatedStorage.Packages.Reflex)
local producer = require(script.Parent.Parent.producer)

local function selectLeaderboardUserIds(state: producer.RootState)
    return state.leaderboard.players
end

local selectLeaderboardPlayers = Reflex.createSelector(
    { selectLeaderboardUserIds },
    function(userIds: { number })
        local players = {}
        for _, userId in userIds do
            table.insert(players, Players:GetPlayerByUserId(userId))
        end
        return players
    end
)

return {
    selectLeaderboardUserIds = selectLeaderboardUserIds,
    selectLeaderboardPlayers = selectLeaderboardPlayers,
}
```


See `createSelector` *(referência não incluída)* for more information on how to create selectors.

---

### Dispatching one action to multiple producers

An interesting caveat of [[01 Projetar o estado/combine-producers|`combineProducers`]] is that combined actions are not scoped to their respective slices. Any name collisions will result in actions stacking and being called together.

**But you can use this to your advantage!** If you want an action to update the state of multiple sub-states at once, it's as simple as using the same name.

**Here's a simple example of dispatching one action to update multiple state slices:**


```lua
local fooSlice = Reflex.createProducer(0, {
    // highlight-next-line
    increment = function(state, value: number)
        return state + value
    end,
})

local barSlice = Reflex.createProducer(0, {
    // highlight-next-line
    increment = function(state, value: number)
        return state + value
    end,
})

local producer = Reflex.combineProducers({
    foo = fooSlice,
    bar = barSlice,
})

// highlight-next-line
producer.increment(1) --> { foo = 1, bar = 1 }
```


Here, `increment` is dispatched once, but it updates the state of both `foo` and `bar`, which originate from different slices. By allowing a name collision, we can dispatch to multiple slices of state at once.

Some use cases for this include:

-   **Resetting state:** A `reset` action can reset the state of multiple slices at once.

-   **Global events:** A script can dispatch a `playerAdded` action to multiple slices to notify them of a new player.

-   **Modular save data:** A `playerDataLoaded` and `playerDataClosing` action can be dispatched to multiple slices to initialize and clear player data.

---

## Troubleshooting

### My actions aren't updating the state

If your actions aren't updating the state of your root producer, make sure you're calling them on the **root producer**, and not a producer slice.

Here's an example of what **not** to do:


```lua
local todos = require(script.Parent.producer.todos)

// error-next-line
-- 🔴 This will not update the root state
// error-next-line
todos.todosSlice.add("Hello world!")
```

```lua
local producer = require(script.Parent.producer)

-- ⚠️ This will not fire when the previous example runs
producer.subscribe(selectTodos, function(todos)
    print(state.todos)
end)
```


Instead, you should call the action on the **root producer**:


```lua
local producer = require(script.Parent.producer)

-- ✅ This will update the root state
producer.add("Hello world!")
```

```lua
local producer = require(script.Parent.producer)

-- ✅ This will fire when the previous example runs
producer.subscribe(selectTodos, function(todos)
    print(state.todos)
end)
```
