# Mapa musical entre estados

## Modelo para uma experiência com saguão, passeio e feira

| Transição | O que a música precisa dizer | Janela decisiva | Em caso de atraso |
| --- | --- | --- | --- |
| Saguão → passeio | abrir espaço e mudar de perspectiva | primeira batida da próxima frase de quatro compassos | mantenha o saguão; não force a próxima faixa |
| Passeio → feira | dar pulsação sem brigar com conversas do jogo | corte no fim da resposta melódica ou fade entre arranjos compatíveis | não reinicie o passeio enquanto espera |
| Feira → passeio | soltar a densidade | volte da camada densa para a base, ou use a próxima janela musical em faixa independente | mantenha a última trilha estável |
| Qualquer estado → sem música | respeitar a preferência | silêncio do bus de música; nenhum reinício sozinho | anote a escolha sem tocar ramos pendentes |

Trate a tabela como especificação/ensaio, não como execução. Em 4/4 a 96 BPM, quatro compassos ocupam 10 s. Registre marca musical e segundos conferidos no arquivo do ativo. Padrão com mudança de andamento só permite prever as marcas se tiver mapa de tempo. Antes de aprovar duas camadas simultâneas, confira fase e o transporte audível na experiência; se precisar garantir fase, teste um único arquivo pré-misturado.

**Entregável**: uma folha para cada composição com função musical, BPM se medido, intervalo em amostras e segundos, formato do master e versão do ativo. Mantenha a lista de decisões de transição no projeto, não no nome do arquivo.

## Referências por nota

- [patterns](https://humnom.net/apps/boscaceoil/docs/notes_and_patterns.html) · [fonte fixada ou termos](https://github.com/YuriSizov/boscaceoil-blue/blob/edaec6f0b551480a82e2b622d46fa2957d578537/docs/src/notes_and_patterns.md).
- [export](https://humnom.net/apps/boscaceoil/docs/export_import.html) · [fonte fixada ou termos](https://github.com/YuriSizov/boscaceoil-blue/blob/edaec6f0b551480a82e2b622d46fa2957d578537/docs/src/export_import.md).
- [fader](https://create.roblox.com/docs/reference/engine/classes/AudioFader) · [fonte fixada ou termos](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/AudioFader.yaml).
- [player](https://create.roblox.com/docs/reference/engine/classes/AudioPlayer) · [fonte fixada ou termos](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/AudioPlayer.yaml).

Curadoria original de exemplos em português pelo Roforge. Material textual sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); preserve as atribuições em ORIGEM.md.
