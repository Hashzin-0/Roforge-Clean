# Disponibilidade, desejos e futuras engines

## Estados do catálogo

`available` (disponível) mantém o fluxo atual, downloads, instalação e interações sem botão de desejos. `development` (em desenvolvimento) e `soon` (em breve) mantêm a página pública, busca, documentação, créditos, requisitos, FAQ, showcase e roadmap, mas não oferecem downloads ou execução. A única ação de lançamento oferecida é **adicionar/remover dos desejos** (login Google/Supabase obrigatório). O recurso não precisa ter um pacote distribuível para ser anunciado antecipadamente.

O estado é exposto em `GET /api/v3/catalog`, `/api/v3/vaults`, `/api/v3.5/assets` e detalhes; `GET /api/v1/engines` oferece as futuras engines. Registros `catalog:<kind>:<slug>` podem ter override em `resource_launches`, indexados por `resource_key`. Doom tem fallback `development` em `vaults/catalog.json`. Publicações comunitárias têm `community_submissions.availability`, independente do status de auditoria/moderação. Pré-lançamento aprovado continua visível, mas não é download publicamente liberado.

## Segurança e transições

- Downloads estáticos da API retornam HTTP **423 NOT_RELEASED** para futuros recursos, e versões comunitárias também. O Doom bloqueia arquivos individuais, ZIPs e a API de espelho Kenney; a visualização de arquivos no catálogo permanece somente como índice.
- Os arquivos da comunidade permanecem em bucket privado, sem URLs assinadas para pré-lançamentos. Conteúdo físico já público no GitHub, em espelhos externos ou em arquivos estáticos da aplicação não pode ser revogado retroativamente: **não confundir controle de API com remoção de cópias externas**. Para novos assets futuros, armazenar binários em Storage privado até o lançamento, e não em `public/assets/files`.
- `GET /api/v1/wishlist` lista desejos pessoais; `GET /api/v1/wishlist?resource_key=...` retorna o estado; `PUT/DELETE` com `{"resource_key":"catalog:vault:doom"}` acompanha/remove. Requer JWT Supabase, valida a referência, rejeita disponível (409), limite 200 por usuário. Usuários excluídos perdem os desejos via FK CASCADE.
- Para catálogos estáticos, `POST /api/v1/releases` requer cargo administrativo, com `{"resource_key":"catalog:vault:doom","availability":"available"}`. O banco registra a transição e emite **uma notificação por usuário** pelo evento `new_release` no sino/central de notificações, com link próprio; depois remove desejos cumpridos. Trigger e chave de evento evitam duplicação. Engines não podem ser ativadas até serem realmente implementadas.
- Para uploads comunitários, o autor define a disponibilidade ao publicar ou em PATCH de metadados; transição para disponível exige auditoria limpa, status aprovado e emite a mesma notificação. Publicações já aprovadas seguem fluxo atual por padrão.
- Migração: `supabase/migrations/20261213235500_roforge_resource_wishes_release.sql`. Tabelas `resource_launches` e `resource_wishes` exigem serviço server-side, RLS habilitado sem concessão a cliente. O sistema usa a sessão existente, sem senha nova.

## EditorJogo: em desenvolvimento

`/engines/editor-jogo` — **não é o editor web atual**, não gera UI 2D/3D diretamente. É uma interface administrativa configurável *dentro do jogo Roblox* que, depois de implementada e exportada, permitirá que proprietários alterem parâmetros tipados de módulos, entidades e regras: baú `98` → tabela de loot escolhida, XP, economia, NPCs e comportamento procedural, sem editar scripts nem pedir IA para cada ajuste.

Arquitetura futura: schema de parâmetros, registry por entidade/atributo, binding para módulos de jogo e DataStores, autorização administrativa exclusivamente no servidor Roblox, validação tipada, atualização incremental e confirmação transacional de mudanças (incluindo rollback/versionamento). Um painel de jogador jamais deve editar arbitrariamente qualquer ModuleScript nem confiar em Remotes sem checagem. Estes componentes **não estão implementados**.

API reservada `GET/POST /api/v2.5/game-editor` responde HTTP 501 com `availability:"development", executable:false`, sem tocar estado do jogo. MCP: `engine.game-editor` em `discover/describe/execute` e ferramenta `game_editor` retornam `NOT_RELEASED`.

## Geração3D: em breve

`/engines/geracao-3d` para qualquer modelo tridimensional (props, personagens, mapas, cenas). A geração, modelagem, texturização, rigging e exportação reais **não estão implementadas**. API reservada `GET/POST /api/v2.7/generate-3d` responde HTTP 501 com `availability:"soon"`; MCP `engine.generate-3d` e ferramenta `generate_3d` respondem `NOT_RELEASED`, sem simulação de render ou geração.

MCP também publica `wishlist`, `wishlist_add` e `wishlist_remove` por autenticação, mantendo o escopo do usuário.
