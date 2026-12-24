# Auditoria de recebimento — assets de 2026-12-15

Esta auditoria documenta **arquivos recebidos na conversa** e os 15 pacotes agora incorporados à branch da PR #51: 12 arquivos originais binários, dois RBXM preservados dentro de ZIPs e um ZIP grande separado em dois ZIPs autossuficientes. Os hashes SHA-256 foram conferidos na importação. A validação ZIP incluiu CRC de todas as entradas e inspeção de caminhos; não foi detectado `../` ou caminho absoluto nos ZIPs inspecionados. Isso **não comprova ausência de malware**. Nenhum script `.rbxm` foi executado.

| Arquivo recebido | Bytes | SHA-256 | Inspeção |
|---|---:|---|---|
| Blade Ball Stats 2.0.zip | 51317 | `42db96dcffdcfa5f10ae7428b0173c633c22f89286d09d3a8876d3721b0fbb66` | ZIP CRC OK |
| Events Icon Pack v3 (Basic).zip | 473966 | `ae60eade28fe12f3dc6c1057ba4931733afd39c9a00c7e48a988896657a7dcc9` | ZIP CRC OK |
| Free Icon Pack v3.1 (Basic).zip | 6372630 | `7db4f79005ab427ccaa87fc02eed074c8d2c3020eb5d70a0fc9a4bd222d5ab41` | ZIP CRC OK |
| R15 Movement System.rbxm | 296919 | `f6ee2a32d9c30d45455dea02a00155830e04bc6bbfd194a9f3cd93b2c081b585` | RBXM; scripts não executados |
| Rewards.rbxm | 15513 | `4c2617968ea6e57931b1d995206ec61a88ea9b5463ba153da412306a8698044c` | RBXM; scripts não executados |
| Tree_Pack.rar | 7553570 | `0a452517d92afa002f354934cb562896fe6c6d85926070b29eaf47f2db9d2b85` | RAR; índice legível, conteúdo não executado |
| candy-sky-islands.zip | 1755052 | `2fc9648187f0aa1648fd6278b8dbd1d2425f5e1545be734515f1451161533d6d` | ZIP CRC OK |
| crystal-sky-islands.zip | 1688395 | `a512c973d72994f2f82edd6f0e11dd7230af281cbd792d357bffe9a958184ca8` | ZIP CRC OK |
| fire-sky-islands.zip | 1769357 | `5de3db0d39d1153e4b9f277caf15a454c110d04fdd38fe20e7956d2b8148857b` | ZIP CRC OK |
| free-lowpoly-steppe-cliffs-asset-pack.zip | 1168599 | `f41fdb2717152008b241b33af2db5f99406bacdeb1af4bea424d8d32d283dfb2` | ZIP CRC OK |
| frost-sky-islands.zip | 1534627 | `57c826c5e6bc6c739713c6d714ff97f6f5af9903647cf9ebf7cf37a90bd4ec7c` | ZIP CRC OK |
| halloween-market-stall-stylized-low-poly.zip | 3001478 | `0c8f74987b43f0df74ab544b0259db0db9d9f832fc0638603138a98c8559cd92` | ZIP CRC OK |
| jungle-sky-islands.zip | 2206802 | `d66b10811e42724edb18a970b4fa779de2099bf78f7261bbe4d89668e7331730` | ZIP CRC OK |
| meadow-sky-islands.zip | 1963368 | `72669f32aef29e2e44f22d4cb9aad80995943f4e4e6a86a9b6309af9d898f2d8` | ZIP CRC OK |
| stylized-tree.zip | 129327218 | `8c3f5c20d38435ac9cfc4125badda1914360bef672fe7616b07a2b4a5c308eae` | ZIP CRC OK; 2 lotes locais <100 MB |

## Pacote grande

`stylized-tree.zip` foi separado localmente sem modificação do conteúdo dos arquivos em `stylized-tree-part-01.zip` (69.388.171 bytes; SHA-256 `fc025d6b03dd1810755e41af0c5708db9d79e0d464a5e406e01b142c3d68d4b1`) e `stylized-tree-part-02.zip` (59.939.069 bytes; SHA-256 `944498f5f409f7c4d374db3ad7c0c041b0f563b7264206d9e324b45b523dbc12`). Ambas passaram na checagem de CRC e foram reconstruídas e verificadas no GitHub Actions a partir de 108 blocos binários com hash individual, removidos da árvore final do commit. O formato do pacote original ZIP de 129.327.218 bytes não cabe em um único blob GitHub abaixo de 100 MB; as duas partes menores preservam a organização dos arquivos.

