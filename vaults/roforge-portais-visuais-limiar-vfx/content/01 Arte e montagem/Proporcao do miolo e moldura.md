# Proporção do miolo e moldura

A moldura de uma passagem não precisa ter o mesmo tamanho da figura que sinaliza o fluxo. Use o vão da maquete como limite físico e preserve a silhueta do atlas dentro dessa abertura, com margem para a pedra, o texto e o feedback.

1. Anote as dimensões reais da face e o aspecto do conteúdo. Numa face de 6 × 9 studs, uma arte quadrada com lado máximo de 6 studs fica com 3 studs livres no eixo vertical; confira como distribuir a sobra sem cobrir o batente.
2. Compare dois modos de SurfaceGui na réplica de bancada. FixedSize deixa o espaço de projeto ligado ao CanvasSize. PixelsPerStud liga a densidade ao tamanho da face. Se a peça vai ser redimensionada no catálogo, trate essa decisão como contrato do componente e ensaie duas medidas antes de entregar.
3. Para um miolo que não pode ficar oval, fixe a proporção com UIAspectRatioConstraint ou um contêiner de proporção controlada. Não troque a largura do vão para prender uma arte de proporção incorreta.
4. A área que representa o sucesso deve permanecer separada: ela pode caber no rodapé estável da moldura enquanto o miolo se adapta ao espaço. Não use o desenho para definir o mecanismo de passagem.

Registre a medida, a proporção e o espaço que sobrou. Se houver rosto duplo, guarde a mesma lista por lado. **O tamanho disponível e a densidade de pixels são decisões diferentes.**

[[Conferir atlas sem deformar os quadros|Próximo: prévia do atlas]] · [[00 Start Here/Home|Índice]]


**Referências técnicas CC BY 4.0:** [SurfaceGuiSizingMode.yaml](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/enums/SurfaceGuiSizingMode.yaml#L16-L28) · [UIAspectRatioConstraint.yaml](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/UIAspectRatioConstraint.yaml#L36-L46). Síntese original do Roforge, sem teste no Roblox Studio.
