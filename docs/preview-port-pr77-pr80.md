# Restauração das prévias do catálogo e perfil

## Versões comparadas

- [Ficha de Skill da PR 77](https://roforge-pr77.enchantingguide256.chatgpt.site): versão publicada 10, commit do Site `55bd12a3f7b8f6fda970ad302ca34f7fc7fe7884`. O Site guarda a saída compilada e identifica o commit original `9569880170cb4ee514a79daa96af333edeaa7755`; esse commit não está disponível no repositório Clean. Foram comparados o HTML real em `/catalogo/skill/3d-interactive-ui/` e as regras do CSS compilado com a rota e as folhas de estilo existentes no Clean.
- [Perfil da PR 80](https://roforge-perfil-pr80.enchantingguide256.chatgpt.site): versão publicada 6, commit do Site `ef0489deb35257f7058169041e04fc446a18be92`. As cinco folhas de estilo exportadas já estavam no Clean, idênticas byte a byte: `globals.css`, `cinema.css`, `catalog-showcase.css`, `community.css` e `profile-cinema.css`. Os componentes de perfil publicados também preservam as classes dos componentes atuais.

## Integração

A ficha mantém seu código de produção e os efeitos cinematográficos já presentes na prévia (hero, downloads, abas, animações por elemento e recomendações). As URLs de pacotes do próprio Roforge voltam a apontar para o repositório ativo. Origens e licenças externas não são alteradas.

As duas rotas de perfil passam a carregar a folha de cards do catálogo e usar a moldura, largura, margens e foco visual da prévia. O perfil público volta a ser envolvido em `profile-workspace`. A navegação/conta, autenticação e requisições da aplicação continuam reais: a entrada de demonstração, os dados de exemplo, os mocks e os bundles do Site não foram copiados para produção.

O tema escuro continua default; o claro é uma variação explícita e persistente. A corda é o FeralUI PullCord original adaptado com menor comprimento; a instalação documentada é diferente do alias não confirmado `npx godui add feraui-pull-cord`. Elastic Text é do GodUI Lab e foi integrado sem sobrepor o tema global por meio do instalador.
