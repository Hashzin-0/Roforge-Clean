---
name: rodesigner-roblox-sci-fi-hud-primitives
description: Compõe contornos chanfrados, vidro sem emendas e indicadores segmentados sem depender de imagens enviadas. Não substitui arquitetura geral de UI.
---

# HUD sci-fi Roblox com primitivas

Use antes de criar um HUD técnico ou espacial que precise acompanhar a escala do projeto sem depender de molduras de imagem. Para um menu estilo stud, use outra linguagem visual.

1. Defina três sinais: estado normal, seleção e aviso. Reserve listras e brilho extra para o aviso; preserve também rótulo textual ou forma própria para não transmitir estado só pela cor.
2. Componha um painel de ensaio de um jeito que preserve o recorte quando o conteúdo muda de largura. Para chanfros, avalie um contêiner externo sem rotação que recorta o preenchimento interno. Desenhe o contorno como uma camada independente ancorada aos cantos: o stroke do preenchimento rotacionado pode desaparecer no recorte.
3. Para evitar emendas escuras no vidro, primeiro teste o preenchimento único. Se precisar de peças sobrepostas, avalie compor opacas e aplicar a transparência ao grupo. Confirme no alvo que recorte, sobreposição e escala se mantêm; não aplique várias camadas de vidro a cada chip.
4. Dê significado a uma barra segmentada: p. ex. uma onda por segmento, com rótulo textual para a contagem. Teste vazio, quase vazio e cheio. Compare o tamanho visual dos intervalos sob escala em vez de apenas contar objetos.
5. Compare o resultado com o mock aprovado na mesma resolução. Faça tabela de forma de canto, contraste, cor, densidade e afastamento do conteúdo. Teste tanto com fundo escuro quanto com trecho iluminado de gameplay e com preferências de transparência. Valide aviso e foco sem depender de uma textura ou extensão.

A técnica é uma orientação; não distribui imagens, módulo Luau do upstream, dependências externas ou comandos de instalação.
