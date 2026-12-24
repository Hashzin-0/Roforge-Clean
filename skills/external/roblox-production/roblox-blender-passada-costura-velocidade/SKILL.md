---
name: roblox-blender-passada-costura-velocidade
description: "Meça deriva do pé no apoio e continuidade de pose e velocidade no reinício de um loop criado no Blender para Roblox."
---

# Corrigir deslizamento e costura de loop em passadas Roblox

## Quando usar

Uma caminhada móvel tem pé escorregando no apoio ou um engasgo na volta, mesmo quando a pose inicial e a final parecem iguais. O objetivo não é revisar marcadores de eventos do Roblox: é corrigir a trajetória e a transição da animação no trabalho de autoria.

## Procedimento

- Marque o início e fim de cada fase de apoio. Meça a posição de um mesmo ponto do pé em vários quadros de apoio na vista lateral e em coordenadas consistentes. Para clipe com avanço, avalie trajetória no mundo; para clipe no lugar, simule a velocidade de deslocamento esperada. Um pé fixo no espaço local pode escorregar depois de transladar a raiz; o inverso também é possível.
- Ajuste a curva no apoio, não o clipe inteiro. Confira o pé oposto e a oscilação do quadril sem apagar toda a transferência de peso. Fixe uma tolerância em unidade de cena adequada ao projeto, distinguindo deslizamento involuntário de deslocamento estilizado planejado.
- Use um quadro de fechamento como referência de inspeção, igualando a pose inicial e comparando a direção e velocidade das curvas na junção, quando o movimento deve ser contínuo. Uma mudança brusca de tangente pode produzir tranco mesmo que as poses coincidam.
- Separe quadros que auditam a costura dos que o público assiste. Para um ciclo de 18 quadros, a chave de fechamento no quadro 19 não deve criar uma pausa extra na prévia. Na exportação real, confirme a convenção do importador sobre duração: não remova chaves do arquivo por presumir que ele usa a mesma convenção do GIF.

## Caso de verificação proposto

Compare três repetições consecutivas, com uma referência de chão e câmera estática. Meça a deriva em cada apoio e revise o intervalo de junção no editor de curvas. Se houver pausa, compare primeiro contagem e duração dos quadros; se houver tranco, compare pose e tangentes. Registre a velocidade de teste para repetir o resultado.

## Origem

[Histórico, direitos e exclusões](SOURCE.md) · [Licença MIT](LICENSE.txt). Caso de verificação proposto, não executado no Blender ou no Studio.
