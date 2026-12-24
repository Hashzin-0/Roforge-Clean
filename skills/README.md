# Biblioteca de Skills do Roforge

Skills são pacotes versionados para tarefas especializadas no Roblox Studio. Cada pacote próprio declara finalidade, gatilhos, manifesto, compatibilidade, referências progressivas, exemplos, limites, proveniência, checklist e avaliações determinísticas quando aplicável.

## Skills próprias

| Skill | Responsabilidade | Pacote |
|---|---|---|
| Kardec — Skill & Agent Installer | Detecção de IDE, auditoria estática, conversão de metadados nativos e planejamento de instalação | [Pacote](kardec-installer/) · [SKILL.md](kardec-installer/SKILL.md) |
| UI Motion Engine | Motion design e engenharia de animação: tweens, easing, spring, microinterações, sequências, cancelamento, acessibilidade e performance | [Pacote](ui-motion-engine/) · [SKILL.md](ui-motion-engine/SKILL.md) |
| Responsive UI Engineer | Layout adaptativo, StyleQuery, breakpoints, safe areas, inputs, texto e validação multiplataforma | [Pacote](responsive-ui-engineer/) · [SKILL.md](responsive-ui-engineer/SKILL.md) |
| Game Inventory Architect | Domínio de inventário, ownership, itens, coleções, criaturas, ovos, equipamentos, persistência, transações e segurança | [Pacote](game-inventory-architect/) · [SKILL.md](game-inventory-architect/SKILL.md) |
| 3D Item & Creature Viewer | ViewportFrame, WorldModel, câmera orbital, inspeção de itens/criaturas, rigs, animações, materiais e performance | [Pacote](3d-item-creature-viewer/) · [SKILL.md](3d-item-creature-viewer/SKILL.md) |
| UI Reverse Engineering | Reconstrução baseada em evidências a partir de screenshots/vídeos: medições, hierarquia, mapeamento de propriedades e QA visual | [Pacote](ui-reverse-engineering/) · [SKILL.md](ui-reverse-engineering/SKILL.md) |
| Roblox UI Architecture | Arquitetura modular, camadas, navegação, componentes, estado, lifecycle, bootstrap e fronteira cliente-servidor | [Pacote](roblox-ui-architecture/) · [SKILL.md](roblox-ui-architecture/SKILL.md) |
| Interactive UI Behavior | Comportamento de controles, ativação multiplataforma, estados, foco, gestos, feedback assíncrono e ciclo de vida | [Pacote](interactive-ui-behavior/) · [SKILL.md](interactive-ui-behavior/SKILL.md) |
| Game Shop & Economy UI | Loja, catálogo de ofertas, moedas, Developer Products, Game Passes, assinaturas, recibos e transações | [Pacote](game-shop-economy-ui/) · [SKILL.md](game-shop-economy-ui/SKILL.md) |
| Anime UI Systems | Sistema visual e funcional de múltiplas telas anime, tokens, componentes, navegação e responsividade | [Pacote](anime-ui-systems/) · [SKILL.md](anime-ui-systems/SKILL.md) |
| Anime Panels | Construção detalhada de painéis com banners inclinados, silhuetas geométricas e conteúdo editável | [Pacote](anime-panels/) · [SKILL.md](anime-panels/SKILL.md) |
| 3D Interactive UI | Interfaces espaciais/diegéticas, SurfaceGui, BillboardGui, terminais físicos, câmera e interação no mundo | [Pacote](3d-interactive-ui/) · [SKILL.md](3d-interactive-ui/SKILL.md) |

## Fronteiras de especialização

As Skills especializadas são especialidades independentes. Não devem ser fundidas em uma skill genérica:
1. UI Motion Engine — movimento e transições.
2. Responsive UI Engineer — adaptação de layout e interação por viewport/dispositivo.
3. Game Inventory Architect — domínio e fluxos de inventário/coleção/equipamento.
4. 3D Item & Creature Viewer — visualização e inspeção de modelos 3D.
5. UI Reverse Engineering — reconstrução técnica a partir de referências.
6. [Roblox UI Architecture](roblox-ui-architecture/SKILL.md) — arquitetura estrutural e modular de sistemas de UI.
7. [Interactive UI Behavior](interactive-ui-behavior/SKILL.md) — lógica de interação, input, estados, foco, gestos e feedback dos controles.
8. [Game Shop & Economy UI](game-shop-economy-ui/SKILL.md) — apresentação de ofertas, monetização, checkout, recibos e feedback transacional.

As Skills existentes Anime UI Systems, Anime Panels e 3D Interactive UI permanecem adicionais e não substituem as especialidades numeradas. Skills podem colaborar em tarefa multidisciplinar, mas cada uma mantém gatilhos, não-objetivos e critérios próprios.

## Skills externas catalogadas

| Skill / conjunto | Autor | Finalidade | Origem |
|---|---|---|---|
| RbxUiStudio | MarkRuiz00 | Skill geral de design Roblox UI e editor Figma-like com MCP/plugin | [Entrada catalogada](external/rbxui-studio/) · [Repositório original](https://github.com/MarkRuiz00/RbxUiStudio) |
| LihFolk Vault V2 | LihFolk | Quatro Skills diretamente relacionadas a UI/UX, uma adjacente e três agentes gerais; somente referências, sem cópia upstream | [Entrada catalogada](external/lihfolk-v2/) · [Repositório original](https://github.com/lihfolk-cy/v2-vault) |

As entradas externas registram origem, autoria, proveniência, licença declarada ou status de permissão e links diretos. A política de cópia depende dos termos aplicáveis a cada autor; conteúdo não é redistribuído sem licença compatível ou autorização registrada.

### Luks — coleção de Skills externas

[Catálogo completo por categoria](external/luks/README.md) · [Manifesto](external/luks/manifest.json). São **54 Skills originais** e **2 Skills convertidas de TXT para Markdown**, distribuídas em oito categorias.

Crédito: **Luks (@lksaura)** — [perfil no Discord](https://discord.com/users/1554985376731500676). A permissão de inclusão e redistribuição foi confirmada pelo usuário; nenhuma licença independente foi fornecida, portanto nenhuma licença SPDX é presumida.

## Estrutura recomendada

- SKILL.md
- manifest.json
- references/
- examples/
- evals/README.md e cases.json
- scripts/validate.mjs e evaluate.mjs
- checklist.md
- SOURCES.md
- CHANGELOG.md

Evals automatizadas verificam apenas regras determinísticas e não substituem avaliação humana nem testes no Roblox Studio.

## Kardec — instalador e conversor

Kardec é a Skill oficial do projeto para localizar, auditar, converter e instalar capacidades de IA. A API oferece adaptadores verificados para Skills em Codex, Claude Code, VS Code/GitHub Copilot, Gemini CLI e OpenCode; agentes em Claude Code e VS Code. Plugins e MCPs permanecem sem instalação automática genérica nesta versão. Consulte [o pacote Kardec](kardec-installer/) e [a documentação da API](../docs/capability-installer.md).

## Curadoria visual aprovada

Os pacotes próprios incluem referências visuais documentais (`references/curated-references.md` e `.json`) com links, autores, aplicações e restrições. A galeria **Resultados** permanece vazia e separada das instruções das Skills. Consulte [política de curadoria](../docs/skill-reference-curation.md) e [Engine references](../docs/engine-reference-collection.md).
