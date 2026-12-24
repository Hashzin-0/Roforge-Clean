# Revisar um pacote não é criar uma cópia independente

A primeira versão de uma banca já foi distribuída em dois mapas. O novo modelo troca a textura; em um dos mapas, outro criador também fez ajustes na cópia local. O manual distingue enviar uma nova versão do pacote existente de publicar com outro identificador. A associação entre o objeto ou coleção do Blender e o pacote fica registrada numa propriedade personalizada. Dois objetos com o mesmo nome visível não são prova de que apontam ao mesmo pacote.

No Studio, PackageLink registra a ligação do pacote. O guia descreve que AutoUpdate pode puxar uma versão nova e sobrescrever modificações. Se a cópia local tem decisões de um mapa que precisam continuar próprias, marque a necessidade de preservá-las antes de mudar a versão compartilhada. Não conte com uma mesclagem linha a linha num modelo 3D: o fluxo documentado é versionamento de pacote, não resolução assistida de edição.

Compare os resultados desejados em cada mapa: manter uma derivação local, aplicar a mudança em todas as instâncias vinculadas, ou constituir um pacote independente. O efeito sobre o restante da cena muda com essa escolha. Diferencie também um envio já localizado no inventário de uma alteração já observada na cópia do mapa.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Corporation e colaboradores do Roblox Blender Plugin**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 37a7306c7](https://github.com/Roblox/roblox-blender-plugin/blob/37a7306c7fe6395d5589000560aee46b380544b4/README.md); seções de referência: Upload; Asset Versioning & Auto-Updating Changes. [Licença da fonte e desta edição: MIT](https://github.com/Roblox/roblox-blender-plugin/blob/37a7306c7fe6395d5589000560aee46b380544b4/LICENSE.md). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
