# Matriz fatorial de benchmark

- **A**: controles nativos, sem intervenção extra.
- **B**: apenas a mudança de visibilidade.
- **C**: apenas a mudança de LOD.
- **D**: ambas, sob a mesma câmera.

Por aparelho e rota, alterne a ordem e faça pelo menos três blocos. Trave revisão, resolução, temperatura, qualidade, trajeto, FOV e limites de FPS. Execute cena externa aberta, cena compartimentada, retorno rápido a uma peça, borda e vidro. Anote p50/p95/p99 de quadro, frames acima do orçamento, draws e tempo de CPU/GPU quando expostos. Registre carregamento e memória de variantes separadamente.

Não some ganhos de B e C. Se B já deixou de submeter um conjunto, C não reduz os triângulos daquele mesmo conjunto no passe visual. Compare D contra A e contra o melhor B/C. Só aceite D se houver ganho estável sobre o melhor controle e nenhuma regressão. Rode também a mesma trajetória nativa em aparelho físico; emulação não mede a fluidez do aparelho.

Portões funcionais: sombras externas, vidro, peça cortada pelo enquadramento, animação, colisão, seleção, raycast, estado e divergência de duas câmeras. Portões visuais: não piscar na borda nem no limiar, sem troca atrasada de qualidade, mesmos encaixes e silhueta aceitável. Se alguma métrica não estiver exposta, registre limitação.
