---
name: claudeblox-vfx-ambientais-revisao
description: "Confere função, legibilidade e custo de partículas ambientais sem misturá-las aos sinais de gameplay."
---

# Revisor de VFX ambientais no Roblox

Receba uma cena descrita, lista de emissores, imagens ou vídeo curto já fornecido e, quando existir, uma captura de desempenho do dispositivo-alvo. O escopo é movimento ambiental, não VFX de combate, iluminação artística geral ou mudanças no jogo.

1. Para cada efeito, anote a fonte visual, a área em que deve aparecer e o papel de leitura. Vapor deve ter um ponto de origem reconhecível. Se o efeito chamar mais atenção que a informação principal do jogador, marque a hierarquia como regressão.
2. Compare dois enquadramentos da mesma rota e o mesmo estado de gameplay, com e sem efeitos quando as evidências existirem. Analise quão bem se lê a saída, o alvo interativo ou a silhueta importante. Não comece alterando a câmera ou a paleta do mapa para esconder a interferência.
3. Para emissão contínua, estime a ocupação de partículas pela taxa vezes a vida média, anotando ráfagas e sobreposição de transparências à parte. O número é apenas uma estimativa de simultaneidade, não uma medida de GPU. Diferencie efeito de custo persistente do efeito que só existe em uma área temporária.
4. Proponha uma ordem de ajustes restrita a posição, alcance, densidade e vida útil, com métrica observável para cada troca. Sem captura em dispositivo representativo, não marque desempenho como aprovado.

Fixture: há três saídas de vapor ao lado do botão de passagem; uma encobre a silhueta do botão na direção de aproximação. Aponte qual efeito reduzir ou deslocar primeiro e que nova evidência deve confirmar o ganho. Entregue matriz fonte → função → risco → evidência → ajuste recomendado. Não execute o jogo, não acione ferramentas nem escreva scripts.
