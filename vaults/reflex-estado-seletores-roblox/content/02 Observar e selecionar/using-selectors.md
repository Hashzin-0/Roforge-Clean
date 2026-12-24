# Using Selectors

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Richard (littensy) e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/LICENSE.md).
- **Versão original e nota:** [fonte fixada](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/docs/docs/guides/using-selectors.md).
- **Escopo:** documentação da biblioteca para Roblox; abas Luau priorizadas, sem instalar pacotes ou configurar telemetria. A lógica usa Reflex: não é recurso nativo do motor.

[[00 Start Here/Home|Voltar ao índice]]

Games often have complex interactions between different parts of the state. Producers let you subscribe to state changes with _selectors_.

:::note what you'll learn

-   🍰 How to write selectors
-   🔐 When to memoize selectors
-   🔥 How to write more powerful selectors



## Selecting state

_Selectors_ are functions that take the root state and return a subset of it. They can be as simple as indexing a property, or as complex as filtering and transforming data. We'll go over some examples of selectors, and different ways to use them.

Let's say we had this `calendar` slice in our root state, and we wanted to print out all the events in the calendar:


```lua
local calendarSlice = Reflex.createProducer(initialState, {
    addEvent = function(state: CalendarState, event: CalendarEvent): CalendarState
        local nextState = table.clone(state)
        local nextEvents = table.clone(state.events)

        table.insert(nextEvents, event)
        nextState.events = nextEvents

        return nextState
    end,
})
```


With **selectors**, we can write a function that returns the events from the calendar, and use it to get the events from the root state:


```lua
local function selectEvents(state: producer.RootState)
    return state.calendar.events
end

for _, event in producer:getState(selectEvents) do
    print("- " .. event.name .. " (" .. event.date .. ")")
end
```


> Trecho de execução ou configuração omitido neste cofre de leitura.

Or, if you want to run code when the selector's value changes, you can `subscribe` *(referência não incluída)* to it:


```lua
producer:subscribe(selectEvents, function(events)
    for _, event in events do
        print("- " .. event.name .. " (" .. event.date .. ")")
    end
end)
```


### Pitfall: creating objects in selectors

In the previous examples, the `selectEvents` selector is simple and returns the `events` property of the calendar slice. But what if you want to get the events sorted by date? Your first thought might be to write a selector like this:


```lua
local function selectEventsByTime(state: producer.RootState)
    // error-next-line
    -- 🔴 This creates a new array every time the selector is called
    // error-next-line
    local events = table.clone(state.calendar.events)

    table.sort(events, function(a, b)
        local timeA = DateTime.fromIsoDate(a.date)
        local timeB = DateTime.fromIsoDate(b.date)
        return timeA.UnixTimestamp < timeB.UnixTimestamp
    end)

    return events
end

for _, date in producer:getState(selectEventsByTime) do
    print(date.date .. " - " .. date.name)
end
```


> Trecho de execução ou configuração omitido neste cofre de leitura.

**This code works, but there's a catch.** Every time you call `selectEventsByTime`, it will create a new array! And by returning a new value that isn't equal to the last one, you're telling Reflex that the value changed, even if it has the same contents. This can cause problems when you try to `subscribe` *(referência não incluída)* to the selector:


```lua
producer:subscribe(selectEventsByTime, function(events)
    print("events changed!")
end)

// highlight-next-line
producer.addTodo("Unrelated todo")
```


> Trecho de execução ou configuração omitido neste cofre de leitura.

Oh no! We added a **todo item**, which is in an unrelated part of the state, but it still thinks that our sorted events changed! We'll go over how to fix this in the [next section](#transforming-state).

---

## Transforming state

Right now, our `selectEventsByTime` selector creates a new array **every time** it is called. This is a problem because Reflex runs our selector on _every_ state change, and detects state updates by **strict equality** (`===`). If the selector's new value is different from what it returned last time, it will call the listener.

But if we also can't sort the original array because [state is immutable](#immutable-state-and-actions), what can we do to transform state?

### Memoization

_Memoization_ is a technique that can be used to **cache** the result of a function. If the function is called with the same arguments, the cached result can be returned instead of recalculating it.

If we memoize our `selectEventsByTime` selector, it will only create a new array when the `events` property changes, fixing the problem we had before.

Reflex exports the `createSelector` *(referência não incluída)* function to create memoized selectors:


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

local function selectEvents(state: producer.RootState)
    return state.calendar.events
end

