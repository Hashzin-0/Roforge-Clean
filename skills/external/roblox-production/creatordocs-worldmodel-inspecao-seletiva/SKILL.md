---
name: creatordocs-worldmodel-inspecao-seletiva
description: "Confere câmera, filtros de consulta e descarte de interações numa prévia 3D."
---

# Seleção isolada em prévias WorldModel no Roblox

Use para selecionar uma peça em uma prévia 3D de inventário, sem interferir na cena principal.

1. Monte ViewportFrame e câmera da prévia como um conjunto. Coloque cópias locais consultáveis no WorldModel e relacione cada cópia ao ID do item; a instância autoritativa continua no mapa.
2. Converta o ponto recebido para a área útil da prévia, com origem, tamanho e inset. Construa e valide o raio no espaço da câmera da prévia, não no da câmera principal. Compare alvos centrais e nas bordas para revelar projeção errada.
3. Consulte o próprio WorldModel com filtro das peças selecionáveis. Se a base decorativa não deve responder, teste sua exclusão. Posicione peças explicitamente: ficam disponíveis para consulta e animação, não para simulação física comum do Workspace.
4. Ao fechar ou trocar o item, invalide a seleção anterior e descarte os recursos da prévia. Se não houver colisão válida, não consulte o mapa como fallback.

Fixture proposta: dois alvos com aparência igual e posições opostas em um frame parcial. Compare cliques dos dois lados, fora do frame e após redimensionar. Depois troque o item: apenas um ID da cópia nova pode ser apresentado.

Entregue hipóteses, evidência necessária e limites do teste. O cenário é proposto; esta skill não instala ferramentas nem concede permissões.
