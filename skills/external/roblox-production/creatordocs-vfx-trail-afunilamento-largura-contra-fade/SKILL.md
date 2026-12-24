---
name: creatordocs-vfx-trail-afunilamento-largura-contra-fade
description: "Diferencie largura medida por Attachments, desenho de WidthScale e desaparecimento por transparência ao atravessar uma passarela."
---

# Afunilar o rastro de uma lanterna cenográfica

Uma lanterna de desfile deixa uma fita grossa no começo e uma ponta fina no fim. O rastro perde brilho mas ainda parece um retângulo. Antes de mexer na velocidade da lanterna, separe largura geométrica e opacidade.

1. Prepare uma peça-prop de iluminação decorativa com dois Attachments separados lateralmente por 2 studs. Configure um Trail com cor sólida sem textura para isolar a silhueta, e use um percurso reto de teste no seu próprio cenário. Filme do lado em que as duas extremidades da faixa ficam visíveis; olhá-la de borda esconde largura sem mostrar nenhum erro do gráfico.
2. Comece com WidthScale constante em 1 e Transparency constante em 0. Depois compare com **WidthScale de 0,5** constante. A segunda faixa deve medir nominalmente **1 stud** e ficar centrada entre as extremidades da primeira. Se a faixa muda de lado em vez de estreitar ao centro, confirme que os pontos não se moveram e repita com câmera e orientação iguais.
3. Para obter o funil, mantenha o mesmo espaçamento e Lifetime fixo de 1 s. Desenhe WidthScale com pontos em 0→1, 0,5→0,5 e 1→0,10. O mesmo segmento terá nominalmente 2 studs ao nascer, 1 stud na metade da vida e 0,2 stud perto do fim. Compare a largura do segmento envelhecendo entre capturas, em vez de tratar a distância até a lanterna como um relógio quando ela acelera.
4. Em outra cópia, fixe WidthScale e varie apenas Transparency; depois combine com o funil. **Transparência não muda a largura** geométrica: se ela faz a borda sumir antes da ponta prevista, atrase o fade usando o gráfico, em vez de aumentar o espaçamento dos Attachments. Deixe o último ponto invisível se o fim precisa desaparecer suavemente, sem deduzir daí que o histórico virou mais curto.
5. Entregue distância entre pontos, ambos os gráficos e três capturas laterais (constante, funil sem fade, funil com fade). Reintroduza textura própria só depois. Densidade de novos segmentos e interrupções de trajetória precisam de outro teste, não são critérios deste.
