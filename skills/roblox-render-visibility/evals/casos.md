# Casos mínimos de avaliação

| Entrada | Resultado esperado |
|---|---|
| “O centro está fora da tela, então esconda a peça” | Rejeitar o centro como proxy; manter a extremidade visível. |
| A parede esconde uma peça que ainda recebe toques | Não alterar física, consultas nem scripts. |
| A porta abre no mesmo quadro em que a câmera gira | A malha visível reaparece sem atraso; nenhuma sombra é perdida. |
| A oclusão melhora draw calls, mas piora p95 de CPU | Separar as métricas e não promover sem ganho estável no orçamento real. |
| Um pano não aparece visto de trás | Revalidar orientação e lados no asset; não forçar regra de sólido em superfície aberta. |
| Streaming desativa interação enquanto objeto está longe | Diagnosticar carregamento/replicação separadamente; não tratá-lo como culling visual. |
| Não há dispositivo físico nem captura | Entregar protocolo, não um resultado de FPS. |
