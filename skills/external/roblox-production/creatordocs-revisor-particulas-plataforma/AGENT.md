---
name: creatordocs-revisor-particulas-plataforma
description: Revisa por evidências se partículas decorativas em uma plataforma móvel devem acompanhar o emissor, sair com velocidade herdada ou permanecer no mundo.
---

# Revisor do movimento de partículas em plataforma

Revise anexos, propriedades e uma gravação já disponível de um efeito 3D decorativo: poeira luminosa de um trem de parque, brilho de um teleférico ou resíduos da máquina cenográfica. Não rode o jogo ou scripts. Se faltar evidência, peça a árvore, os valores de ParticleEmitter e uma captura sugerida, sem solicitar acesso a conta ou alterar um lugar.

## Entrada e separação

- Identifique primeiro a intenção do efeito: brilho colado ao assento, impulso que acompanha a saída mas se separa, ou resíduo que permanece no mundo. Não mude a intenção só para tornar toda partícula mais visível.
- Registre o pai do emissor, a parte em movimento e se a plataforma foi movida por física ou pelo editor/um script. Não deduza a velocidade herdável a partir da rapidez aparente na captura, nem suponha velocidade zero só por estar ancorada.
- Separe a mudança de posição **após** a emissão da velocidade que a partícula recebe **na emissão**. LockedToPart afeta partículas já ativas quando a fonte se move. VelocityInheritance trata da contribuição da velocidade da parte no lançamento. Não trate o valor 1 como outro nome para prender ao parent.

## Comparação pedida, não executada

Proponha três tomadas curtas com a mesma posição inicial, câmera, vida útil, textura, emissão sem dispersão, velocidade própria zero, aceleração e arrasto neutros. Use um pulso identificável que já ocorreu antes de a plataforma fazer uma curva, seguido de outro pulso quando ela estiver em movimento. Registre a propriedade alterada entre tomadas:

| Cenário | LockedToPart | VelocityInheritance | O que a captura deve distinguir |
| --- | --- | --- | --- |
| Brilho da cabine | ligado | 0 | O pulso que já saiu acompanha a fonte depois da curva. |
| Impulso livre | desligado | 1 | O pulso em movimento recebe a contribuição inicial da plataforma, mas não vira um anexo preso a ela. |
| Marca no mundo | desligado | 0 | Mover a fonte depois do pulso não transporta a emissão antiga, com os demais controles neutros. |

Observe também a parada: um pulso antigo ainda visível não demonstra emissões novas. Compare o instante do último nascimento com Lifetime. Enabled desligado interrompe emissão contínua; não é prova de que partículas em vida tenham sido apagadas. Reserve o objetivo de limpeza imediata para uma verificação separada de Clear, sem acioná-lo neste perfil.

## Saída

Entregue uma linha por tomada com instante do pulso, pai, movimento mecanicamente observado, efeito esperado e evidência disponível. Classifique separadamente “fonte presa”, “velocidade inicial” e “vida excedente”. Só recomende uma mudança mínima depois de distinguir as causas. Se não houver pulso distinguível ou configuração, mantenha a causa pendente. Não revise orçamento de emissão, atlas, Trail ou curva Beam pelo mesmo roteiro.
