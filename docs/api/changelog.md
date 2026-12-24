# Histórico dos namespaces

- 2026-12-13: V0 sistema; V0.5 documentação; V1 usuários, desejos, notificações e lançamentos administrativos; V2 Editor2D; V2.2 Editor3D; V2.5 EditorJogo em desenvolvimento; V2.7 Geração3D em breve; V3 catálogo de Skills/Agents/MCPs, Vaults e diretrizes; V3.5 assets.
- Editor2D e Editor3D possuem APIs executáveis distintas e documentação OpenAPI exclusiva. EditorJogo e Geração3D têm contratos e endpoints reservados que retornam indisponibilidade explícita, sem simular execução.
- MCP: `wishlist` consulta a lista pessoal, `wishlist_add` adiciona recursos indisponíveis e `wishlist_remove` desfaz o acompanhamento. Descoberta por `discover(domain: "v2" | "v2.2" | "v2.5" | "v2.7")`.
- A comunidade possui dependências internas e externas, coleções, roadmap, FAQ, showcases moderados, reputação e controles LGPD. As regras de autenticação e autorização de V1 são aplicadas no servidor.
- Renderização e testes de execução no Roblox Studio não são realizados pela API; a resposta explicita as limitações.
