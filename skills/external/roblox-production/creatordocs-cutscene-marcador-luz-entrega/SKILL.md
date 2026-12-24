---
name: creatordocs-cutscene-marcador-luz-entrega
description: "Use marcadores de animação para alinhar luz e som à abertura da vitrine, sem prendê-los ao horário inicial da cutscene."
---

# Sincronizar a revelação de uma vitrine com o gesto do personagem

### Bancada
Uma cena inaugura uma loja no Roblox: a avatar abre a vitrine e só então a luz muda e um som curto revela o prêmio. A câmera tem ritmo próprio; a revelação depende do gesto e deve continuar alinhada se a animação for acelerada.
1. Faça uma animação local de teste com um trecho claramente reconhecível de abertura. Coloque um marcador denominado RevelarVitrine no primeiro quadro em que o interior passa a estar visível. Ligue o efeito ao marcador nomeado da AnimationTrack correta; não confunda o evento com o nome que o editor mostra para um quadro-chave.
2. **Quadro 18:** se a referência do projeto for 30 quadros/s, esse quadro corresponde a 0,6 s em velocidade normal. A 2/3 da velocidade, chega nominalmente em **0,9 s**, se a faixa começa em zero e não muda de velocidade durante a reprodução. Use esse cálculo só para conferir a captura. Não substitua o marcador por um atraso fixo.
3. Se uma segunda vitrine repetir a revelação, use um parâmetro de texto distinto e confira o log das duas ocorrências. O mesmo evento pode aparecer mais de uma vez na faixa; não trate a primeira ocorrência como prova de que a segunda ficou configurada.
4. **Marcador não é estado:** a mudança visual transitória não pode ficar pendurada se a pessoa pular antes da revelação. Na sua cena, defina a aparência final tanto para concluir normalmente quanto para pular. Em uma cópia de teste, repita em velocidade normal, mais lenta e com saída antes do marcador. A câmera pode iniciar outra tomada sem inventar uma ocorrência do gesto.
5. Registre quadro do gesto, instante do marcador, instante de luz/som e resultado final da interface nos três casos. Esta bancada usa marcações documentadas; seus tempos são exemplo, não medição de uma build da Roblox.
