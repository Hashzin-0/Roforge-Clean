---
name: roblox-blender-previa-gif-tempo-paleta
description: "Prepare uma prévia comparável de animação usando duas vistas, intervalo reproduzível, paleta comum e auditoria da duração do GIF."
---

# Conferir tempo e legibilidade de prévias de animação Roblox

## Quando usar

O GIF de um emote parece mais trêmulo ou mais rápido que a animação no Blender. O revisor só recebeu uma vista que esconde o braço traseiro. Antes de mudar a atuação, descarte que a prévia esteja alterando cor, tempo ou leitura.

## Procedimento

1. Identifique o intervalo e FPS da cena, quais quadros são de playback, e se existe uma chave duplicada de inspeção do ciclo. Registre isso junto ao nome do clipe. Para comparar revisão A e B, mantenha enquadramento, distância do personagem e condições de luz; acrescente uma vista lateral se a frontal encobrir contatos.
2. Para a prévia de distribuição, prefira a sequência de quadros renderizados em vez de gravação de tela com possíveis quedas de quadros. Use uma paleta compartilhada ao converter toda a sequência, evitando mudança de cores entre quadros por quantização independente. Se precisar ler uma pequena mão em movimento, escolha um fundo que não engula sua silhueta.
3. Abra o GIF e confira quantidade, durações e repetição. GIF armazena atrasos em centésimos de segundo; FPS de cena nem sempre cabe em um único atraso por quadro. Olhe a duração acumulada do ciclo e não conclua que todas as durações individuais devem ser iguais a um intervalo impossível de representar. Registre a tolerância temporal.
4. Se houver dupla imagem ou vestígios de quadro anterior, compare a renderização RGB original com o GIF aberto. Um defeito presente apenas no GIF não autoriza alterar curvas do clipe.

## Caso de verificação proposto

Exporte uma prévia de 45 quadros a 30 FPS com duas vistas lado a lado. O total-alvo é de 1,5 segundo de playback. Sem quadro de fechamento extra, confirme a contagem, a soma de atrasos e a leitura de um gesto frontal e lateral. A prévia prova que o artefato de revisão mostra a sequência; não prova importação ou execução no Studio.

## Origem

[Histórico, direitos e exclusões](SOURCE.md) · [Licença MIT](LICENSE.txt). Caso de verificação proposto, não executado no Blender ou no Studio.
