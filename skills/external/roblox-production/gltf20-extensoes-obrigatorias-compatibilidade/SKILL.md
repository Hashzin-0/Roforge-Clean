---
name: gltf20-extensoes-obrigatorias-compatibilidade
description: "Faça triagem de extensionsUsed, extensionsRequired e dados alternativos em modelos glTF, sem confundir conformidade da especificação com suporte do Roblox Studio."
---

# Distinguir extensão de glTF opcional de bloqueio real de importação

## Quando usar

O mesmo modelo abre no visualizador web e falha em outra ferramenta, ou aparece sem a geometria que deveria ser exibida. A extensão de arquivo está correta, mas isso não garante que todos os recursos necessários sejam reconhecidos.

## Procedimento

1. Registre a versão declarada do glTF e as duas listas no documento. `extensionsUsed` enumera extensões utilizadas; `extensionsRequired` é o subconjunto que o arquivo exige para carregamento apropriado. Uma lista não equivale à lista de suporte do Studio.
2. Cruze cada dependência obrigatória com o suporte comprovado do importador-alvo. Sem evidência, marque a compatibilidade como não demonstrada. Para extensões opcionais, procure dados de núcleo que sirvam de alternativa e compare o que muda ou desaparece sem o efeito adicional.
3. Se a entrega precisa de ampliações que o destino não compreende, peça ao fornecedor uma exportação base ou reexporte a partir do projeto autorizado. Não apague a declaração de extensão no JSON só para passar na inspeção: os dados continuam exigindo aquele decodificador ou comportamento.
4. Compare lado a lado duas exportações do mesmo modelo, com a mesma configuração de cena. Um validador de formato pode identificar estrutura inválida; abrir no visualizador web prova apenas que aquele visualizador processou o arquivo. Para afirmar Roblox testado, produza uma evidência do Studio.

## Caso de verificação proposto

Separe três descrições confiáveis ou fixtures inertes: glTF de núcleo, glTF com extensão opcional e dados alternativos, glTF que depende de extensão sem suporte confirmado. Classifique cada entrega e indique o próximo passo, sem dizer que abrir o primeiro arquivo valida os outros. Para a extensão opcional, registre a diferença de aparência, não só “abriu”.

## Origem

[Autoria e escopo das fontes](SOURCE.md) · [Licença CC BY 4.0](LICENSE.txt). Guia documental sem binário, script ou comando embutido. O caso de verificação é proposto, não foi executado no Roblox Studio.
