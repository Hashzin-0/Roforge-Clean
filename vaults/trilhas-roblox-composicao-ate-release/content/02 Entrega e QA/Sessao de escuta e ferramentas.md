# Sessão de escuta e ferramentas

## Protocolo mínimo

1. Em DAW, escute três repetições sem metrônomo. Procure clique instantâneo, interrupção da cauda e erro no primeiro tempo; são problemas diferentes. Arquive WAV de referência, pontos de recorte e condição da mixagem.
2. No Roblox Studio, repita na mesma revisão da experiência, anotando se o áudio foi aprovado e se a experiência tem permissão. Teste fones e alto-falantes do celular: introdução, três voltas, passagem para outra zona, áudio ainda carregando e volume de música desligado pelo jogador.
3. Registre separado: ciclo ok no arquivo, ciclo ok no Studio, transição musical ok, testes pendentes. Caso ouvido só no DAW não se converte em teste Studio.

## Opções úteis, sem dependências instaladas

- [Bosca Ceoil Blue](https://github.com/YuriSizov/boscaceoil-blue): sequenciador de padrões para criar a trilha e sair em WAV. A licença MIT da ferramenta não decide sozinha os direitos das amostras, arranjos ou instrumentos que você incorpora. Godot é implementação do aplicativo, não requisito do WAV nem do projeto Roblox.
- [LMMS](https://lmms.io/): alternativa de composição e automação da mix com Piano Roll e Song Editor. [Audacity, edição de ciclos](https://support.audacityteam.org/music/working-with-audio-loops/making-audio-loops): compare a repetição do arquivo e ajuste cruzamentos em zero; não troque esse teste pela checagem musical.
- [Fox Audio](https://devforum.roblox.com/t/fox-audio-studio-audio-playereditor-plugin/4655777): o autor mostra recorte, marcadores e volume para instâncias Sound. Não é confirmação de suporte ao AudioPlayer modular; página gratuita não prova direito de republicar o plugin. [ZoneFM](https://devforum.roblox.com/t/zonefm-easy-music-zones-for-your-roblox-game/4602549): referência paga para zonas e crossfade, sem instalação, cópia de scripts ou redistribuição.
- [Obsidian Track Collaborator](https://github.com/elfvvv10/obsidian-track-collaborator): aplicativo que trabalha sobre um cofre, não um cofre completo para Roblox. Não importe suas automações, prompts ou dependências para este uso.

Preferência para este fluxo: **Bosca Ceoil ou LMMS para o arranjo, Audacity para a prova da costura, AudioPlayer/AudioFader nativos para a execução, e as notas do cofre para rastreabilidade.** Nenhum plugin de terceiro foi executado, recomendado como dependência ou entregue como plugin Roblox.

## Referências por nota

- [patterns](https://humnom.net/apps/boscaceoil/docs/notes_and_patterns.html) · [fonte fixada ou termos](https://github.com/YuriSizov/boscaceoil-blue/blob/edaec6f0b551480a82e2b622d46fa2957d578537/docs/src/notes_and_patterns.md).
- [export](https://humnom.net/apps/boscaceoil/docs/export_import.html) · [fonte fixada ou termos](https://github.com/YuriSizov/boscaceoil-blue/blob/edaec6f0b551480a82e2b622d46fa2957d578537/docs/src/export_import.md).
- [player](https://create.roblox.com/docs/reference/engine/classes/AudioPlayer) · [fonte fixada ou termos](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/reference/engine/classes/AudioPlayer.yaml).
- [roblox](https://create.roblox.com/docs/audio/assets) · [fonte fixada ou termos](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/audio/assets.md).

Curadoria original de exemplos em português pelo Roforge. Material textual sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); preserve as atribuições em ORIGEM.md.
