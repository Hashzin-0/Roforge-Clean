---
name: roblox-audiocompressor-dialogo-sidechain
description: "Monte e verifique um grafo Roblox com música no Input e fala gravada no Sidechain de AudioCompressor, sem duplicar a saída."
---

# Dar prioridade às falas Roblox com sidechain de áudio

## Quando usar

No menu cinematográfico de um jogo, aumentar a voz do personagem causa saturação, mas reduzir a música o tempo inteiro perde o contraste. Este guia usa apenas trilha e falas gravadas aprovadas, não microfone ou chat de voz.

## Procedimento

1. No áudio modular, identifique dois sinais: trilha que deve ceder espaço e voz gravada que deve continuar inteligível. Direcione a trilha ao pino `Input` de `AudioCompressor` e a voz ao pino `Sidechain`, selecionando os nomes corretos em `Wire.TargetName`. O detector usa a voz para decidir a redução aplicada à trilha.
2. Leve `Output` do compressor à saída ou mix de apresentação do projeto. Mantenha um caminho audível separado para a voz. Evite a trilha direta tocando junto com sua versão comprimida, a menos que uma mistura paralela tenha sido projetada e medida. Sidechain sozinho não cria o caminho audível da voz.
3. A/B com a mesma cena e níveis de referência. Ajuste o limiar primeiro para uma fala baixa ainda disparar a redução; depois ataque/soltura para preservar a primeira palavra e recuperar a trilha sem pulsar entre sílabas. Verifique picos e contraste da mixagem; compressão não substitui legendas.
4. Não misture sem revisão a configuração de pinos da Audio API com a propriedade SideChain do efeito legado de SoundGroup. Use uma rota só na bancada e anote qual sistema foi usado.

## Caso de verificação proposto

Alterne frase baixa, frase alta, duas frases próximas e silêncio. Isolar o pino de detector deve eliminar a redução mas não apagar a voz audível. No cenário normal, a trilha cede durante frases e recupera fora delas sem saturação. Compare entrada, detector, saída e os dois sinais isolados para localizar um erro de fio.

## Origem

[Autoria, licença e referências nativas](SOURCE.md) · [Licença do porte](LICENSE.txt). É um procedimento Roblox, não compatibilidade com código de outra engine. Caso de teste proposto, sem execução no Studio.
