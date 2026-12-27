# Auditoria do catálogo: seis frentes

Revisão de origem: `9ef63f9194aad4434237df345443ad14ea7b7c8c`. Esta rodada é de análise defensiva dos itens do catálogo. Nenhum download foi executado; não houve testes ofensivos, deploy nem auditoria de serviços ao vivo. Os recibos novos ficam restritos aos resultados do [lote com varredura integral](2026-12-26-lote-seis-frentes.json).

| Frente | Resultado e limite |
| --- | --- |
| PNGs | 16 downloads canônicos locais lidos e decodificados integralmente, com CRC, sequência de chunks, stream zlib e índices verificados; ClamAV e YARA sem detecções no executor isolado. |
| Skills | Cada nova decisão está no comprovante com versão, árvore exata e cobertura do antivírus. Scripts, quando presentes, foram lidos como texto e não executados. |
| Agentes | Os dois agentes nativos têm recibos existentes para as versões entregues; nenhum novo selo. |
| Diretrizes | As 11 diretrizes canônicas já têm recibos para o conteúdo atual. A frente foi redirecionada ao vault documental. |
| Vaults, MCPs e plugins | Três conjuntos textuais de vaults foram completamente inspecionados e escaneados; o selo não foi emitido porque o verificador ainda não vincula a entrega de ZIP ao conjunto dos membros do vault. A triagem encontrou também 37 plugins com ZIP versionado, mas não auditou todos esses arquivos. O MCP Roforge Serverless é um serviço acompanhado de documentação, não um pacote local independente. |
| RBXMX e arquivos compostos | O único RBXMX avulso desse repositório já tem recibo. As três amostras ZIP abaixo contêm XML de mapa ou interface, fora do perfil de animação; revisar só o XML interno não valida o ZIP entregue. |

## Itens adicionais sem Verificado

| Chave canônica | Motivo |
| --- | --- |
| `catalog:vault:roforge-portais-visuais-limiar-vfx` | 6 membros servidos mais índice e manifesto limpos (8/8); falta vincular e verificar a entrega ZIP do vault no mecanismo de recibos. |
| `catalog:vault:roforge-homologacao-malha-estatica-roblox` | 8 membros servidos mais índice e manifesto limpos (10/10); falta vincular e verificar a entrega ZIP do vault no mecanismo de recibos. |
| `catalog:vault:gizmo2d-geometria-de-interface-roblox` | 6 membros servidos mais índice e manifesto limpos (8/8); falta vincular e verificar a entrega ZIP do vault no mecanismo de recibos. |
| `catalog:vault:creatorhub-paineis-3d-roblox-hud-e-mundo` | 7 arquivos UTF-8 com hashes conferidos; o scanner remoto tratou a codificação enviada como binária e concluiu 0/7 varreduras. Ainda falta confirmar a entrega ZIP. |
| `catalog:asset:jade-crypt-blockout-01` | ZIP com mapa RBXMX, Grade.json e textos; não é RBXMX avulso de animação. Falta inspeção/varredura integral do ZIP e dos membros com perfil próprio. |
| `catalog:asset:egomoose-ui-checkbox` | ZIP com interface RBXMX e textos; não é RBXMX avulso de animação. Falta inspeção/varredura integral do ZIP e dos membros. |
| `catalog:asset:recursos-roblox-legenda-acao` | ZIP com interface RBXMX e textos; não é RBXMX avulso de animação. Falta inspeção/varredura integral do ZIP e dos membros. |

Essa triagem de ZIP/vault é mantida separada da contagem já publicada de itens com decisão no verificador. As oito APIs do [relatório anterior](2026-12-26-sem-selo.md) continuam com **Oficial**, sem **Verificado**. Falta de suporte ou cobertura não equivale a detecção de malware.

## Evidência adicional dos vaults escaneados

Digest SHA-256 da lista JSON compacta `[[caminho relativo, SHA-256 do arquivo], ...]`, na ordem da árvore Git, UTF-8 sem quebra final. Nenhum digest é do ZIP gerado.

| Vault | Árvore Git | Arquivos / bytes | Digest da lista |
| --- | --- | --- | --- |
| Portais visuais | `c8d14aec9b1676ff1db611a2adb0816a349ee32a` | 8 / 32.622 | `c150621d5975a13e967c943e8ea810c3b46b5934087c0ae6453a4b4346db85c2` |
| Homologação de malha | `09ab2a416aba7ec75b64c4fd4b3020568d8e6549` | 10 / 14.372 | `e4e2be423948c6f6a1ba70bc7e23656ce86d20c617dd5dec664a956a8d8a96f0` |
| Gizmo2D | `4b5d3cc354fbf121519ac5fe74c83d717ebe2f2f` | 8 / 13.772 | `86dded01d0505d9bb39696e1a3e61dac4e169372f2eca163795a6a5b514ab0a7` |
