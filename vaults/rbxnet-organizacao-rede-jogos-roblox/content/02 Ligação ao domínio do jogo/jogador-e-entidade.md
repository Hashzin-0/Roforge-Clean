# Do Player do motor para a entidade do jogo

Vários handlers podem receber o Player do Roblox, mas a equipe talvez represente o jogador por uma entidade própria com equipamento e inventário. A documentação mostra como reunir essa tradução num adaptador por callback em vez de repetir a busca para cada operação. Isso não altera a existência do jogador real nem faz da entidade um parâmetro fornecido pelo cliente: é o código do jogo que escolhe a correspondência. O exemplo apenas ilustra o padrão e não instala um framework de entidades.

## Sobre esta edição

Material documental baseado na revisão [`2bf452561`](https://github.com/roblox-aurora/rbx-net/blob/2bf452561f7050fed486d1aa83766a4a7507788b/docs/docs/guides/connect-wrapper.md), de **Jonathan Holmes e colaboradores de RbxNet**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MIT](https://github.com/roblox-aurora/rbx-net/blob/2bf452561f7050fed486d1aa83766a4a7507788b/LICENSE); o texto da licença acompanha o cofre em `LICENCA-MIT.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Leitura da fonte

## How one might do it

A common pattern when using remotes - on the server - is to require casting a player to an object representation of the player.

This may come as the following sort of situation:

As you might have noticed, there's some repeated code where we're repetitively having to grab the player entity here in place of the player.

We can instead use what's called a _wrapper_ to do this for us and make it as if we were connecting directly to the remote and it had the entity as the player argument rather than a player.

## Using a wrapper

We can define a `withPlayerEntity` wrapper, which will achieve what we're doing above in each remote separately. This is the recommended method when augmenting the player argument as it's the safest method and guaranteed to run after all the middleware.

Then we can apply this to the code above.

And as you can see, this reduces repetitive code and gives us the `PlayerEntity` object to work with. Simple as that.

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
