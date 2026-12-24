---
name: creatordocs-ux-foco-direcional-reflow-grade-coluna
description: "Planeje e teste a malha de seleção por direção, conferindo destinos válidos e a saída da UI nos dois formatos."
---

# Remapear teclado e controle quando um painel muda de 2×2 para 1×4

O painel de uma estação de exploração tem Mapa, Itens, Ajuda e Fechar. No formato largo eles formam uma grade **2×2** com duas linhas. No estreito viram uma lista **1×4**. Se a seleção mantém as rotas horizontais antigas, o jogador que usa controle vê a coluna mas não navega nela com previsibilidade.

1. Identifique cada controle pelo ID semântico, não pelo texto traduzido. Na grade, proponha Mapa→direita→Itens e Mapa→baixo→Ajuda; na coluna, proponha Mapa→baixo→Itens→baixo→Ajuda→baixo→Fechar, com retornos verticais correspondentes. Uma direção sem vizinho fica marcada como “sem destino explícito” na tabela. Decida quando a borda deve parar, sem depender de um salto implícito para sair.
2. Na bancada de Roblox, compare as referências NextSelectionUp/Down/Left/Right com a disposição real. Verifique se o destino é visível e permite seleção; uma referência a objeto não selecionável pode existir sem funcionar. O fallback em uma aresta sem referência precisa ser observado no seu arranjo, não presumido.
3. Configure os limites do grupo conforme o fluxo. SelectionGroup com comportamento Stop impede escapar por seleção direcional naquele grupo; não deve remover a saída do painel. Fechar precisa ser alcançável na própria grade e na coluna. Escape é uma política diferente: só permita saída direcional se fosse a intenção do layout. Não substitua controles reservados pela plataforma.
4. Redimensione mantendo Itens em foco. O controle deve permanecer quando continua válido; se deixar de ser selecionável ou desaparecer, não suponha que alterar Selectable limpe sozinho a seleção existente. Confira **SelectedObject** ou a prova de estado equivalentes, mostre o destino válido e repita a partir dele. Não confunda o desenho da borda com o objeto realmente selecionado.
5. Faça a mesma passada com entrada direcional disponível no gamepad e com o modo de navegação por teclado que o projeto suporta. Registre se esse modo estava ativo e teste “Fechar” com o método efetivo; não prescreva um atalho global. Entregue mapa esperado/observado por formato, sentido e dispositivo, mais dois casos de troca de tamanho com foco visível.
