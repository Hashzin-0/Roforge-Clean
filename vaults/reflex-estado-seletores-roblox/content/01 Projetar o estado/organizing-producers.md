# Organizing Producers

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Richard (littensy) e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/LICENSE.md).
- **Versão original e nota:** [fonte fixada](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/docs/docs/guides/organizing-producers.md).
- **Escopo:** documentação da biblioteca para Roblox; abas Luau priorizadas, sem instalar pacotes ou configurar telemetria. A lógica usa Reflex: não é recurso nativo do motor.

[[00 Start Here/Home|Voltar ao índice]]

Everything you need to read and update your state can be contained within a single producer. However, as your game scales, you might prefer to split up your code into multiple files.

:::note what you'll learn

-   🎂 What a root producer is
-   🍰 How to split producers into multiple slices
-   📦 How to export your slices and its types
-   📂 Creating a root producer



---

## The root producer

The root producer is the entry point for your game's state and actions. You'll use it to perform all of your state updates and subscribe to your state.

In the [[01 Projetar o estado/your-first-producer|Your First Producer]] guide, we created a producer called `todos`:


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

-- ...

local todos = Reflex.createProducer(initialState, {
    addTodo = function(state: TodosState, todo: string): TodosState
        local nextState = table.clone(state)
        local nextTodos = table.clone(state.todos)

        table.insert(nextTodos, todo)
        nextState.todos = nextTodos

        return nextState
    end,

    removeTodo = function(state: TodosState, todo: string): TodosState
        local nextState = table.clone(state)
        local nextTodos = table.clone(state.todos)

        table.remove(nextTodos, table.find(nextTodos, todo) or -1)
        nextState.todos = nextTodos

        return nextState
    end,
}) :: TodosProducer
```


**As our game grows, our state grows in complexity.** For example, we might want to add a calendar to track upcoming events. Instead of repurposing our `todos` producer to include the calendar, it would be better to create _slices_.

---

## Defining slices

A _producer slice_ is a subset of your root producer's state and actions. Instead of being used on their own, they are used to [define your root producer](#defining-a-root-producer). By splitting up your producers into slices, you can keep your code organized and easy to maintain.

Here, both `todos` and `calendar` have been made into producer slices:


```ts
import { createProducer } from "@rbxts/reflex";

export interface CalendarState {
	readonly events: readonly CalendarEvent[];
}

export interface CalendarEvent {
	readonly name: string;
	readonly date: number;
}

const initialState: CalendarState = {
	events: [],
};

export const calendarSlice = createProducer(initialState, {
	addEvent: (state, event: CalendarEvent) => ({
		...state,
		events: [...state.events, event],
	}),

	removeEvent: (state, name: string) => ({
		...state,
		events: state.events.filter((e) => e.name !== name),
	}),
});
```



```text
producer
├── calendar.lua
├── todos.lua
└── init.lua
```


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

export type TodosState = {
    todos: { string }
}

export type TodosActions = {
    addTodo: (todo: string) -> (),
    removeTodo: (todo: string) -> (),
}

local initialState: TodosState = {
    todos = {},
}

local todosSlice = Reflex.createProducer(initialState, {
    addTodo = function(state: TodosState, todo: string): TodosState
        local nextState = table.clone(state)
        local nextTodos = table.clone(state.todos)

        table.insert(nextTodos, todo)
        nextState.todos = nextTodos

        return nextState
    end,

    removeTodo = function(state: TodosState, todo: string): TodosState
        local nextState = table.clone(state)
        local nextTodos = table.clone(state.todos)

        table.remove(nextTodos, table.find(nextTodos, todo) or -1)
        nextState.todos = nextTodos

        return nextState
    end,
})

return { todosSlice = todosSlice }
```


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

export type CalendarState = {
    events: { CalendarEvent }
}

export type CalendarEvent = {
    name: string,
    date: string,
}

