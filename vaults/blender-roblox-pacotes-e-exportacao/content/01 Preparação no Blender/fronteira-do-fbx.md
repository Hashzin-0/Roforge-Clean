# Por que a exportação não se confunde com a cena inteira?

Numa cena com várias bancas, a equipe quer exportar somente um conjunto. O exportador de referência trabalha com uma coleção ativa durante a chamada FBX. Quando o alvo é um objeto, o exportador cria uma coleção temporária para isolá-lo; quando já é uma coleção, usa essa coleção como alvo. Ao sair da etapa, recupera a coleção ativa anterior e remove a temporária, se houver. A fronteira da exportação é o alvo escolhido, não tudo o que está visível na área 3D.

A configuração da referência usa Y como eixo vertical e menos Z como direção à frente; escala global e opções de animação dependem das preferências. Também pede a incorporação de texturas. Pedir que a exportação incorpore texturas não prova que o material do Studio já reproduz a aparência do Blender.

Para diagnosticar, verifique três resultados em separado: hierarquia, geometria e aparência. Se o adereço aparece virado, confira o referencial de eixos e a orientação do modelo antes de alterar todas as escalas. Para animação ou material, confira em separado as opções de exportação e o resultado observado no Studio. A revisão é documental e não executa o addon.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Corporation e colaboradores do Roblox Blender Plugin**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 37a7306c7](https://github.com/Roblox/roblox-blender-plugin/blob/37a7306c7fe6395d5589000560aee46b380544b4/lib/export_fbx.py); seções de referência: export_fbx: coleção de trabalho; export_fbx: parâmetros de FBX; export_fbx: restauração no finally. [Licença da fonte e desta edição: MIT](https://github.com/Roblox/roblox-blender-plugin/blob/37a7306c7fe6395d5589000560aee46b380544b4/LICENSE.md). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
