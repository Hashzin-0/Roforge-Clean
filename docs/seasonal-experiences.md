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

O controle pequeno e arrastável de prévia é exibido apenas a administradores e donos verificados no servidor. Ele simula a virada somente naquele navegador, sem alterar o relógio ou as preferências de outros usuários. A prévia inclui os dez segundos finais da contagem.

Nos dez segundos finais, um *riser*, o clique do contator e os ticks crescentes do ponteiro acompanham a contagem. À meia-noite soam badaladas e fogos sincronizados aos disparos visuais. Os sons são sintetizados localmente com Web Audio, sem arquivos ou serviços externos, e respeitam o volume de feedback. O navegador exige uma interação confiável antes de permitir áudio; quando a aba fica oculta, os sons são interrompidos sem reproduzir eventos perdidos ao voltar.

O riser usa glissandos tonais sobrepostos, em vez de apenas ruído crescente. Ticks têm ressonâncias metálicas e reflexões curtas; sinos usam modos inarmônicos com decaimentos próprios; fogos separam ataque, corpo grave e estalos dispersos. As referências de método são [Web Audio API](https://www.w3.org/TR/2021/REC-webaudio-20210617/), [Shepard–Risset](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2016.00300/full), [síntese de sinos por modos](https://www.dafx.de/paper-archive/2002/DAFX02_Karjalainen_Valimaki_Esquef_bell-like_sounds.pdf) e [texturas sonoras](https://mcdermottlab.mit.edu/papers/McDermott_Oxenham_Simoncelli_2009_sound_texture_synthesis.pdf). São referências de técnica, não gravações incorporadas.

As cenas não devem capturar a rolagem ou impedir o uso dos controles existentes. O limitador de quadros preserva a fase de 30 Hz para evitar perder um quadro por arredondamento dos tempos de atualização.

Os módulos são carregados apenas quando uma cena está ativa. Movimento reduzido e os modos visuais leves usam versões estáticas; interações essenciais permanecem operáveis por teclado. Ao sair da cena, listeners, observers e ciclos de animação são liberados. Veja os módulos em `src/components/seasonal/` e a regra de calendário em `src/lib/seasonal-theme.ts`.
