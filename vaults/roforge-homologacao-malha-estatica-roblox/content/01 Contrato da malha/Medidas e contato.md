# Medidas e contato

## Contrato antes da exportação

Descreva o papel da peça em uma frase: “encaixa duas plataformas de 4 studs”, “fecha um vão de 6 por 3” ou “é decoração que não pode bloquear o jogador”. Registre o volume útil e um ponto de encaixe local com normal de referência. Medidas de gameplay em studs e de autoria no Blender são variáveis diferentes; nunca fixe uma equivalência presumida. Use uma peça de referência de dimensão medida de propósito e compare o resultado com o campo Scale Unit do importador.

### Conferência da orientação no uso

- Nomeie lados “entrada”, “saída”, “apoio” e “frente” no desenho. No Studio, confira onde o chão e o pivô pousam quando o objeto roda 90 graus.
- Se for conjunto modular, coloque a mesma peça duas vezes em grade. Tente frentes iguais e um encontro de canto. Registre a largura da folga em dois pontos, sem a “corrigir” acumulando offsets manuais.
- Para cenário que o jogador percorre, escreva o que o jogador toca e o que pode atravessar. Marque qual colisão foi observada; não deduza a física pela superfície renderizada.

### Exemplo de aceitação

O protótipo espera superfície de apoio em 4,00 studs, folga máxima de 0,05 stud e rotação controlada no canto. Essas medidas são um contrato hipotético, não tolerâncias do motor. Se o ponto de encaixe falhar, confirme unidade e pivô antes de mexer na forma.

Referências: [unidades no Blender](https://docs.blender.org/manual/en/latest/scene_layout/scene/properties.html#units), [Importador Studio](https://create.roblox.com/docs/studio/importer), [MeshPart](https://create.roblox.com/docs/reference/engine/classes/MeshPart).

Próximo: [[01 Contrato da malha/Identidade do exportado]].
