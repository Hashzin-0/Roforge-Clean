---
name: creatordocs-r6-canais-poses-e-raiz
description: "Confirme nomes e parentesco de poses para recuperar uma cabeça que não acompanha o gesto sem alterar a junta neutra do boneco."
---

# Diagnosticar um canal mudo numa animação nativa R6

### Caso: a cabeça do guia continua imóvel
Você já tem um boneco R6 do Studio e uma sequência que deveria mover a cabeça de um guia. Um canal parcial funcionou, mas outro não reagiu. Preserve a pose neutra da junta enquanto identifica o vínculo ausente.
1. Em uma cópia do clipe, confira a cadeia **HumanoidRootPart → Torso → Head** em cada quadro analisado. Uma pose de Head aparece abaixo do Torso; o nome do Motor6D correspondente não substitui o nome da peça no canal. Compare também o vínculo observado no seu boneco de destino.
2. **Pai certo antes do ângulo.** Faça duas versões controladas, a original e uma cópia com apenas o nome e o pai corrigidos. Mantenha o transform da pose igual no quadro escolhido. Se o canal volta a reagir, o defeito que você isolou era a associação, não a amplitude.
3. O motor aplica a pose ao deslocamento relativo ao animar. **C0 e C1** representam a montagem de referência da junta; não reescreva esses valores para mascarar uma pose que aponta à peça errada. Só compare a orientação da pose depois de verificar a árvore e a referência neutra.
4. Refaça o teste com a animação de descanso parada e depois coexistindo com ela. Na primeira execução você quer evidência de que a pose aparece; na segunda ainda é preciso observar se outro movimento disputa o canal.
5. Entregue a árvore esperada, a divergência encontrada e dois quadros com ângulo igual antes e depois da correção. Se a alteração foi feita só no XML, marque reprodução no Studio como não verificada.
