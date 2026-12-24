# Eventos ou recálculo periódico?

Um guia que leva o jogador até uma loja pode caminhar para um balcão parado. Um mascote que o acompanha tem um destino móvel. O primeiro pode reaproveitar a rota até que um obstáculo mude; o segundo precisa reconsiderar a posição do alvo ao longo do percurso. Considere o sinal de bloqueio para uma porta que fechou ou o avanço ao waypoint seguinte para rever um alvo em movimento. Construa um caminho por personagem e reutilize-o. Não transforme a frequência de atualização do jogo em frequência obrigatória de recálculo para todos os NPCs.

## Sobre esta edição

Material documental baseado na revisão [`f072cb396`](https://github.com/grayzcale/simplepath/blob/f072cb39630c42ceb50fb993ef5862664a3234c7/docs/guides/getting-started.md), de **grayzcale e colaboradores de SimplePath**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MIT](https://github.com/grayzcale/simplepath/blob/f072cb39630c42ceb50fb993ef5862664a3234c7/LICENSE); o texto da licença acompanha o cofre em `LICENCA-MIT.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Leitura da fonte

## Method 1: Using Events

The following part of the tutorial shows you how you can make a pathfinding script using only events.

To make the Dummy move towards the goal, you only need one line of code:

Even though this single line of code seems sufficient, there are a few important things to keep in mind. Firstly, if some object comes in-between the path of the Dummy, the Dummy will just stop pathfinding before reaching the goal because `Path:Run()` is not called a second time to compute the path again. To fix this, you can use the `Path.Blocked` event and call `Path:Run()` whenever something blocks the path:

The next thing to keep in mind is the position of the goal part. In the case where the goal part is constantly moving, how can you alter the current path of Dummy to make sure that it reaches the exact position of the goal part? You can do this by adding in 2 more events.

The `Path.WaypointReached` event will compute a new Path everytime the Dummy reaches the next waypoint and accounts for a new position of the goal part if it changed.

The second event is `Path.Error`. You can compute a new path every time the target becomes unreachable or the path to the goal is not traversable. For example, if the part is floating in the sky, the Dummy would not be able to reach it and `Path.Error` fires.

Your code should look something like this after adding everything in:

    Set `Path.Visualize` to `true` before the very first `Path:Run()` call to see the waypoints.

As you can see, the Dummy stops pathfinding after reaching the goal. If you want the Dummy to always follow the goal part even after reaching it, you can simply use the `Path.Reached` event:

## Method 2: Using Loops

In the following tutorial, you will learn how to use SimplePath using loops instead of events.

Using SimplePath in a loop is way simpler than using events. You only need 3 lines of code:

`Path:Run()` does not require a wait because it automatically yields if the maximum time elapsed between consecutive calls are less than `Settings.TIME_VARIANCE`.

If you are using loops, your final code should look something like this:

## Choosing the right method

SimplePath gives you the freedom to code in any method you prefer. You are not limited to the two methods mentioned in this tutorial as they are simply meant to be examples. You can even combine both methods and implement them together at once. It all depends on how you decide to structure your code based on the performance, compatibility, etc. and personal preference.

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
