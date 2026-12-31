# Experiências sazonais

As cenas sazonais são independentes do tema claro/escuro. Não alteram os dados do catálogo nem os controles do site.

## Calendário e preferências

- A ativação automática vem ligada. Usa a data **local do navegador**: Natal em 24 e 25 de dezembro, Ano Novo em 31 de dezembro e 1º de janeiro.
- O pequeno X ao lado do nome Roforge aparece **somente** quando a cena foi ativada automaticamente. Ele dispensa a ocorrência atual (inclusive a virada de meia-noite), sem desligar a preferência anual.
- Em Perfil → Interface, o usuário pode desligar a ativação automática, escolher uma cena manualmente ou desativar as cenas. Escolher “Seguir a configuração automática” retorna ao calendário. A seleção manual continua até ser alterada e não exibe o X.
- A preferência é salva neste navegador, sincronizada entre suas abas. Uma mudança de data é reavaliada à meia-noite local e ao retornar à aba. A seleção manual não depende do calendário.

## Interações

Natal combina neve em queda, acúmulo nas superfícies e nos contornos de texto, coleta da neve e montagem de bonecos, além de uma árvore 3D interativa. Duas bolas liberam galhos, olhos e cenoura; a terceira libera chapéu e cachecol. Os bonecos acompanham o ponteiro ou o toque intencional por superfícies válidas, sem roubar a rolagem ou desfazer a montagem.

