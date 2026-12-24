---
name: creatordocs-avatar-fixacao-rigida
description: Diferencia desalinhamento por ponto de fixação, orientação ou escala ao ajustar óculos, chapéus e itens rígidos.
---

# Ajuste de acessórios rígidos em Roblox

Use para acessórios que devem acompanhar uma parte do corpo pela fixação, sem deformar como um tecido. Exemplo: óculos que entram no rosto quando o personagem troca de corpo.

### Valide a fixação, não só a pose

1. Identifique a categoria de acessório e o ponto de fixação pretendido. No fluxo de ajuste do Studio, escolha a modalidade rígida. Confirme qual Attachment o Handle possui e qual Attachment correspondente existe no personagem de teste.
2. Compare frente, lado e perfil no mesmo tamanho. Separe três sintomas: peça acompanhando a parte errada, rotação errada no ponto certo e distância errada do corpo. Ajuste o vínculo, orientação ou offset separadamente. Evite mover a parte do corpo do jogador para compensar um erro da peça.
3. Confira o material e a escala do Handle, mas não use WrapLayer para esconder um problema de um item que deve permanecer rígido. Se a proposta é deformar com a malha, troque o fluxo para roupa em camadas e não misture as duas técnicas.
4. Repita em dois corpos compatíveis e em uma pose que gira a articulação associada. Teste reequipar após troca de visual ou respawn e verifique colisão/visibilidade das peças próximas sem introduzir lógica física no ajuste.
5. Entregue o tipo de fixação, ponto correspondente no corpo, registro de offset e capturas de pelo menos duas vistas. Limite a compatibilidade aos rigs realmente testados.

Não publica para o Marketplace nem inclui malha ou fontes de terceiros. Use o asset que você está autorizado a ajustar.
