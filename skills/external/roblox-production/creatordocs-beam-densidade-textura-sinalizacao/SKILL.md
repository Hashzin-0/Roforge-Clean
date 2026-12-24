---
name: creatordocs-beam-densidade-textura-sinalizacao
description: "Escolha passo constante ou quantidade constante de marcas em um Beam; calibre com duas distâncias e uma textura própria."
---

# Ajustar o padrão de uma faixa ao mudar a distância entre postes

Uma faixa guia os visitantes entre postes móveis de uma feira. Às vezes a arte exige marcas de largura constante, às vezes um número fixo de marcas ocupando a distância inteira. Verifique qual comportamento foi pedido antes de mexer nos pixels da imagem.

1. Crie seu controle em Workspace com duas peças ancoradas e um Attachment em cada. Conecte-os com um Beam também no Workspace. Deixe CurveSize0 e CurveSize1 em zero. Faça uma célula quadrada própria e repetível, com uma marca assimétrica visível uma vez por ciclo. Use TextureSpeed zero para que a posição não varie entre capturas.
2. Comece com distâncias de **8 e 12 studs** medidas entre os Attachments. Para um passo fixo de dois studs por marca no eixo do Beam, escolha Wrap com **TextureLength = 2**. Espere nominalmente 4 e 6 ciclos completos, respectivamente, a partir das distâncias medidas no mundo. Não conte uma borda encostando no recorte da textura como uma marca extra.
3. Para duas marcas quaisquer que sejam as distâncias, mude *somente* para Stretch e conserve TextureLength = 2. Agora são dois ciclos em cada cena e seus passos nominais são 4 e 6 studs. Se a marca alarga e a quantidade não muda, essa foi a escolha correta para a variante de contagem fixa. **Static não cria estampa** persistente em Beam: seu efeito aqui equivale a Wrap, não ao de um Trail.
4. Se a faixa some quando a câmera muda de ângulo, guarde a medição frontal e repita com FaceCamera habilitado para distinguir projeção de densidade. Só depois reintroduza curvatura ou animação. Para uma textura em movimento, a velocidade é dada em ciclos por segundo: compare direções positiva e negativa sem confundi-las com a largura da faixa.
5. Entregue o requisito (passo ou contagem), distância real entre os Attachments, modo, valor numérico e captura. Se a peça final for curva, não reutilize a distância reta como se fosse o comprimento total do Beam.
