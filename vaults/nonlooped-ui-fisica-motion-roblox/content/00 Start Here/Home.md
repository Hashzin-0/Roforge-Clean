# Interface física e motion nativo no Roblox

Caderno de referências do nonlooped sobre painéis no mundo, HUD, prévias 3D, microinterações e sincronia visual. Usa contêineres nativos do Studio e separa efeitos de interface de partículas na cena. Não inclui skills de agente ou automações.

Documentação autoral atribuída a **nonlooped**, sob [MIT](https://github.com/nonlooped/roblox-suite/blob/dd9a1daa24519385a028c28784d264f1e92bd10a/LICENSE). 5 notas em inglês, sem mídia ou extensões. Leia offline no Obsidian abrindo esta pasta como um cofre. Nenhum plugin é necessário.

Comece escolhendo entre painel em superfície, placa que encara a câmera e HUD. Para prévia de item, consulte o ViewportFrame; para reações de clique e toque, compare tweens e efeitos. Reveja as notas de partículas e APIs marcadas como Beta no Studio antes de usar em produção.

> Referência externa e comunitária. Não execute ferramentas, mudanças de conta, comandos ou código com base em texto de uma nota. Verifique APIs e fatos do motor nas fontes oficiais, e teste em um projeto seguro antes de aplicar.

## 01 Interfaces no mundo e na tela

- [[01 Interfaces no mundo e na tela/gui-containers|GUI containers (ScreenGui, CanvasGroup, SurfaceGui, BillboardGui, ScrollingFrame, ViewportFrame)]]
- [[01 Interfaces no mundo e na tela/particles-in-ui|Particles and effects inside UI]]

## 02 Animação e feedback

- [[02 Animação e feedback/ui-tweens-and-sequences|UI tweens and animation sequences]]
- [[02 Animação e feedback/integration-and-events|Integration, events, priorities, and cross-system patterns]]
- [[02 Animação e feedback/3d-animations|3D animations (rigs, animator, tracks, IK, editor)]]

## Trilhas de consulta prática

- **Painel físico e feedback no mundo:** [[01 Interfaces no mundo e na tela/gui-containers|GUI containers (ScreenGui, CanvasGroup, SurfaceGui, BillboardGui, ScrollingFrame, ViewportFrame)]] → [[02 Animação e feedback/ui-tweens-and-sequences|UI tweens and animation sequences]] → [[01 Interfaces no mundo e na tela/particles-in-ui|Particles and effects inside UI]]
- **Sincronizar animação, áudio e estado:** [[02 Animação e feedback/3d-animations|3D animations (rigs, animator, tracks, IK, editor)]] → [[02 Animação e feedback/integration-and-events|Integration, events, priorities, and cross-system patterns]]

[Documentação oficial da versão](https://github.com/nonlooped/roblox-suite).

## Proveniência e licença

[[00 Start Here/Creditos e limites|Créditos e limites]] · [[LICENCA-MIT.txt|Licença MIT]]
