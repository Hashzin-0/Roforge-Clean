# Cor atual ou memória do percurso

Uma prova de ciclismo pode pedir que toda a faixa atrás do carrinho mude de amarelo para azul ao cruzar a linha. Outro evento pode pedir o contrário: conservar a cor da faixa produzida durante a volta anterior enquanto a próxima já tem cor própria. Esses dois comportamentos não se resolvem trocando o mesmo ColorSequence.

O motor aplica a mudança de Color também aos segmentos já existentes. Para um indicador de estado **atual**, isso é uma vantagem. Para memória histórica, a mesma troca apaga o código anterior. Registre primeiro qual desses contratos foi solicitado. A escala de idade do gráfico não guarda, por si, a cor que a faixa tinha quando nasceu.

**Bancada original:** faça uma passagem lenta por dois marcos e compare os pixels atrás e depois da troca de cor. Se a referência exige histórico, planeje lotes de segmentos de instâncias separadas, encerrando novos segmentos no estado antigo e deixando sua cauda vencer. Não mude as cores da instância antiga esperando preservar suas próprias marcas. Quando há várias dicas na cena, compare também forma/posição ou rótulo; cor não é o único canal.

Veja [[03 Montagem/Conservar ou descartar ao trocar pontos|Conservar ou descartar ao trocar pontos]] antes de mover conexões entre suportes.

[Prosa Roblox Creator Documentation fixada](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/Trail.yaml#L108-L118). Caso e teste editorial do Roforge, CC BY 4.0.

[[00 Start Here/Home|Voltar ao índice]]
