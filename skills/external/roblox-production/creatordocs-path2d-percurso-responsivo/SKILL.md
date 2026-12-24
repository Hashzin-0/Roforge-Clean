---
name: creatordocs-path2d-percurso-responsivo
description: "Alinha marcador e curva e separa o avanço pelo arco do easing."
---

# Percursos responsivos com Path2D no Roblox

Use para uma trilha de progresso ou marcador que segue uma curva na interface, não para desenhar caminhos do personagem.

1. Identifique o contêiner comum do Path2D e do marcador. Se estiverem sob pais diferentes, converta os espaços considerando origem, tamanho, inset e âncora. Não trate uma UDim2 local como coordenada absoluta.
2. Registre pontos e tangentes no espaço do pai, distinguindo porcentagem de deslocamento em pixels. Nomeie início e fim para que o progresso não dependa de como a curva foi desenhada.
3. Use GetPositionOnCurveArcLength() para obter uma posição com base na fração de comprimento. A função temporal escolhe a fração, e uma curva de easing não linear altera a velocidade visual mesmo quando o parâmetro de arco é usado.
4. Reavalie o resultado após mudança do layout. Para uma preferência de movimento reduzido ou curva ausente, preserve o valor e o destino em uma apresentação estática.

Fixture proposta: curva com trechos desiguais em dois tamanhos do mesmo frame. Confira marcador centralizado nos extremos e posições em 25%, 50% e 75% de arco em cada layout. Mova só o pai do marcador; exija conversão explícita antes de aprovar o caso.

Entregue hipóteses, evidência necessária e limites do teste. O cenário é proposto; esta skill não instala ferramentas nem concede permissões.