## Proveniência, autorização declarada e publicação

Em 2026-12-15, o responsável pelo Roforge **declarou expressamente ter recebido autorização específica para hospedagem e redistribuição gratuita de todos os 15 arquivos**. Trata-se de uma afirmação do responsável, não de uma licença nova emitida pelos titulares nem de verificação independente. A atribuição autoral original é preservada; as restrições gerais que constam das licenças não foram apagadas.

- **Shuriken Studio (6 ZIPs):** licença interna original restringe bibliotecas/pacotes isolados mesmo com crédito (https://shuriken.studio/legal/models). O download desta remessa no Roforge é baseado na autorização excepcional declarada pelo responsável.
- **gvesster (2 ZIPs):** licenças internas permitem uso em projetos, mas vedam recriar/revender packs (https://gvesster.itch.io/free-icon-pack e https://gvesster.itch.io/events-icon-pack). As cópias foram disponibilizadas sob a declaração específica.
- **gfxcomet (1 ZIP):** termos gerais restringem compartilhamento (https://gfxcomet.com/policy). A declaração de autorização específica para esta remessa foi registrada separadamente.
- **3 pacotes com autoria não identificada importados:** `halloween-market-stall-stylized-low-poly.zip`, `free-lowpoly-steppe-cliffs-asset-pack.zip` e `Tree_Pack.rar`. Permanecem com autoria não identificada, sem atribuição fabricada.
- **3 pacotes finais:** `Rewards.rbxm` foi encapsulado em `rewards-roblox-system.zip` (5.502 bytes), `R15 Movement System.rbxm` em `r15-movement-system-upload.zip` (243.637 bytes), preservando os originais sem executar scripts. O arquivo `stylized-tree.zip` foi dividido em duas partes ZIP independentes com hashes especificados acima. O download está disponível por arquivo no catálogo.

Os **15 pacotes importados**, apresentados como **16 arquivos ZIP/RAR físicos** (o Stylized Tree ocupa duas partes), ficam em `public/assets/files/community/`. Os 12 primeiros são bytes originais. Rewards e R15 preservam o RBXM original em um ZIP; o Stylized Tree foi particionado sem alterar os arquivos internos. Cada URL de transporte foi limitada ao SHA-256 e tamanho exatos do inventário acima em `assets/import-sources-2026-12-15.json`, verificados por `scripts/import-authorized-assets.py` no GitHub Actions, antes da criação do commit `d095fc34220c571c893bcd1007db1b8b15a080f1`. Não foram executados os scripts do Roblox que possam existir dentro de RBXM.

## Limites da análise

RAR: listado por parser sem extração/executáveis. Não foi realizado sandbox de execução, varredura antivírus completa de conteúdo binário RBXM, validação de modelos GLB/FBX dentro do Roblox Studio nem aprovação de direitos autorais. Não divulgar auditoria de arquivos compactados como garantia de integridade sem ameaças.

## Integridade dos arquivos derivados

- Rewards encapsulado: SHA-256 `74290b1479a554f5d7517395da0d93dea29bb6ba52b925d43fcbb5982379b934`; RBXM interno permanece com o SHA-256 original registrado acima.
- R15 Movement System encapsulado: SHA-256 `01a1f566f50f2e44d68ce75dd47a18250fbd2cdd0f6dc70e8f431cf433269252`; RBXM interno permanece com o SHA-256 original registrado acima.
- Stylized Tree: `stylized-tree-part-01.zip` SHA-256 `fc025d6b03dd1810755e41af0c5708db9d79e0d464a5e406e01b142c3d68d4b1`, `stylized-tree-part-02.zip` SHA-256 `944498f5f409f7c4d374db3ad7c0c041b0f563b7264206d9e324b45b523dbc12`. As duas partes são ZIPs independentes: primeira contém `source/big tree.zip`, segunda inclui as texturas.
- Manifesto de proveniência e de integridade dos 108 blocos de transferência em `assets/stylized-tree-transfer.json`. Reconstrução executada por `scripts/import-stylized-tree.py`.

A inspeção de integridade dos contêineres não constitui antivírus completo nem certificação de segurança de scripts Luau. Nenhum script recebido foi executado.