Ano Novo integra relógio e contagem local, órbitas e estrelas ao ambiente da página, sem um modal fixo. Um toque no fundo produz um pulso; à meia-noite, a contagem muda, a onda [Distortion Waves](https://libraries.dev/waves) em modo `center` distorce o céu e os fogos são disparados. O adaptador usa o renderizador MIT de [Libraries.dev](https://github.com/Jakubantalik/Libraries.dev/tree/main/packages/distortion-waves) sem capturar o DOM ou bloquear controles. A onda mantém o shader, os parâmetros e a resolução da cena; sem WebGL2, ela não é reproduzida. Em movimento reduzido, a onda é omitida.

O controle pequeno e arrastável de prévia é exibido apenas a administradores e donos verificados no servidor. Ele abre o mesmo relógio em tela cheia e simula a virada somente naquele navegador, sem alterar o relógio ou as preferências de outros usuários. A prévia inclui os doze segundos finais da contagem e pode ser encerrada ao fechar o relógio.

### Hora e áudio da virada

A virada usa o fuso IANA informado pelo navegador, não um fuso fixo do servidor.
O instante-alvo é a primeira meia-noite local de 1º de janeiro. O relógio UTC
é estimado por três consultas curtas a `GET /api/v1/clock` (sem cache); a de
menor latência ajusta o relógio monotônico local. Há nova aferição perto da
contagem, ao voltar à aba e a cada quinze minutos. Se a rede falhar, o relógio
do dispositivo é usado como fallback, sem garantia de precisão externa.
A assimetria da rede e a saída física de áudio limitam a precisão.

A autorização para sons é separada dos termos, da análise e do volume geral.
Na primeira visita, os termos e o aviso de privacidade explicam a opção. Em
31/12 e 01/01 locais, quando a experiência de Ano Novo está ativa, quem ainda
não escolheu vê “Permitir som” e “Manter sem som”. A decisão é lembrada neste
navegador e pode ser alterada em Perfil → Interface. Sem autorização, não são
carregados os arquivos de áudio sazonais e a cena continua visualmente ativa.
Revogar a permissão interrompe sons já agendados. Um navegador pode exigir
um gesto adicional para liberar a saída de áudio.

O mix aprovado começa em T−10 s e contém o impacto e a primeira badalada
em T=00:00, seguidos das outras notas, cauda do impacto e fogos. O áudio é
pré-carregado apenas no último minuto e agendado no relógio do Web Audio,
compensando a latência informada por `getOutputTimestamp` quando disponível.
Uma ativação tardia busca a posição correta no mix, sem deslocar a virada.
O impacto tem harmônicos centrais derivados do próprio áudio para continuar
perceptível em alto-falantes pequenos e mono, preservando os graves, os sinos
e a cauda. A mesma intenção é aplicada à síntese de reserva. Medições de banda
não substituem uma escuta em aparelho físico.
Se o arquivo falhar, há síntese local de reserva; se o navegador bloquear
áudio, é necessário um gesto confiável do usuário. Ao ocultar a aba, os sons
são interrompidos, sem reproduzir eventos antigos ao retornar.

Fora do topo, toques e cliques lançam a cauda no ponto escolhido e a explosão
acontece acima, com altura e velocidade variadas dentro do espaço visível.
No Header, hero e topo, a explosão acontece no toque, sem cauda visível; o som
de subida continua. Os sons de subida
(quatro) e explosão (cinco) são escolhidos independentemente, sem repetir a
variante anterior de cada tipo. Os sons locais são derivados dos arquivos
fornecidos pelo proprietário: `minecraft-firework-launch.mp3`,
`firework-whistle-3-times.mp3`, `big-fireworks.mp3` e
`fireworks_shatter01.mp3`. Os scripts em `scripts/seasonal/` documentam a
edição. A origem não estabelece, por si só, licença de redistribuição:
confirme os direitos antes de publicar esses arquivos. O volume global e o
movimento reduzido são respeitados; rolagem e arraste não disparam fogos.

Os efeitos de reserva usam Web Audio, glissandos tonais, modos de sino e
ruído filtrado. Referências de técnica: [Web Audio API](https://www.w3.org/TR/2021/REC-webaudio-20210617/),
[Shepard–Risset](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2016.00300/full)
e [síntese de sinos por modos](https://www.dafx.de/paper-archive/2002/DAFX02_Karjalainen_Valimaki_Esquef_bell-like_sounds.pdf).

As cenas não devem capturar a rolagem ou impedir o uso dos controles existentes. O limitador de quadros preserva a fase de 30 Hz para evitar perder um quadro por arredondamento dos tempos de atualização.

No Natal, neve sobre texto se limita a títulos e destaques; não usa as caixas
transparentes do Gui ou da corda como superfície. Os glifos são amostrados
separadamente, e a camada desprendida leva seu próprio perfil e espessura.
O índice de superfícies próximas é atualizado por observadores, sem medir de
novo toda a página a cada quadro de rolagem. Na virada, a máscara distingue
conteúdo comum, fixo e sticky; a geometria próxima e os contornos dos fogos
são reutilizados sem descartar partículas visíveis. Referências:
[Chrome: reflow forçado](https://developer.chrome.com/docs/performance/insights/forced-reflow)
e [MDN: otimização de Canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas).

Os módulos são carregados apenas quando uma cena está ativa. Movimento reduzido e os modos visuais leves usam versões estáticas; interações essenciais permanecem operáveis por teclado. Ao sair da cena, listeners, observers e ciclos de animação são liberados. Veja os módulos em `src/components/seasonal/` e a regra de calendário em `src/lib/seasonal-theme.ts`.


### Relógio global e encerramento cinematográfico

A borda inferior da saliência do cabeçalho pode ser puxada em qualquer página
para revelar o relógio mecânico. Também abre por clique ou teclado e fecha
com Escape. O segundo avança em passos de 1 s, no fuso IANA local; o ano fica
dentro do mostrador, abaixo do XII. Em tela cheia o instrumento fica centralizado
nos dois eixos e a saliência se expande a partir do cabeçalho. Na virada, somente o último dígito gira para o ano novo;
depois vem a onda. As mensagens passam por entrada elástica leve com letras
embaralhadas e limpeza por feixe, terminando com o ano dinâmico.

Os fogos continuam até o fim da última mensagem. O foguete final sobe do centro
inferior e explode no centro; a caixa, o mostrador, o mecanismo e a tampa do
relógio se recolhem em grupos e peças independentes. Os ponteiros dão a volta
final, chegam às doze com uma única badalada e desaparecem após “Até {ano+1}”.
A ocorrência automática termina sem alterar a preferência para anos futuros.
A prévia administrativa não consome a ocorrência real.

### Modelos e luz dos fogos

Os 100 modelos V2 aprovados preservam centros, trajetórias e paleta da
modelagem Blender. Há também caudas procedurais de um e dois loopings completos,
em que o foguete desce temporariamente no arco. A forma, a cauda, a escala e o
efeito são sorteados independentemente, inclusive em toques. Cintilação,
cascata, pisca-pisca, explosões-filhas e combinações como coração e estrela
têm trajetórias e tempos próprios. As variantes aprovadas de 2027 (número,
coração, estrela, cascata e sequência de quatro foguetes) usam trajetórias
extraídas da modelagem Blender, não caracteres desenhados sobre a explosão.
Elas só aparecem no ano correspondente. O código editável está em
`scripts/blender/roforge-firework-numerals.py`; para exportar, abra o
`.blend` gerado com `scripts/seasonal/export-fireworks-numerals.py`. Eventos luminosos acompanham a posição e
a cor de explosões e amostras das brasas. A iluminação da interface é uma
aproximação em espaço de tela, com recorte de superfícies e texto, não um
traçador de raios 3D. A camada não intercepta a entrada.

O relógio GLB é uma modelagem original em Blender, com peças nomeadas para
movimento independente. Recrie-o com
`ROFORGE_CLOCK_OUTPUT=/tmp/clock-output blender -b -P scripts/blender/roforge-mechanical-clock.py`.
O exportador das geometrias V2 está em
`scripts/seasonal/export-fireworks-v2.py` e a referência dos loopings em
`scripts/seasonal/looping-firework-paths.py`. O relógio usa um SVG de reserva
quando WebGL não está disponível.

Referências visuais e técnicas:
- [PBS: tipos de fogos e suas silhuetas](https://www.pbs.org/a-capitol-fourth/fireworks-fun/name-that-firework/).
- [Seiko Presage Style60s: mostrador e mecanismo visível](https://www.seikowatches.com/br-pt/products/presage/special/style60s/).
- [Blender: formas e animação](https://docs.blender.org/manual/en/latest/animation/shape_keys/workflow.html).
