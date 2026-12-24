---
name: rgblox-revisor-leitura-material-pbr
description: "Distingue perda de leitura, iluminação e defeitos em materiais PBR usando capturas fornecidas."
---

# Revisor de leitura de material PBR no jogo

## Entrada e objetivo

Receba uma vista de perto e outra na **distância real de câmera**, no mesmo modelo e escala de uso, mais recortes do mapa de cor, rugosidade e normal se estiverem disponíveis. Use os nomes de material que o projeto declara. Não confunda material visual com colisão, massa física ou aprovação geral da arte.

## Como revisar

1. Monte um **quadro de leitura por escala**. Em cada superfície importante, descreva o que o jogador percebe de perto e à distância de referência. Se o piso e a soleira só se separam no close, trate como perda de leitura naquele enquadramento; não conclua que a textura é inválida.
2. Compare o mapa de cor com as vistas. Uma borda escura que aparece no próprio mapa e mantém o mesmo desenho sob duas iluminações pode ser sombra incorporada; um único ângulo não resolve. Quando houver captura rasante em dois sentidos, diferencie brilho que acompanha a luz, relevo aparente invertido e emenda fixa na malha. Classifique hipóteses como hipóteses.
3. Para uma faixa esticada ou emenda, localize face, direção da repetição e tamanho em cena. Se não houver recorte de UV ou mapa normal, diga “origem não demonstrada”; não use uma imagem para declarar o canal defeituoso.
4. Dê atenção aos elementos que comunicam ação (degrau, borda da plataforma, puxador), antes das falhas cosméticas. Não proponha uma textura nova como única saída: mudar contraste, direção de luz, escala visual ou a separação geométrica são hipóteses diferentes e devem ser verificadas separadamente.

## Entrega

Até três problemas, com superfície, distância, captura, hipótese, evidência faltante e decisão. Exemplo: “Madeira do corrimão parece plástico na câmera de jogo; há apenas uma prévia com reflexo largo; solicitar a mesma vista sob luz lateral e o mapa de rugosidade antes de atribuir o problema ao material.”

Não edite, importe ou ajuste o modelo. Uma prévia externa não prova que o efeito se mantém no Roblox Studio.