// highlight-next-line
local selectEventsByTime = Reflex.createSelector(selectEvents, function(events)
    local events = table.clone(events)

    table.sort(events, function(a, b)
        local timeA = DateTime.fromIsoDate(a.date)
        local timeB = DateTime.fromIsoDate(b.date)
        return timeA.UnixTimestamp < timeB.UnixTimestamp
    end)

    return events
end)
```


**Tip**

**You'd pass two type of values to `createSelector` *(referência não incluída)*:**

1. `dependencies`, the selectors whose results will be passed to the `combiner`
2. `combiner`, a function that takes the results of the `dependencies` and returns a new state

The `combiner` won't run unless the dependencies and arguments change, so it's safer to do expensive operations and return new objects in it.

Read more about `createSelector` → *(referência não incluída)*



With our new **memoized** selector, the listener will only be called when the `events` dependency changes:


```lua
producer:subscribe(selectEventsByTime, function(events)
    print("events changed!")
end)

-- ✅ Will not call the listener
producer.addTodo("Unrelated todo")

task.wait(1)

producer.addEvent({ name = "Learn Reflex", date = "2023-03-17" })
```


> Trecho de execução ou configuração omitido neste cofre de leitura.

Now, we can subscribe to an automatically-sorted list of events efficiently!

Using selectors this way allows you to derive new information *(referência não incluída)* from state while keeping your producers and slices simple. This is a common pattern when using Rodux, and it's a good idea to use it in Reflex too.

**Tip**

**Memoizing selectors is a good idea, but it's not always necessary.** You should prefer to memoize selectors that are expensive or return new objects; indexing a table or returning a primitive value is cheap and doesn't need to be memoized.



---

## Recipes

### Passing arguments to selectors

Often, you may want to pass arguments to a selector. For example, you may want to select a specific calendar event by its name. There are two main ways to do this:

1. Selector factories *(referência não incluída)* that return a selector function for a given set of arguments
2. Currying *(referência não incluída)* arguments by adding them to the `dependencies` array

There are pros and cons to each approach, but we'll only cover selector factories because they're more ergonomic.

Let's create a **selector factory** that returns a selector function for a given event name:


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

local function selectEvents(state: producer.RootState)
    return state.calendar.events
end

// highlight-next-line
local function selectEventByName(name: string)
    return Reflex.createSelector(selectEvents, function(events)
        for _, event in events do
            if event.name == name then
                return event
            end
        end
    end)
end
```


With our new selector factory, we can create a selector for a specific event:


```lua
// highlight-next-line
local selectBirthday = selectEventByName("Birthday")

producer:subscribe(selectBirthday, function(event)
    print("Birthday is on " .. event.date)
end)

producer.addEvent({ name = "Birthday", date = "2004-12-27" })
```


> Trecho de execução ou configuração omitido neste cofre de leitura.

Selector factories are a nice and simple way to create selectors specialized for a given set of arguments. This pattern can be used to create selectors for a specific user, apply a sort filter, or any other transformation that depends on external arguments.

### Custom equality checks

By default, `createSelector` *(referência não incluída)* uses a strict equality check to compare the results of the dependencies and determine whether to call the `combiner`. This is usually fine, but sometimes you may want to use a custom equality check.

#### Equality of dependencies

`createSelector` *(referência não incluída)* accepts an optional third argument, `options`, which can be used to customize the behavior of the selector. One of the options is `equalityCheck`, which can be used to specify a custom equality check.

For example, if you want to only run the `combiner` if the dependencies are not shallowly equal, you can use `shallowEqual` as the `equalityCheck`:


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

local selectTodos = Reflex.createSelector(selectTodoIds, function(ids)
    for i = 1, 10000 do
        -- some expensive operation
    end
end, {
    // highlight-next-line
    equalityCheck = Reflex.shallowEqual,
})

selectTodos(table.clone(state)) == selectTodos(table.clone(state)) -- true
```


#### Equality of results

`createSelector` *(referência não incluída)*'s `options` argument also accepts a `resultEqualityCheck` option, which is used to prevent returning a new value unless the result is not "equal" to the previous value. This is useful when the `combiner` returns a new object every time it's called, but the result is actually the same.

For example, if you want to only return a new object if the `todos` array has changed, you can use `shallowEqual` as the `resultEqualityCheck`:


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

local selectTodoIds = Reflex.createSelector(selectTodos, function(todos)
    local ids = {}

    for _, todo in todos do
        table.insert(ids, todo.id)
    end

    return ids
end, {
    // highlight-next-line
    resultEqualityCheck = Reflex.shallowEqual,
})

selectTodos(table.clone(state)) == selectTodos(table.clone(state)) -- true
```


---

## Summary

-   You can update the state of a producer by calling **actions**.
-   You can **subscribe** to a producer to listen for state changes.
-   You can create **selectors** to select a subset of the state and listen for changes.
-   **Memoizing** selectors can improve performance and reduce redundant updates.
-   **Selector factories** can be used to create selectors that depend on external arguments.
-   Selector factories can hold their own **state**.
