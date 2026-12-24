---
name: godot45-dialogo-ducking-sidechain
description: "Separe música e falas gravadas por barramento e use sidechain para reduzir a trilha durante diálogo no Godot 4.5."
---

# Abrir espaço para diálogos sem achatar a trilha

## Quando usar

Uma fala de NPC compete com a trilha apenas nas partes mais cheias. Aumentar o volume da fala faz o master estourar, mas abaixar a música o tempo inteiro tira impacto. Este roteiro usa somente faixas do jogo que já existem, sem microfone, captação ou serviço externo.

## Procedimento

1. Separe as falas gravadas e a trilha em barramentos próprios. Confirme a passagem do sinal por cada um com o outro silenciado, depois conserve a mesma referência de volume para a comparação. Certifique-se de que ambos chegam ao barramento final esperado.
2. Coloque o compressor no barramento que deve ceder espaço: **música**. Configure o barramento de diálogo como detector do `sidechain`. O diálogo aciona a redução, mas não é o sinal a ser reduzido. Se a fala estiver sumindo em vez de ganhar espaço, confira primeiro qual barramento recebeu o compressor.
3. Ajuste limiar e intensidade até falas baixas mas válidas dispararem uma redução perceptível. Ajuste o ataque para preservar o começo da fala e a soltura para a música voltar sem pulsar a cada intervalo entre palavras. Não use um valor “padrão” sem ouvir a trilha e as vozes escolhidas.
4. Compare com a versão sem compressão no mesmo nível de audição e verifique picos do master. Redução de música durante as falas não substitui controle de picos, mixagem das vozes e legendas. Não alimente um barramento de volta em si mesmo.

## Caso de verificação proposto

Use um trecho curto com frase baixa, frase alta, duas falas próximas e três segundos sem fala. Ouvintes devem compreender a primeira palavra de cada frase sem a música bombear; depois a trilha deve se recuperar. O master não deve saturar e o nível fora de fala não deve ser alterado pelo teste.

O teste A/B é aproveitável para áudio de jogos Roblox. Este roteamento é do Godot; não é configuração automática de SoundGroup.

## Origem

Confira as [fontes e mudanças](SOURCE.md) e a [licença](LICENSE.txt). A bancada é uma proposta, não foi executada na Godot ou no Roblox Studio.
