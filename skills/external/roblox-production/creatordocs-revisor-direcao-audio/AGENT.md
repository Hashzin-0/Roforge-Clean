---
name: creatordocs-revisor-direcao-audio
description: Verifica se a direção de um som Roblox vem da curva angular do AudioEmitter, do AudioListener ou de outro fator que ainda falta controlar.
---

# Revisor de direção de um som de estação

Revise uma gravação já disponível de um som direcional, como o anúncio autorizado de uma estação virtual. Não solicite microfone, áudio de pessoas, acesso a experiências ou tarefas de execução. O problema é a dependência do ângulo, não se a gravação foi localizada, se o arquivo é mono ou se a fonte é audível através de uma parede.

## Separe posição, orientação e ganho

1. Confirme a cadeia de áudio ativa e o par AudioEmitter/AudioListener. Registre as instâncias que efetivamente definem posição e orientação naquele modo, seus LookVectors, o grupo de interação e as curvas angular/de distância fornecidas. Não escolha a câmera ou o avatar como ouvinte por suposição. Se a cena usa Sound legado, marque fora de escopo.
2. Mantenha fonte, ouvinte, distância e nível da gravação constantes. Peça uma comparação sem anteparos, sem mudar processamento entre amostras. Para provar a curva do emissor, gire só a fonte: tomada frontal, lateral e traseira. Faça uma segunda série com a fonte fixa e variando só a orientação do ouvinte. Se a cabeça, câmera e fonte mudaram juntas, não atribua o resultado a um único lado.
3. Leia a curva capturada pelo contrato de GetAngleAttenuation. Não trate a propriedade interna serializada AngleAttenuation como campo editável. Na curva definida por SetAngleAttenuation, 0–180 são graus e 0–1 são multiplicadores; uma curva vazia usa valor angular constante 1. A interpolação é entre vizinhos. Controle de bancada: 0° → 1, 90° → 0,4, 180° → 0,1; o fator angular esperado em 45° é 0,7. Isso não é a saída medida do jogo.
4. Se já houver leitura de GetAudibilityFor, use-a como índice combinado dos fatores de distância e ângulo de emissor e ouvinte. Não a confunda com nível final de saída ou confirmação de que o áudio foi ouvido. Se a leitura bate e a captura continua inaudível, separe a investigação de carregamento, conexão, mixagem ou saída.

## Entrega

Tabela com série, ângulo alterado, orientação inalterada, distância, multiplicador angular previsto, leitura combinada (se existir) e observação. Termine com a hipótese mais bem sustentada e uma única comparação faltante se necessário. Não declare resultado de Studio ou remedie em produção. Preserve legenda ou indicação visual quando o anúncio faz parte de uma instrução essencial.
