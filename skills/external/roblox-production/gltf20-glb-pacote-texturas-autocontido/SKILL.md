---
name: gltf20-glb-pacote-texturas-autocontido
description: "Inspecione referências locais de buffers e imagens antes de entregar um glTF para Studio, sem supor que a extensão .glb garante um pacote autocontido."
---

# Verificar se um GLB leva junto a malha e as texturas

## Quando usar

Um quiosque de cenário aparece completo na máquina de autoria, mas sem material quando o arquivo vai para outro desenvolvedor. Antes de substituir URLs ou converter formatos, verifique o que o pacote realmente contém.

## Procedimento

1. Separe **contêiner**, **buffers** e **imagens usadas pelos materiais**. O GLB empacota JSON e pode ter um bloco BIN; arquivos GLB ainda podem apontar para recursos externos. Em um arquivo `.gltf` solto, não conte apenas o JSON como arquivo entregável se os dados precisam dos vizinhos.
2. Para cada buffer, identifique se os bytes estão no BIN, incorporados no JSON ou referenciados fora. Para cada imagem usada por uma textura, identifique se vem de um `bufferView` com tipo de mídia ou de URI. Uma URI de dados é conteúdo incorporado; um caminho relativo não é. Não renomeie um `.gltf` para `.glb` para tentar corrigir empacotamento.
3. Se o contrato é arquivo único, rejeite a exportação que exige arquivos externos ou solicite nova exportação que inclua os recursos autorizados. Não siga referências de rede como parte de uma inspeção estática e nunca presuma direitos sobre texturas que o exportador consegue localizar.
4. Valide a entrega em uma pasta temporária que não tenha os arquivos de origem. Se a prévia continua funcionando só na pasta anterior, a dependência não desapareceu. Um modelo sem imagens pode ser autocontido; a falta de uma imagem só é aceitável se o material não a exigir.

## Caso de verificação proposto

Compare duas exportações do mesmo quiosque, uma que incorpora a imagem na entrega e outra que depende de PNG vizinho. Faça o teste isolado sem cache e anote as referências necessárias. Uma entrega pode usar arquivos vizinhos se for distribuída deliberadamente como conjunto completo; ela só não deve ser rotulada como GLB autocontido.

## Origem

[Autoria e escopo das fontes](SOURCE.md) · [Licença CC BY 4.0](LICENSE.txt). Guia documental sem binário, script ou comando embutido. O caso de verificação é proposto, não foi executado no Roblox Studio.
