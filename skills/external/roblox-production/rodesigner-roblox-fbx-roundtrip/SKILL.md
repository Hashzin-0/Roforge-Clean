---
name: rodesigner-roblox-fbx-roundtrip
description: Compara origem, orientação assimétrica, pivô e cores antes de converter um lote. Foco no caminho Blender → Studio e em malha estática, não em pipeline 3D genérico.
---

# Validação de FBX estático do Blender no Roblox

Use quando um prop exportado do Blender chega ao Studio virado, deslocado, com tamanho inesperado ou sem a cor do material. Para avatar, deformação e animação, use um fluxo de rigagem em vez deste.

## Calibre uma peça, não o pacote inteiro

- Faça uma peça de teste assimétrica com marcações diferentes para frente e lado, um ponto de contato com o chão e dimensões conhecidas. Anote quais são a frente e o topo no arquivo-fonte.
- Mantenha fixos o formato, as unidades, os eixos de exportação e as opções do Importador 3D. Não reaproveite uma calibração FBX em GLB: teste novamente quando trocar formato, preset ou versão.
- Importe no lugar de teste. Compare a frente visível, o lado identificado e a caixa de medidas com o original. Coloque a peça sobre um plano para localizar desvio no contato. Não esconda erro de importação com rotação ou escala repetidas no jogo.

## Faça o teste com o prop final

- Verifique visualmente o pivô do elemento em uso: base para decoração apoiada, eixo local para peça giratória. Mantenha assinatura de cor e identidade das peças móveis ao unir as partes estáticas.
- Se a cor do material simples não sobreviver, teste um pequeno atlas PNG em sRGB com UV dentro das amostras e margem para filtragem. Confirme a textura no asset importado com tint neutro antes de corrigir iluminação.
- Em ambiente de teste, compare proporções junto a um avatar, escala na hierarquia, normais, aparência com a luz do lugar e contato com a geometria. Colisão pode usar outra forma; não use comportamento de colisão como prova da orientação da malha renderizada.
- Entregue uma tabela com formato/preset, frente, topo, medidas, deslocamento do pivô e arquivo de textura. Quando uma checagem divergir, corrija a menor configuração responsável e repita a ronda na mesma peça antes de expandir o lote.

Consulta manual. Não configura MCP, não publica arquivos e não inclui executáveis.
