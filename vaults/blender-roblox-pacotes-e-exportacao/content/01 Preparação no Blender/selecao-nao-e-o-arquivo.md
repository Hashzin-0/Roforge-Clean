# O que da cena foi realmente selecionado para enviar?

Uma feira do jogo tem uma banca, as caixas de mercadoria e uma câmera usada só para imagens de referência. No painel do Blender, ver a câmera destacada não significa que ela entra no pacote. A implementação oficial examina a seleção em áreas do Outliner e da vista 3D e filtra os tipos que aceita para transferência. Uma coleção só entra nesse levantamento se contiver algum objeto elegível. Se o mesmo item estiver selecionado em dois painéis, o levantamento não o conta duas vezes.

A lista interna contém, entre outros, malhas, armaduras, curvas, metaballs e texto. Isso descreve o filtro local; não é promessa de que qualquer conjunto desses itens seja aceito como um ativo completo. Os comentários da implementação registram que o servidor espera uma malha dentro do ativo. Uma coleção de organização vazia e uma coleção com geometria são casos diferentes.

Revise a cena nomeando previamente a geometria esperada e deixando câmeras e luzes de referência claramente separadas. Compare depois a seleção pretendida com a hierarquia disponível no Studio. Contar todos os objetos do arquivo Blender não é uma medida útil da quantidade transferida.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Corporation e colaboradores do Roblox Blender Plugin**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 37a7306c7](https://github.com/Roblox/roblox-blender-plugin/blob/37a7306c7fe6395d5589000560aee46b380544b4/lib/get_selected_objects.py); seções de referência: Docstring do módulo; get_selected_objects; Filtro de objetos e coleções. [Licença da fonte e desta edição: MIT](https://github.com/Roblox/roblox-blender-plugin/blob/37a7306c7fe6395d5589000560aee46b380544b4/LICENSE.md). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
