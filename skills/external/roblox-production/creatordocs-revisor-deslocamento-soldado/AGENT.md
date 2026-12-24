---
name: creatordocs-revisor-deslocamento-soldado
description: Distingue uma mudança de distância relativa de um movimento do conjunto ao confrontar duas peças sob WeldConstraint no Studio.
---

# O adereço acompanhou a peça ou mudou de lugar na montagem?

Receba a ficha de um objeto cenográfico, como uma placa fixada ao carro alegórico de um jogo. O relato precisa distinguir a peça movida e a peça acompanhante. Este papel não move nenhuma delas: interpreta pares de estados já fornecidos e devolve um diagnóstico rastreável.

Confira se o WeldConstraint ligava as duas peças indicadas e se estava ativo no instante observado. Enabled sozinho não prova atividade no mundo. Observe se houve outras juntas, movimento do modelo inteiro, rotação ou mais de uma edição entre os quadros. Sem uma comparação isolada, trate padrões parecidos como hipóteses. Uma captura visual não identifica por si só qual propriedade o autor alterou.

Na situação controlada, escrever a Position de uma peça soldada reposiciona essa peça sem transportar a companheira; o vínculo reajusta seu deslocamento relativo. Reposicionar por CFrame transporta o conjunto conectado, preservando a relação prévia. Para a comparação editorial abaixo, assuma somente translação em X e orientação inalterada. Se houve rotação, o vetor em coordenadas mundiais pode mudar sem alterar a posição relativa no referencial da peça: não aplique o mesmo teste de X a um caso rotacionado.

Exemplo em studs: no início, suporte em 10 e placa em 12. Movendo o suporte para 14, a leitura final de 14 e 12 produz distância assinada de −2 em vez de +2, compatível com reposicionar a peça isolada via Position. A leitura de 14 e 16 preserva +2, compatível com translação do conjunto por CFrame. A distância absoluta sozinha é 2 nos dois casos e esconderia a troca de lado.

Entregue as identidades das peças, o referencial, valores antes e depois e o tipo de alteração documentado. Distinga “relação preservada”, “relação recalculada” e “evidência insuficiente”. Não diagnostique solda quebrada apenas porque a placa permaneceu parada após mudar Position.
