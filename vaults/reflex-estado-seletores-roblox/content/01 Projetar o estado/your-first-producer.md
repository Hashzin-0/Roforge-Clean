# Your First Producer

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Richard (littensy) e colaboradores. Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/LICENSE.md).
- **Versão original e nota:** [fonte fixada](https://github.com/littensy/reflex/blob/935f3e4ee2e61f1f9abfde58f4176da26b1d623f/docs/docs/guides/your-first-producer.md).
- **Escopo:** documentação da biblioteca para Roblox; abas Luau priorizadas, sem instalar pacotes ou configurar telemetria. A lógica usa Reflex: não é recurso nativo do motor.

[[00 Start Here/Home|Voltar ao índice]]

_Producers_ are the building blocks of Reflex. They are the state containers that hold your state and actions, and you can use them to read and subscribe to your state.

:::note what you'll learn

-   🔍 What a producer is
-   ✨ How to create a producer
-   🛠️ How to use your producer



---

## What is a producer?

A producer *(referência não incluída)* is a state container that you can use to dispatch actions or observe state changes. They're designed to be used as a single source of truth for your state, and provide an all-in-one interface for managing your game's state.

Where [Rodux](https://roblox.github.io/rodux) uses a reducer to return the next state of a store, Reflex has actions that return the next state of the producer. Reflex aims to be quick to set up and easy to use, so creating a producer is simple and straightforward.

---

## Creating a producer

Traditionally, [Rodux](https://roblox.github.io/rodux) uses a reducer function that takes in an action and returns a new state. Reflex takes a slightly different approach and allows the actions themselves to update the state. Here's what a producer might look like:


```lua
local Reflex = require(ReplicatedStorage.Packages.Reflex)

export type TodosProducer = Reflex.Producer<TodosState, TodosActions>

export type TodosState = {
    todos: { string },
}

export type TodosActions = {
    addTodo: (todo: string) -> (),
    removeTodo: (todo: string) -> (),
}

local initialState: TodosState = {
    todos = {},
}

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

return todos
```


A producer consists of:

### State

The **state** is the data that your producer holds. It's the source of truth for your game or app, and can only be modified by your actions. In the example above, the state is an object with a `todos` property, which is an array of strings.

You've probably noticed that the state is marked as `readonly`. This is because Reflex is an [immutable](https://en.wikipedia.org/wiki/Immutable_object) state container. You can't write to the state directly, and instead must return a new state from your actions.

### Actions

**Actions** are functions that modify your state. They should be _idempotent_, meaning that they should always return the same result when given the same arguments. In the example above, `addTodo` and `removeTodo` are actions that modify the `todos` property of the state.

To add a todo to the list, you would simply run `todos.addTodo(name)`. Note that these are not methods, so you shouldn't use the `:` operator to call them in Luau.

### Selectors

Coming up are **selectors**, functions that receive the state and return a subset of it. They're useful for reading and subscribing to your state, and you'll learn more about them in the next guides.

You can get the state with a selector by running `todos.getState(selectTodos)`, or you can use a `producer.subscribe` to listen for changes in the selector's results.

---

## Using a producer

Now that you've created a producer, you're free to read and modify its state. For example, you can print the list of todos whenever it changes:


```lua
local todos = require(script.Parent.todos)

local function selectTodos(state: todos.TodosState)
    return state.todos
end

todos:subscribe(selectTodos, function(todos)
    print("TODO: " .. table.concat(todos, ", "))
end)

todos.addTodo("Buy milk")
todos.addTodo("Buy eggs")
```


```lua
--> TODO: Buy milk, Buy eggs
```

This example subscribes *(referência não incluída)* to changes in `state.todos` and prints the list of todos whenever it changes. After adding `Buy milk` and `Buy eggs` to the list, it prints the updated list.

### Organizing producers

Reflex is designed to have one root producer be the **single source of truth** for your state. This producer can be composed of smaller slices that handle different parts of your state.

For example, you could have a `calendar` producer that stores important dates, and a `todos` producer that handles the list of todos. You will learn more about this in the [[01 Projetar o estado/organizing-producers|next guide]].

---

## Summary

-   **Producers** are state containers that hold your state and actions.
-   **Actions** are functions that modify your state.
-   **State** is the immutable data that your producer holds.
-   You can **subscribe** to changes in your state using `subscribe`.
-   The producer exposes your actions as callbacks, which you can call to change the state.
