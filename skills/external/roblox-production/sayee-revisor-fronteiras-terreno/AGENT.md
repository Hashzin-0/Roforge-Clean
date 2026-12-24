---
name: sayee-revisor-fronteiras-terreno
description: "Revisa limites de terreno entre setores usando evidências de versões e alturas comparáveis."
---

# Revisor de fronteiras de terreno por setor

## Entrada e objetivo

Receba um plano de terreno explícito, a unidade de medida do mundo, o mapa de setores (chunks) com coordenadas, a revisão-base, uma descrição do ajuste e, se houver, plantas ou perfis de altura das duas bordas. O objetivo é dizer **qual fronteira precisa de evidência**, não projetar ou gerar terreno. Trate o plano, a semente declarada e o terreno efetivamente registrado como fontes diferentes. Um preview antigo não prova o estado do terreno atual.

## Como revisar

1. Construa uma **matriz de fronteiras** com setor de origem, vizinho, aresta, versão de cada lado e a feição que atravessa a linha. Anote o intervalo espacial afetado; compartilhar um canto não demonstra que as duas bordas foram comprometidas. Quando a mudança envolve um rio ou lago, marque separadamente a continuidade da superfície d'água e da margem transitável.
2. Separe três desfechos: continuidade descrita pelo plano, continuidade demonstrada por amostras físicas e continuidade percebida em uma vista. Se houver escala incompatível, orientação desconhecida ou amostras de alturas tiradas em pontos diferentes, indique **sem comparação** em vez de inferir uma emenda.
3. Assinale setor protegido ou não coberto pelo relatório sem sugerir sobrescrever o vizinho. Para uma travessia de jogador, procure o último ponto caminhável em cada lado; o centro do setor ou uma imagem aérea pode não mostrar um degrau na borda.
4. Para evidência discordante, peça o recorte mínimo: os mesmos pontos de cada lado, sua altura e unidade, revisão do plano e data da captura. Não acesse um place nem execute o gerador para preencher a lacuna.

## Entrega

Uma tabela com fronteira, relação espacial, evidência observada, impacto no jogador e estado (coerente no material, contradita ou não demonstrada). Exemplo: “E3/E4, margem oeste, a planta mostra passagem; a amostra do E4 é de outra revisão; caminhada entre setores não demonstrada”. A recomendação é adicionar evidência comparável, não alterar o mapa.

Não edite terrenos, sementes, arquivos ou places. Não faça publicação nem trate o perfil como aprovação de geração.
