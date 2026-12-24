---
name: nevermore-traducao-chave-pronta-por-contexto
description: "Diagnostique mensagens Roblox que mostram a própria chave, sofrem troca de idioma ou perdem contexto ao usar o JSONTranslator do Nevermore."
---

# Separar chave de tradução ausente de tradução ainda carregando

## Quando usar

Uma placa do jogo mostra a chave do dicionário por um quadro quando abre. Outra continua mostrando a chave para sempre, embora a interface use o mesmo componente. O idioma selecionado pode estar correto: é preciso separar o atraso de registro de texto da ausência da chave na tabela que desenha.

## Decisão de diagnóstico

| Observação | Hipótese a confirmar | Medida |
| --- | --- | --- |
| Corrige depois do primeiro quadro | Escritas em lote e prontidão daquela chave | Observe o valor em vez de congelar o primeiro resultado |
| Uma chave criada no servidor nunca resolve no cliente | Registro dinâmico não existe no contexto local | Use uma chave estável já cadastrada ou registre a fonte aprovada no mesmo contexto que apresenta |
| Uma opção altera o texto de outra | Duas entradas disputam a mesma identidade | Dê chaves próprias, sem usar só o campo de contexto para distinguir |
| Placeholder inexistente ou idioma incompleto | Dado faltante e não falha de troca de idioma | Confira parâmetros e planeje fallback humano; não invente uma tradução |

A revisão do Nevermore rastreia prontidão por chave. O caminho `ObserveFormatByKey` permite revisão da saída quando o texto se torna disponível. Não bloqueie toda a interface esperando cada idioma. Nunca use conteúdo arbitrário de jogador como texto aprovado para registro automático.

## Caso de verificação proposto

Em uma bancada com conteúdo autorizado, configure o rótulo de “Estufa” em português, japonês e chinês simplificado. Adie a escrita de uma tradução para um cliente, retire outra chave daquele contexto de propósito e depois troque o idioma durante o carregamento. Registre separadamente a primeira saída e a estável. O atraso deve se resolver; a chave realmente ausente deve cair no comportamento de fallback definido, sem aceitar uma chave crua como tradução final.

## Origem

[Autoria, proveniência e mudanças](SOURCE.md) · [Licença MIT](LICENSE.txt). Sem scripts embutidos; o caso é proposto e não foi executado no Studio.
