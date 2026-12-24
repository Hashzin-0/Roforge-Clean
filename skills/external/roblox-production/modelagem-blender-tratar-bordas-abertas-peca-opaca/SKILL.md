---
name: modelagem-blender-tratar-bordas-abertas-peca-opaca
description: "Diferencia malha sólida de abertura intencional; isola loops suspeitos e confirma um reparo local sem mudar a silhueta."
---

# Reparar bordas abertas em um adereço opaco para o Roblox

## Escopo e controle

Use em módulo opaco que deveria ser fechado, como caixa, apoio ou moldura maciça. Não preencha à força a boca de um recipiente aberto ou as bordas de uma peça que foi deliberadamente feita com lâminas.

1. Duplique a malha. Em Edit Mode, modo de arestas ou vértices, isole Non-Manifold na peça problemática. Para um sólido simples, uma aresta da superfície deve ser usada por dois polígonos. Separe contorno aberto, aresta com mais de duas faces, geometria solta e faces internas antes de agir.
2. Se houver duas bordas coincidentes mas desconectadas, confirme a tolerância em uma pequena seleção antes de soldar. Comece menor que o menor detalhe intencional e compare a quantidade de vértices. Não use uma solda global para ocultar todas as falhas.
3. Se faltarem faces, reconstrua somente o loop local mantendo UV e vizinhos. A abertura maior que o detalhe da lembrança deve ser validada com uma vista ortogonal e uma oblíqua, para conferir se a silhueta esperada estava realmente ali.
4. Em uma malha fechada, verifique a orientação externa das faces e selecione de novo os problemas. Um reparo precisa continuar fechado após exportar; arquive a contagem de arestas problemáticas antes e depois.
5. Faça uma importação de trabalho separada para conferir ângulos, escala e colisão. Uma malha fechada não prova que a colisão gerada serve para o gameplay; teste separadamente os volumes de contato do projeto.

## Saída

Lista de loops tratados, variação de contagem, influência sobre UV e silhueta, versão exportada e checagens ainda pendentes.
