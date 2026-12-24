---
name: creatordocs-ikcontrol-contato-mao-alvo
description: "Valide o alcance de uma cadeia de braço e separe alinhamento de posição, orientação e transição."
---

# Contato da mão com alvos em movimento

Use para apoiar a mão em uma alça ou objeto de cena que se move. Faça a prova em uma cópia do rig do próprio projeto, sem alterar a animação base ou colisão em produção.

1. Identifique a cadeia por instâncias, não por nomes imaginados. No R15 de referência, use a parte superior do braço como ChainRoot e a mão do mesmo lado como EndEffector. Valide a cadeia e a orientação do ponto de contato antes de adaptar a um rig próprio. Um braço R6 sem a articulação esperada precisa de um clipe alternativo, não da mesma configuração.
2. Fixe um Attachment de teste no objeto para definir o objetivo da mão. Primeiro use Position para observar alcance sem impor rotação. Se a palma precisa acompanhar o eixo da alça, teste Transform em uma segunda tomada e revise EndEffectorOffset: o centro da mão e a superfície de apoio não são o mesmo ponto.
3. Compare alvo estático alcançável, alvo lateral móvel e alvo além do comprimento da cadeia. Use Pole para orientar o plano do cotovelo somente se necessário. Marque fora de alcance e reduza o contato ou volte à pose base, sem deformar a malha para forçar encaixe.
4. Acompanhe Weight para a transição visual; use Enabled falso quando precisar realmente desligar o solucionador. Avalie SmoothTime durante aceleração e na parada do objeto. Se outra cadeia tocar a mesma região, ligue cada controle isoladamente antes de comparar os dois.

Fixture proposta: o objeto entra no alcance, cruza lentamente a frente do avatar e sai. Registre erro de posição em studs e erro angular apenas na tomada Transform. Distingua erro de cadeia, atraso de suavização e alvo fora de alcance. Ao desligar, confira retorno à animação base e se o acessório permaneceu encaixado. Não certifique compatibilidade com rigs que não testou.