export type CalendarActions = {
    addEvent: (event: CalendarEvent) -> (),
    removeEvent: (event: CalendarEvent) -> (),
}

local initialState: CalendarState = {
    events = {},
}

local calendarSlice = Reflex.createProducer(initialState, {
    addEvent = function(state: CalendarState, event: CalendarEvent): CalendarState
        local nextState = table.clone(state)
        local nextEvents = table.clone(state.events)

        table.insert(nextEvents, event)
        nextState.events = nextEvents

        return nextState
    end,

    removeEvent = function(state: CalendarState, name: string): CalendarState
        local nextState = table.clone(state)
        local nextEvents: { CalendarEvent } = {}

        for _, event in state.events do
            if event.name ~= name then
                table.insert(nextEvents, event)
            end
        end

        nextState.events = nextEvents

        return nextState
    end,
})

return { calendarSlice = calendarSlice }
```


**Info**

We export `TodosState` and `TodosActions` to make it easier to type our root producer, since type inference in Luau is not as powerful as TypeScript.




Our state has been broken into two slices:

1.  `todosSlice` manages a list of todos.
2.  `calendarSlice` tracks events on a calendar.

These slices can then be **combined** into a root producer.

---

## Defining a root producer

The root producer file is where you'll combine all of your slices into a single producer. This file is the entry point for managing your game's state, and also exports some utility types to help us later. You can combine your slices with [[01 Projetar o estado/combine-producers|`combineProducers`]]:


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)
local todos = require(script.todos)
local calendar = require(script.calendar)

export type RootProducer = Reflex.Producer<RootState, RootActions>

export type RootState = {
    todos: todos.TodosState,
    calendar: calendar.CalendarState,
}

type RootActions = todos.TodosActions & calendar.CalendarActions

return Reflex.combineProducers({
    todos = todos.todosSlice,
    calendar = calendar.calendarSlice,
}) :: RootProducer
```


Now that we have a root producer, we can use the state and actions from our slices. Calling [[01 Projetar o estado/combine-producers|`combineProducers`]] does three things:

1.  **Combine** the state from each slice using the shape you provided.
2.  **Expose** the actions from each slice under the root producer.
3.  **Merge** any actions that have the same name.

With this, we can now access all of our state and actions from the root producer.

### Using the root producer

As mentioned above, combining slices into a root producer exposes the actions from each slice under the root producer. This means that we can call the todo list's `addTodo` and `removeTodo` from the root producer, and it will update the state of `todos`:


```lua
local producer = require(script.Parent.producer)

local function selectTodos(state: producer.RootState)
    return state.todos.todos
end

producer:subscribe(selectTodos, function(todos)
    print("TODO: " .. table.concat(todos, ", "))
end)

producer.addTodo("Buy milk")
producer.addTodo("Buy eggs")
```


> Trecho de execução ou configuração omitido neste cofre de leitura.

Or, we can call the calendar's `addEvent` and `removeEvent` from the root producer, and it will update the state of `calendar`:


```lua
local producer = require(script.Parent.producer)

local function selectEvents(state: producer.RootState)
    return state.calendar.events
end

producer:subscribe(selectEvents, function(events)
    for _, event in events do
        print("- " .. event.name .. " (" .. event.date .. ")")
    end
end)

producer.addEvent({ name = "Birthday", date = "2004-12-27" })
producer.addEvent({ name = "Learn Reflex", date = "2023-03-17" })
```


> Trecho de execução ou configuração omitido neste cofre de leitura.

**Caution**

**You should only call actions from the root producer.** Calling actions from a slice will not update the state of the root producer, and vice versa.



---

## Summary

-   The root producer is the **entry point** for your game's state.
-   Your actions and state are exposed under the root producer.
-   You can use **slices** to break up your state into smaller pieces.
-   You can **combine slices** into a root producer with [[01 Projetar o estado/combine-producers|`combineProducers`]].
