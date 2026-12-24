---
name: creatordocs-portal-limiar-dupla-face-estados
description: "Monta o plano visual de duas direções de passagem, com moldura, miolo animado e sinal independente para cada lado do vão."
---

# Montar a leitura de um portal de duas faces no Roblox

Monte um portal cenográfico entre um jardim e uma oficina. Quem se aproxima por lados opostos deve ler destinos diferentes, sem que um rótulo apareça invertido ou no lado errado. Esta atividade monta a arte nativa, sem lógica de movimentação.

1. Marque lado A no jardim e lado B na oficina com um objeto de referência diferente de cada lado: vaso e bancada, por exemplo. Num cartão editorial, anote A → Oficina e B → Jardim. Insira a moldura física no limiar e reserve uma BasePart plana independente para receber a arte; não use os objetos que o jogo utiliza para dizer se alguém passou.
2. Para cada sentido, use um SurfaceGui voltado a uma Face diferente da mesma BasePart, ou dois suportes orientados corretamente se a geometria exigir. Confirme a base e o Adornee efetivo. Antes de inserir arte, coloque dois rótulos temporários assimétricos que não possam ser confundidos: A → Oficina e B → Jardim, com uma marca só na esquerda em cada rótulo. Confira cada aproximação e retire os rótulos de ensaio. Uma textura legível em A não valida B.
3. Organize **moldura, miolo e confirmação** em ambos os sentidos. Preserve a abertura e os limites físicos como referência da moldura; use o miolo frontal como arte, sem mudança no registro lógico; use uma placa ou ícone separado para o destino e o retorno visual. Se a passagem só existir em A, B deve mostrar um estado próprio de indisponibilidade, não o mesmo sinal de entrada.
4. Faça uma folha de quatro casos: A disponível, B disponível, A indisponível e B indisponível. Peça que outra pessoa identifique destino e disponibilidade só pelo quadro. Texto e forma devem continuar legíveis mesmo se os tons forem parecidos. Mantenha **AlwaysOnTop desligado** para uma placa física que não deveria ser vista através de parede; confirme isso com um anteparo.
5. Deixe o sinal de sucesso separado e ausente até o estado confirmado pelo jogo. Não reuse a animação ambiente como sucesso. Ao revisar, teste retrospectivamente se o estado parado informa onde a entrada leva e se o feedback muda apenas no lado previsto. Só marque a arte aprovada quando as duas direções forem identificadas sem depender de cor.

**Entrega:** tabela lado/destino | Face e Adornee | quatro casos de leitura | evidência de oclusão física | dependência do estado confirmado. Não certifique travessia com base no desenho.
