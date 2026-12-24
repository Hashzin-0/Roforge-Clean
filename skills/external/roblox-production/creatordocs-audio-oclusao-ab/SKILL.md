---
name: creatordocs-audio-oclusao-ab
description: Isole o efeito de parede, quina e sala no áudio espacial sem confundir atenuação, roteamento e ganho.
---

# Validação A/B de oclusão acústica Roblox

## Bancada de teste

Use uma cópia sem voz de jogadores, com uma fonte curta de voz gravada ou ruído de referência que você possa distribuir. Fixe volume, clipe, curva de distância e orientação. Monte três pontos: linha de visão livre, uma parede entre a fonte e o ouvinte, e uma quina. Acrescente uma sala fechada para ouvir a cauda depois que o clipe parar.

## Procedimento no Studio

1. Confirme que o clipe chega ao dispositivo no caminho normal, com o emissor e o ouvinte esperados. Se o trecho aberto estiver mudo, verifique primeiro fonte, roteamento e permissões. Não gaste o teste auditivo tentando adivinhar se o arquivo carregou.
2. Faça a passagem A com o controle global de simulação desligado. Faça B no mesmo ponto com os três controles `AcousticSimulationEnabled` ligados: `SoundService`, `AudioEmitter` e `AudioListener`. No painel de propriedades, os controles dos nós podem só aparecer após habilitar o global.
3. Para separar distância de parede, mantenha emissor e ouvinte nas mesmas marcas e altere apenas a parede. Para a quina e a sala, repita A e B com geometria e volumes idênticos em cada par. Não ajuste ganho entre A e B para forçar uma diferença.
4. Se a rodada B não se distinguir, desligue e religue individualmente os controles dos nós e confirme qual par de emissor e ouvinte está ativo. Evite depender de `SimulationFidelity` para ajustes novos: as referências das duas classes marcam a propriedade como descontinuada.
5. Repita com o número de fontes simultâneas previsto para a cena, pelo menos em um dispositivo de referência mais fraco. Anote o custo e os trechos afetados; se o cenário ficar caro, reduza o conjunto de fontes simuladas e refaça a comparação.

## Aceite observável

Entregue uma tabela A/B com geometria, controles, distância e observação por ponto. Registre separadamente queda/alteração atrás da parede, audibilidade na quina e cauda na sala. Se alguma diferença não for isolável, deixe-a como não demonstrada, sem atribuir a causa a um único efeito.
