# Experiências sazonais

As cenas sazonais são independentes do tema claro/escuro. Não alteram os dados do catálogo nem os controles do site.

## Calendário e preferências

- A ativação automática vem ligada. Usa a data **local do navegador**: Natal em 24 e 25 de dezembro, Ano Novo em 31 de dezembro e 1º de janeiro.
- O pequeno X ao lado do nome Roforge aparece **somente** quando a cena foi ativada automaticamente. Ele dispensa a ocorrência atual (inclusive a virada de meia-noite), sem desligar a preferência anual.
- Em Perfil → Interface, o usuário pode desligar a ativação automática, escolher uma cena manualmente ou desativar as cenas. Escolher “Seguir a configuração automática” retorna ao calendário. A seleção manual continua até ser alterada e não exibe o X.
- A preferência é salva neste navegador, sincronizada entre suas abas. Uma mudança de data é reavaliada à meia-noite local e ao retornar à aba. A seleção manual não depende do calendário.

## Interações

Natal combina neve em queda, acúmulo nas superfícies e nos contornos de texto, coleta da neve e montagem de boneco, além de uma árvore interativa. Ano Novo combina relógio e contagem local, órbitas e estrelas que respondem a toques, com fogos na virada. As cenas não devem capturar a rolagem ou impedir o uso dos controles existentes.

Os módulos são carregados apenas quando uma cena está ativa. Movimento reduzido e os modos visuais leves usam versões estáticas; interações essenciais permanecem operáveis por teclado. Ao sair da cena, listeners, observers e ciclos de animação são liberados. Veja os módulos em `src/components/seasonal/` e a regra de calendário em `src/lib/seasonal-theme.ts`.
