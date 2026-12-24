---
name: creatordocs-comandos-chat-pessoais
description: "Define aliases fixos e aciona preferências pessoais idempotentes sem registrar nem republicar entrada textual."
---

# Comandos pessoais de chat para Roblox

## Quando usar

Ofereça um atalho opcional para uma preferência pessoal, por exemplo alternar uma dica de tutorial. Disponibilize a mesma ação por interface para quem não pode ou não quer usar o chat.

## Procedimento

1. Declare TextChatCommand como filho de TextChatService. Use aliases exclusivos; confira colisões com os comandos nativos e com os demais aliases do projeto. Comece com dois valores fixos, por exemplo /dicas e /semdicas para ligar e desligar, sem argumentos livres.
2. Centralize a ação no mesmo serviço de preferências que atende ao menu. Use Triggered e resolva TextSource.UserId para um jogador atual antes de aplicar; se o usuário já saiu, descarte. Valide o alias em uma lista fechada, rejeite texto adicional e nunca aceite um ID de alvo descrito pelo jogador.
3. Trate os dois aliases como operações de definir estado, não como inversão. Repetir /dicas deve preservar dicas ligadas. Aplique limitação por jogador se o comando provocar gravação ou feedback custoso; não grave de novo se o estado for igual.
4. O texto de Triggered não é filtrado. Não o registre, não o inclua em mensagens e não crie um canal paralelo; devolva apenas uma mensagem fixa e privada de confirmação. Não desabilite controles nativos de chat para viabilizar o atalho.

## Verificação proposta

Teste dois jogadores, aliases repetidos, argumentos extras, colisões com o chat nativo e saída durante atualização. Aceite apenas alterações no próprio jogador, zero republicação de entrada, e estado igual ao do menu em todo caso.
