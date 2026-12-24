# O limite da área muda o áudio sem embaralhar as legendas?

Na simulação multicliente do Studio, use duas janelas com posições anotadas: visitante A já na antecâmara e visitante B na sala anterior. Dispare uma liberação autorizada só para A. Leia as duas telas antes de mover qualquer pessoa. Depois faça A atravessar e voltar imediatamente sob a mesma ocorrência. A repetição do áudio causada pelo cenário ou pela volta à borda não deve publicar outra legenda para o mesmo evento. Para testar duas ocorrências reais, registre duas mudanças de estado distintas em vez de esperar um temporizador.

| Condição de bancada | O que verificar |
| --- | --- |
| A no local correto, som do aparelho desligado | A identifica o que mudou e onde agir sem depender de um pico de volume |
| B fora do escopo do evento, na sala vizinha | B não recebe texto que revele a passagem antes de chegar |
| A oscila na borda com a mesma ocorrência ativa | Uma única legenda; se o estado persiste, o painel continua consultável |
| Duas mudanças relevantes chegam juntas | A ordem de prioridade preserva o aviso com ação, sem esconder a segunda informação necessária |
| Tela pequena e latência simulada | O atraso não faz uma legenda antiga reaparecer depois de o estado novo já estar visível |

A emulação de dispositivo serve para espaço de tela e uso dos controles. Separe-a de um teste de escuta em telefone real e fones: o emulador não certifica os alto-falantes. Para cada linha, anote revisão, cliente, posição, configuração de som e trecho observado. Se não testou uma combinação, deixe explícito. A tabela descreve aceitação esperada, não resultados obtidos.

## Origem e licença desta nota

Adaptação editorial em português, com exercício original do Roforge. Fonte: **Roblox Creator Documentation Contributors**, [documentação oficial](https://create.roblox.com/docs/studio/testing-modes) e [fonte fixada em 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/studio/testing-modes.md); seções: Multi-client simulation; Device simulation; Network simulation. [Prosa e edição sob CC BY 4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Texto integral da licença em LICENCA-CC-BY-4.0.txt. A nota não reproduz exemplos de código nem comprova testes no Roblox Studio.

[[00 Start Here/Home|Índice da coleção]] · Próxima leitura: [[03 Legenda localizada/catalogar-cada-pista|A frase traduzida diz o que mudou sem adivinhar o ruído?]]
