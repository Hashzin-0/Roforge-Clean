---
name: creatordocs-nuvens-lookdev-contraste
description: Ajuste cobertura, densidade e cor sem confundir a silhueta do céu com mudanças de luz e atmosfera.
---

# Calibração de nuvens dinâmicas Roblox

## Monte uma comparação controlada

Adicione Clouds sob Terrain. Escolha duas câmeras fixas, uma para o horizonte e uma com o céu sobre o ponto de interesse do mapa. Registre hora e ajustes de Lighting e Atmosphere antes de variar Clouds.

## Procedimento

1. Fixe horário, atmosfera e cor; altere só Cover para localizar o quanto do céu cada versão ocupa. Compare o recorte atrás dos marcos do nível, não apenas uma vista olhando para cima.
2. Fixe Cover e varie Density. Se a cobertura for aceitável mas o céu estiver pesado, ajuste opacidade pela densidade antes de mudar a cor. Não trate densidade como porcentagem de céu ocupado.
3. Mantenha cobertura e densidade e teste Color. Compare com o mesmo céu em manhã e fim de tarde: Lighting e Atmosphere também afetam a aparência final.
4. Se poucas diferenças aparecerem, confirme a hierarquia do objeto e o enquadramento. Quando uma alteração no horário prejudicar a leitura, preserve primeiro a silhueta da rota e só depois estilize o céu.

## Aceite

Entregue uma matriz de duas câmeras por dois horários, com a variante escolhida e captura-base. Anote os três valores aprovados e quais parâmetros ambientais ficaram congelados. Verifique que os marcos seguem legíveis no alvo mais fraco que o projeto suporta.
