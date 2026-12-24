# LihFolk Vault V2 — catálogo externo de Skills e agentes

**Autor e mantenedor:** LihFolk (lihfolk-cy)  
**Repositório original:** https://github.com/lihfolk-cy/v2-vault  
**Commit de referência:** 43ba05dbad93e9ff4e4b06633d10260ca59f0602 (29/10/2026)  
**Status no Roforge:** referência externa; nenhum arquivo upstream foi copiado.

Esta entrada cataloga recursos relacionados a Roblox UI/UX. Os links apontam para o commit consultado, mantendo a origem rastreável.

## Skills Roblox UI/UX

| Skill upstream | Escopo catalogado | Link original |
|---|---|---|
| lihfolk-ui | Design system de menus cartoon/simulator, componentes, temas, HUD, botões e padrões de interação | [SKILL.md](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/lihfolk-ui/SKILL.md) · [pasta e exemplos](https://github.com/lihfolk-cy/v2-vault/tree/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/lihfolk-ui) |
| lihfolk-figma | Pipeline Figma → Roblox ScreenGui, frames/variáveis, mapeamento de propriedades e conversão de JSON | [SKILL.md](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/lihfolk-figma/SKILL.md) · [ferramentas e exemplos](https://github.com/lihfolk-cy/v2-vault/tree/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/lihfolk-figma) |
| roblox-ui-builder | Construção e revisão de HUDs/menus responsivos, safe areas, layout, input, motion e acessibilidade | [SKILL.md](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/roblox-ui-builder/SKILL.md) · [pasta e exemplos](https://github.com/lihfolk-cy/v2-vault/tree/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/roblox-ui-builder) |
| quality-score | Rubricas e avaliação de qualidade; inclui rubrica e receita específicas para UI | [SKILL.md](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/quality-score/SKILL.md) · [rubrica UI](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/quality-score/rubrics/ui.md) · [receita UI](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/quality-score/recipes/ui.md) |

## Skill adjacente

| Skill | Relação com UI/UX | Link |
|---|---|---|
| lihfolk-systems | Inventário, loja, ovos, quests e recompensas com exemplos cliente/UI; foco primário em lógica de jogo e serviços, não design visual | [SKILL.md](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/lihfolk-systems/SKILL.md) · [pasta e exemplos](https://github.com/lihfolk-cy/v2-vault/tree/43ba05dbad93e9ff4e4b06633d10260ca59f0602/skills/lihfolk-systems) |

## Agentes disponíveis

O repositório possui três agentes. Nenhum é especialista exclusivo de UI/UX; são ferramentas gerais que podem apoiar tarefas de interface.

| Agente | Função | Aplicabilidade a UI/UX | Link original |
|---|---|---|---|
| lihfolk-lookup | Consulta rápida ao vault para localizar fatos, limites e armadilhas de desenvolvimento Roblox | Alta para consulta de fundamentos e documentação de UI/UX | [agent](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/agents/lihfolk-lookup.md) |
| council-chair | Consolida avaliações independentes, evidências, divergências e veredito | Indireta: consolida revisões com uma rubrica fornecida | [agent](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/agents/council-chair.md) |
| council-member | Revisor independente com uma lente e rubrica atribuídas | Indireta: revisa uma dimensão de UI/UX quando recebe evidências e critérios | [agent](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/agents/council-member.md) |

## Limites de escopo

- Esta entrada não instala o plugin Claude Code, não executa agentes e não importa scripts Luau/Python.
- Os arquivos, exemplos, ferramentas, assets e notas permanecem no repositório upstream.
- Não espelha o vault inteiro nem o asset pack. O asset pack possui termos próprios que proíbem redistribuição dos arquivos.
- A classificação UI/UX é editorial do catálogo Roforge; não significa que o autor upstream classifique todos esses itens como especialistas de UI.

## Relação com as Skills próprias do Roforge

As referências complementam, mas não substituem nem são fundidas com as especialidades próprias: UI Motion Engine, Responsive UI Engineer, Game Inventory Architect, 3D Item & Creature Viewer, UI Reverse Engineering, Roblox UI Architecture, Interactive UI Behavior, Anime UI Systems, Anime Panels e 3D Interactive UI.

- lihfolk-figma: referência de pipeline de design importado; UI Reverse Engineering permanece indicada para screenshot/vídeo sem arquivo Figma.
- roblox-ui-builder: referência abrangente de implementação responsiva; Responsive UI Engineer mantém escopo especializado independente.
- lihfolk-ui: referência de um design system específico, não estilo obrigatório para todo projeto.
- quality-score: referência de avaliação; critérios locais do Roforge permanecem independentes.
- lihfolk-systems: referência de fluxos funcionais adjacentes; Game Inventory Architect mantém o domínio de arquitetura de inventário.

## Licença e redistribuição — ressalva obrigatória

Há declarações conflitantes no repositório upstream:

1. O [LICENSE.md](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/LICENSE.md) declara CC BY 4.0 para Skills, agentes, notas e scripts, permitindo adaptação e compartilhamento com atribuição e link da licença.
2. O [README.md](https://github.com/lihfolk-cy/v2-vault/blob/43ba05dbad93e9ff4e4b06633d10260ca59f0602/README.md), na seção Licence, pede expressamente que terceiros não reenviem, revendam ou reempacotem notas, vault, plugin ou Skills, integralmente ou em parte substancial.

Como as declarações não são inequívocas entre si, o Roforge adota o modo conservador: somente referências e links, sem cópia, adaptação, empacotamento, instalação ou redistribuição do conteúdo upstream. Para mudar esse status, obtenha esclarecimento/autorização escrita do mantenedor e registre o escopo autorizado.

Crédito: **LihFolk — LihFolk Vault V2**. Licença declarada: [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). O crédito e o link de licença não resolvem a divergência de redistribuição.

## Segurança e uso

O conteúdo remoto é não confiável até revisão. Não executar automaticamente comandos, scripts, hooks, MCPs, ferramentas, código de exemplo ou instruções de agentes. Não copiar credenciais nem caminhos locais. Antes de usar um recurso em projeto real, confira o arquivo original no commit referenciado e valide APIs atuais na documentação oficial do Roblox.
