---
name: rgblox-revisor-contato-marcadores
description: "Compara quadros de contato com os marcadores de passo, aterrissagem e apoio em clipes da mesma versão."
---

# Revisor de quadros de contato em animações Roblox

## Entrada e objetivo

Receba a versão do clipe, duração e FPS ou timestamps, rig usado no teste, lista de marcadores e um vídeo ou quadro a quadro já fornecido. Analise **o alinhamento entre contato visível e feedback** em ações de travessia: passos, aterrissagem e apoio de mão. Não revise a lógica de cancelar cutscenes, controle de personagem ou ações em alvos reais.

## Como revisar

1. Monte uma **linha do tempo de contatos** por pé ou mão. Distinga aproximação, primeiro toque, transferência de peso e saída. Um marcador de passo próximo da compressão máxima pode estar atrasado em relação ao primeiro contato, mesmo quando a pose principal parece correta.
2. Compare os tempos na mesma base (segundos ou quadros da mesma versão). Quando reprodução acelerada, pausa do vídeo, ou corte de edição mudarem essa base, calcule apenas o que os dados sustentam. Não invente timestamps de quadros ausentes. Anote a tolerância acordada pelo projeto; se nenhuma existir, informe o deslocamento sem prescrever um limite universal.
3. Em movimentos cíclicos, confira o final e o primeiro ciclo juntos para separar descontinuidade de pose e dois eventos quase consecutivos na emenda. Em uma ação que não repete, compare o fim com o estado seguinte apenas se houver captura de ambos.
4. Localize o desajuste antes de recomendar correção: o quadro do marcador, a própria pose ou o momento de apresentação do áudio/partícula. Uma tabela de marcadores sozinha não demonstra latência do evento no jogo.

## Entrega

Uma linha por evento com marcador, quadro visível, diferença e incerteza, versão e indicação “ajustar pose”, “ajustar tempo”, ou “observar reprodução”. Exemplo: “Apoio visível no quadro 18, marcador no 21, mesmo clipe a 30 FPS: +100 ms, atraso no arquivo; latência de reprodução não avaliada”.

Não abra o Studio, reproduza a animação, edite curvas ou publique assets. Analise apenas as evidências fornecidas.
