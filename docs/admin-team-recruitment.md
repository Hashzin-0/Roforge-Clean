# Administração, anúncios e recrutamento do Roforge

## Acesso seguro
- O servidor valida o usuário Supabase com `auth.getUser`, consulta `team_members` na base privilegiada e retorna HTTP 404 em `/admin` para visitantes, usuários comuns e sessões inválidas. A interface sozinha nunca concede acesso.
- Atribuição de cargos depende de UUID da conta; os dois e-mails fundadores são vinculados automaticamente a `owner` somente **após confirmação de e-mail no Supabase Auth**. Não se criam contas nem se confere acesso a e-mails não registrados.
- Proprietários: `aymatsu00@gmail.com` e `hashiramanakamoto0@gmail.com`. O gatilho não concede cargo apenas por um campo de perfil controlado pelo cliente.
- `team_members` é fonte autorizadora. O trigger espelha cargo para `raw_app_meta_data.roforge_role` para compatibilidade com as rotas existentes; nem `user_metadata` nem argumentos do cliente são usados como fonte de privilégios.
- Não exige MFA obrigatório. É recomendável disponibilizá-lo como opção.
- Owner > Admin > Moderator > Reviewer > User. Ninguém pode banir ou alterar cargo igual/superior; nem o outro owner.

## Rotas
- `/admin`, `/admin/users`, `/admin/members`, `/admin/submissions`, `/admin/reviews`, `/admin/versions`, `/admin/cases`, `/admin/reports`, `/admin/appeals`, `/admin/bans`, `/admin/privacy`, `/admin/logs`, `/admin/announcements`, `/admin/openings`, `/admin/applications`.
- `GET/POST /api/v1/admin`: corpo autenticado com Bearer JWT, autorização por cargo em cada operação, log de auditoria de mutações. GET recebe `?area=...`; POST recebe `action` e dados validados.
- `GET /api/v1/announcements`: notícias rotativas e *um único card* de recrutamento com todos os cargos abertos. `/equipe` mostra vagas e envia candidaturas, com `GET/POST /api/v1/team`.
- `reviewer` pode inspecionar e moderar publicações, versões e avaliações; `moderator` também atende denúncias, recursos, casos e penalidades; `admin` configura avisos, contrata cargos inferiores e atende privacidade; `owner` pode também abrir candidatura para admin.
- O processo seletivo começa fechado para todos os cargos. Admin não abre vaga de admin. Só owner pode abrir/fechar vaga de admin ou aceitá-la.

## Segurança e limitações
- Novas tabelas têm RLS ativado, sem políticas para clientes anônimos ou autenticados, e acesso apenas por serviços server-side. Chaves privilegiadas nunca são enviadas ao navegador.
- Evidências têm links assinados temporários; Gemini é apenas triagem consultiva, persistida na avaliação para análise humana.
- A aplicação de sanção deve ser motivada e registrada. Ações antigas de penalização também verificam se o alvo tem cargo inferior.
- Testes de navegador com login real e as contas fundadoras dependem do primeiro cadastro/ativação delas. Ausência de usuários no Auth impede validar esse percurso sem cadastro real.
- A PR permanece aberta. Aplicar SQL em ambiente ativo não equivale a publicar interface web.
