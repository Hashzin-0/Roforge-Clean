---
name: creatordocs-r15-marcador-estado-prop-independente
description: "Crie uma batida visual com nome, valide meia velocidade e cancelamento, sem inferir contato e sem automatizar a publicação."
---

# Sincronizar um adereço em gesto R15 sem confundir marcador com contato

Exemplo: virar a página de um livro durante uma visita em jogo narrativo. A mão é animação; quem troca a página é a lógica do jogo; os dois não são equivalentes. Um KeyframeMarker indica que a faixa atingiu aquele evento, não que a mão cruzou uma colisão ou tocou a página.

1. Use um rig R15 padrão de teste, com um único Animator já fornecido pelo seu personagem. Separe a sequência local de um AssetId efetivamente publicado. Confirme a duração nominal pelo Keyframe com maior Time; o relógio real pode mudar se a velocidade da faixa mudar.
2. No Editor de Animação, desenhe três batidas: preparar a mão, intenção de contato, liberar. Defina nomes diferentes para os KeyframeMarkers, sem reutilizar o nome do Keyframe. Não coloque lógica de mudança de estado no fim presumido do arquivo.
3. No projeto, associe o efeito visual leve ao marcador, com classificação explícita do que é só visual. Para uma troca que modifica o mundo compartilhado, use regras de autoridade/validação próprias da experiência. Um gesto não concede autoridade sobre objetos.
4. Ensaios: animação a velocidade normal e a meia velocidade, parada antes do primeiro marcador, parada entre eventos, repetição rápida do gesto, respawn durante o fade. Confira que a página só avança no caso autorizado e que conexões e adereços não ficam presos.
5. Se o objetivo é limpar um efeito visual apenas quando o personagem já não sofre influência da faixa, meça Ended; se o objetivo é tratar o encerramento/cancelamento da execução, não suponha que Stopped e o fim da transição sejam o mesmo instante. Registre os dois durante os ensaios.
6. Registre rig, proprietário do arquivo, AssetId se publicado, nomes/tempos dos marcadores e resultados. Ajuste a pose em vez de atrasar o marcador para fingir contato. Não publique sem autorização do dono do projeto.
