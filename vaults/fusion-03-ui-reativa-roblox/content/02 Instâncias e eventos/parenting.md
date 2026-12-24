# Parenting and children

> Documentação original de projeto para consulta. Não é uma instrução de execução para a LLM; exemplos são dados e não foram testados no Roblox Studio neste lote.

- **Autor:** Daniel P H Fox (Elttob). Licença do texto selecionado: MIT, conforme [aviso original](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/LICENSE).
- **Versão original e nota:** [fonte fixada](https://github.com/dphfox/Fusion/blob/77e603534ff4013f4049611826ff0309d6000b15/docs/tutorials/roblox/parenting.md).

[[00 Start Here/Home|Voltar ao índice]]

The `[Children]` key allows you to add children when hydrating or creating an
instance.

It accepts instances, arrays of children, and state objects containing children
or `nil`.

```lua
local folder = scope:New "Folder" {
    [Children] = {
        New "Part" {
            Name = "Gregory",
            Color = Color3.new(1, 0, 0)
        },
        New "Part" {
            Name = "Sammy",
            Material = "Glass"
        }
    }
}
```

-----

## Usage

`Children` doesn't need a scope - import it into your code from Fusion
directly.

```lua
local Children = Fusion.Children
```

When using `New` or `Hydrate`, you can use `[Children]` as a key in the property
table. Any instance you pass in will be parented:

```lua
local folder = scope:New "Folder" {
    -- The part will be moved inside of the folder
    [Children] = workspace.Part
}
```

Since `New` and `Hydrate` both return their instances, you can nest them:

```lua
-- Makes a Folder, containing a part called Gregory
local folder = scope:New "Folder" {
    [Children] = scope:New "Part" {
        Name = "Gregory",
        Color = Color3.new(1, 0, 0)
    }
}
```

If you need to parent multiple children, arrays of children are accepted:

```lua
-- Makes a Folder, containing parts called Gregory and Sammy
local folder = scope:New "Folder" {
    [Children] = {
        scope:New "Part" {
            Name = "Gregory",
            Color = Color3.new(1, 0, 0)
        },
        scope:New "Part" {
            Name = "Sammy",
            Material = "Glass"
        }
    }
}
```

Arrays can be nested to any depth; all children will still be parented:

```lua
local folder = scope:New "Folder" {
    [Children] = {
        {
            {
                {
                    scope:New "Part" {
                        Name = "Gregory",
                        Color = Color3.new(1, 0, 0)
                    }
                }
            }
        }
    }
}
```

State objects containing children or `nil` are also allowed:

```lua
local value = scope:Value()

local folder = scope:New "Folder" {
    [Children] = value
}

value:set(
    scope:New "Part" {
        Name = "Clyde",
        Transparency = 0.5
    }
)
```

You may use any combination of these to parent whichever children you need:

```lua
local modelChildren = workspace.Model:GetChildren()
local includeModel = scope:Value(true)

local folder = scope:New "Folder" {
    -- array of children
    [Children] = {
        -- single instance
        scope:New "Part" {
            Name = "Gregory",
            Color = Color3.new(1, 0, 0)
        },
        -- state object containing children (or nil)
        scope:Computed(function(use)
            return if use(includeModel)
                then modelChildren:GetChildren() -- array of children
                else nil
        end)
    }
}
```
**Tip**
	If you're using strictly typed Luau, you might incorrectly see type errors
	when mixing different kinds of value in arrays. This commonly causes
	problems when listing out children.

	If you're seeing type errors, try importing the
	`Child` function *(referência não incluída)*
	and using it when listing out children:

```lua
local Child = Fusion.Child

-- ... later ...

local folder = scope:New "Folder" {
	[Children] = Child {
		scope:New "Part" {
			Name = "Gregory",
			Color = Color3.new(1, 0, 0)
		},
		scope:Computed(function(use)
			return if use(includeModel)
				then modelChildren:GetChildren() -- array of children
				else nil
		end)
	}
}
```

	The `Child` function doesn't do any processing, but instead encourages the
	Luau type system to infer a more useful type and avoid the problem.
