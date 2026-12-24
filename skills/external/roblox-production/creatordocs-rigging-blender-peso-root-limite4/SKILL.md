---
name: creatordocs-rigging-blender-peso-root-limite4
description: "Diferencie soma normalizada, até quatro influências por vértice e ausência de peso no Root num exercício genérico Blender → Roblox Studio."
---

# Limpar pesos de uma dobradiça de malha antes de importar o rig

Uma placa de tecido cenográfica está presa a uma dobradiça mole: o miolo deve dobrar e as extremidades conservar forma. No Blender tudo parece mover, mas os vértices do miolo carregam um peso pequeno no Root. Uma soma igual a 1 não prova que os grupos e a contagem estão certos.

1. Trabalhe numa cópia de um rig próprio, em pose de repouso, com um Root de hierarquia sem influência direta e dois ossos que deformam o tecido. Guarde três grupos de vértices de diagnóstico: base fixa, coluna da dobra e ponta. Registre nome dos ossos reais e se a malha está ligada ao armature certo. Não confunda posição da cabeça do osso em Edit Mode com transformação de Pose Mode.
2. Faça a primeira inspeção com a tabela de pesos por vértice, não só pela cor no Weight Paint. Auto Normalize controla a soma: não demonstra o limite de **quatro influências** positivas nem que **Root sem peso** foi respeitado. Em um exemplo de diagnóstico com quatro deformadores válidos 0,42 + 0,28 + 0,18 + 0,08 e Root 0,04, o total original é 1 mas o caso é inválido. No piloto de dois deformadores a contagem esperada é ainda menor; quatro é teto, não meta.
3. Remova a atribuição indevida do Root, revise qual influência é realmente útil para a dobra e normalize os pesos restantes. No exemplo, a soma restante é **0,96**; se todos os quatro forem deliberados, divida cada peso por 0,96. Se alguma influência for lixo de pintura, elimine-a antes e recalcule. Verifique soma, quantidade e nomes novamente; não jogue o peso residual para o Root para fechar a conta.
4. Faça poses temporárias sem criar clipe: repouso, giro moderado isolado e volta ao repouso. Pinte com visualização do osso ativo e compare a base que deve ficar rígida com o miolo que deve ceder. Use duas vistas para não aceitar torção escondida. Guarde o resultado sem keyframes.
5. Importe só o rig piloto e compare nomes, árvore e forma em repouso. Se houver evidência de uma pose de teste nova no Studio, compare a mesma dobra; se não houver, registre que só o arquivo e a hierarquia foram checados. O visual da malha posicionada por Bone não prova colisão ou física. Entregue pesos dos três grupos, contagem máxima observada e pendências sem confundir cada osso com um ativo.
