# Auditoria do catálogo: reteste de ZIPs e conclusão dos PNGs Nikoichu

Revisão de origem: `c25dfd0295c792c5da96bfc5dfe6fce9b9268c5e`. Seis frentes defensivas, sem executar conteúdo de terceiros. Os 17 PNGs locais restantes dos 63 itens Nikoichu e duas Skills (40 arquivos) passaram na análise estática e no ClamAV/YARA. A checagem de integridade aprovou os 19 recibos novos e recusou uma cópia com bytes alterados. Acumulado do verificador: 103 de 111, com oito APIs próprias sem **Verificado**. Os detalhes por arquivo estão no [lote de conclusão](2026-12-26-lote-conclusao-nikoichu.json).

## Retestes da triagem separada, sem selo

| Item | Evidência nova e limite remanescente |
| --- | --- |
| `catalog:vault:creatorhub-paineis-3d-roblox-hud-e-mundo` | Reenvio UTF-8 exato: 31.387 bytes, sete membros, ClamAV e YARA 7/7 limpos, sem indicadores estáticos. Índice Git `2751e43837518bc52da15361e12d3020c369b270`, manifesto Git `8e13fc06e2643b4ea6b36df409189e6a5c0177c8`. O ZIP entregue ainda não foi vinculado ao verificador. |
| `catalog:vault:roforge-portais-visuais-limiar-vfx` | Empacotador intacto em cópia isolada; seis membros coincidem com o índice e hashes auditados, nenhuma omissão, duas saídas idênticas. SHA-256 do ZIP local: `d1fe1f60feeecd6d46582254d94e89438da5153fbfc8384bbc78c1c6bc593c23`. Não foi publicado nem testado em produção. |
| `catalog:vault:gizmo2d-geometria-de-interface-roblox` | Mesmo teste para seis membros e nenhuma omissão. SHA-256 do ZIP local: `e57c47c4d7be6358df6ef5b62b48baba6326ad9b10c50b9eff0b70de4c5f9a4b`. Não foi publicado nem testado em produção. |
| `catalog:vault:roforge-homologacao-malha-estatica-roblox` | Não repetido: permanece com conteúdo textual limpo, mas sem validação de entrega do ZIP e sem recibo de vault. |
| `catalog:asset:jade-crypt-blockout-01` | Perfil estático experimental de mapas XML aceitou a amostra (41 instâncias). Falta antivírus do ZIP e membros, validação canônica do contêiner e revisão independente. |
| `catalog:asset:egomoose-ui-checkbox` | O perfil estático experimental de interfaces aceitou a amostra (14 instâncias). Faltam os mesmos controles de ZIP, membros e revisão. |
| `catalog:asset:recursos-roblox-legenda-acao` | O perfil estático experimental de interfaces aceitou a amostra (11 instâncias). Faltam os mesmos controles de ZIP, membros e revisão. |

O protótipo estrito para ZIPs textuais passou em seis controles com arquivos sintéticos benignos. Ele valida limites, integridade, caminhos e expansão, sem extrair ou executar membros. O perfil XML passou em outros seis controles. Nenhum protótipo habilita selos sozinho. O gate vigente não admite recibos de vault/ZIP, e os 37 plugins inventariados antes não foram auditados por inteiro nesta rodada.
