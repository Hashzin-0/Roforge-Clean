# Decisões técnicas para visibilidade

| Técnica | O que resolve | O que não resolve |
|---|---|---|
| Frustum | Descarta no render o que está inteiramente fora do volume da câmera. | Oclusão por uma parede ou situação em que só o centro saiu da tela. |
| Oclusão | Pode poupar desenho de objetos cobertos por elementos opacos. | Não garante que todos os oclusores ou triângulos escondidos serão descartados. Vãos, transparência e bordas exigem atenção. |
| Backface | Uma face orientada para longe pode ser descartada. Ao orbitar a parede, o outro lado deve poder aparecer. | Não apaga geometria nem reduz colisão. Malha aberta pode precisar dos dois lados. |
| LOD e fidelidade | Reduz quantidade de detalhes visuais a distância quando necessário. | Não é um teste de visibilidade nem uma autorização para mudar CollisionFidelity. |
| Streaming | Gerencia carregamento e replicação no cliente. | Não equivale a ocultação visual: muda o que existe no cliente. Nem Persistent garante simulação local fora da área transmitida. |

## Fluxo de triagem

- Peças são repetidas mas pesam na GPU? Investigue chamadas de desenho, instanciamento de malhas e variações de material antes de portar técnicas de outros motores.
- Interior com muitas peças atrás de paredes? Teste o descarte nativo com paredes opacas e vãos reais. Valide vista rasante, transparência e porta móvel. Não crie um volume invisível que faça as vezes de parede para fins de jogo.
- Visibilidade de traz e frente incoerente? Inspecione normais e orientação na ferramenta de autoria; preserve `DoubleSided` onde o material é uma superfície aberta. Exporte numa cópia e compare as duas câmeras.
- Considere lógica de visibilidade personalizada apenas para um subsistema visual comprovadamente caro. Faça o estado local por câmera, use limites conservadores, separe qualquer cálculo de jogo e meça o custo de classificar. Não prometa controle de triângulos do render nativo por Luau.
- No SDK Roblox, `WorldToViewportPoint` projeta uma posição; não prova oclusão nem a visibilidade de um volume inteiro.

## Fontes primárias

- [Melhorar performance: renderização](https://create.roblox.com/docs/performance-optimization/improve#rendering)
- [MicroProfiler: tabela de marcadores](https://create.roblox.com/docs/performance-optimization/microprofiler/tag-table)
- [Anúncio da equipe de renderização sobre oclusão](https://devforum.roblox.com/t/occlusion-culling-now-live-in-roblox-client/3300953)
- [MeshPart: DoubleSided](https://create.roblox.com/docs/reference/engine/classes/MeshPart#DoubleSided) · [RenderFidelity](https://create.roblox.com/docs/reference/engine/enums/RenderFidelity)
- [Camera: WorldToViewportPoint](https://create.roblox.com/docs/reference/engine/classes/Camera#WorldToViewportPoint)
- [Streaming de instâncias: comportamento técnico](https://create.roblox.com/docs/workspace/streaming#technical-behavior)
