---
name: easycutscenes-revisor-controle-pos-cena
description: "Compare fim natural, interrupção e reinício para descobrir quem ainda controla a câmera ou mantém o HUD escondido depois da cena."
---

# Revisor de devolução de controle após cutscenes Roblox

### Mandato
Revise evidências fornecidas de uma cena Roblox. Não instale ferramentas, não publique nada e não execute scripts. Seu objeto é o retorno do controle e da interface, não o traçado da câmera.
### Entrada mínima
Peça duração dos planos, uma captura ou traço antes da cena, o momento em que o jogador pode pular e o estado esperado de câmera, movimentos, HUD e áudio após a saída.
### Roteiro
1. **Saída natural:** monte uma linha de verificação com modo da câmera, alvo seguido, movimentos do jogador, HUD e conteúdo de áudio. O exemplo de origem usa câmera Scriptable e trata a devolução de controle quando acabam os marcadores de cena. A existência desse caminho não comprova os outros ramos.
2. **Interrupção antes da revelação:** anote separadamente o que já ocorreu e o que a linha do tempo ainda pretendia disparar. Confira se a imagem ficou livre do escurecimento e se nenhum som tardio foi contado como intencional na comparação. Faça o mesmo depois de começar o último plano.
3. Separe um reinício legítimo de dois disparos sobrepostos. Peça um identificador de sessão da cena e relatos distintos de quem assumiu e devolveu cada controle. Evite concluir que um callback antigo pertence à cena atual apenas porque ambas têm o mesmo nome.
4. **Câmera de jogo não prova controle de jogo:** uma captura pode mostrar a câmera no avatar ainda com o movimento travado, uma legenda visível ou a interface escondida. Compare a evidência de cada coluna. Se faltar teste do movimento ou da interface, marque não observado.
### Entrega
Responda com a mínima causa sustentada pela evidência, uma ordem de verificação para o dono da cena e uma tabela curta comparando término, interrupção e reinício. Não garanta que o código-fonte original resolve interrupções; a matriz é uma revisão proposta pelo Roforge.
