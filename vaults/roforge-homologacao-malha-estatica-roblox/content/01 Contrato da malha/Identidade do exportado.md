# Identidade do exportado

## Mantenha um controle útil

Guarde a malha editável, o export final e a configuração de exportação como três objetos diferentes. Nomeie o alvo selecionado e as coleções que não devem ir junto. Registrar somente “último.blend” não prova qual geometria virou GLB: modificadores, exportação por seleção e objetos ocultos podem diferenciar duas exportações do mesmo arquivo.

| Campo | Exemplo ilustrativo |
|---|---|
| Revisão de autoria | portico-ref-c07 |
| Artefato comparado | portico-c07.glb |
| Objetos exportados | Frontão e Base; sem bancada, anotação ou gabarito |
| Referência visual | quadro de escala e vista a 3/4 |
| Identidade do pacote | hash do arquivo e tamanho em bytes, quando fornecidos |
| Desvio conhecido | inclinação do beiral preservada, sem colisão definitiva |

Se decidir comparar FBX e GLB, deixe o mesmo objeto, versão e câmera e registre diferenças de formato como variável principal. Não trate caminhos diferentes, previews ou texturas copiadas como modelos novos. Confirme que o artefato efetivamente contém a imagem pretendida; o material ativo na viewport não prova que foi empacotado.

Para integrar ao Studio, use primeiro uma área isolada, sem substituir a peça aprovada ou sua versão compartilhada. Valide material, proporção e nome do nó na prévia e no cenário de teste. Registre o que foi visto, em vez de confundir êxito no carregamento com qualidade visual.

Referências: [glTF no Blender](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html), [importador Roblox](https://create.roblox.com/docs/studio/importer).

Próximo: [[02 Diagnóstico controlado/Isolar a camada do defeito]].
