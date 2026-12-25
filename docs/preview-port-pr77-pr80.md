# Restauração das prévias do catálogo e perfil

## Versões comparadas

- [Ficha de Skill da PR 77](https://roforge-pr77.enchantingguide256.chatgpt.site): versão publicada 10, commit do Site `55bd12a3f7b8f6fda970ad302ca34f7fc7fe7884`. O Site guarda a saída compilada e identifica o commit original `9569880170cb4ee514a79daa96af333edeaa7755`; esse commit não está disponível no repositório Clean. Foram comparados o HTML real em `/catalogo/skill/3d-interactive-ui/` e as regras do CSS compilado com a rota e as folhas de estilo existentes no Clean.
- [Perfil da PR 80](https://roforge-perfil-pr80.enchantingguide256.chatgpt.site): versão publicada 6, commit do Site `ef0489deb35257f7058169041e04fc446a18be92`. As cinco folhas de estilo exportadas já estavam no Clean, idênticas byte a byte: `globals.css`, `cinema.css`, `catalog-showcase.css`, `community.css` e `profile-cinema.css`. Os componentes de perfil publicados também preservam as classes dos componentes atuais.

## Integração

A ficha mantém seu código de produção e os efeitos cinematográficos já presentes na prévia (hero, downloads, abas, animações por elemento e recomendações). As URLs de pacotes do próprio Roforge voltam a apontar para o repositório ativo. Origens e licenças externas não são alteradas.

As duas rotas de perfil passam a carregar a folha de cards do catálogo e usar a moldura, largura, margens e foco visual da prévia. O perfil público volta a ser envolvido em `profile-workspace`. A navegação/conta, autenticação e requisições da aplicação continuam reais: a entrada de demonstração, os dados de exemplo, os mocks e os bundles do Site não foram copiados para produção.

O tema escuro continua default; o claro é uma variação explícita e persistente. A corda é o FeralUI PullCord original adaptado com menor comprimento; a instalação documentada é diferente do alias não confirmado `npx godui add feraui-pull-cord`. Elastic Text é do GodUI Lab e foi integrado sem sobrepor o tema global por meio do instalador.

### Correção pela versão publicada (25/12)

- **Ficha de Skill:** o trecho de CSS da rota foi extraído diretamente da folha publicada pelo Sites v10 (objetos a partir de `.skill-detail-page`), não refeito a partir das regras da PR. O painel adicional de sincronização fica depois das recomendações, fora do fluxo original de hero → abas → relacionados.
- **Perfil:** transferidos o cabeçalho e o contêiner principal do `index.html` publicado pelo Sites v6. As folhas `globals.css`, `cinema.css`, `catalog-showcase.css`, `community.css` e `profile-cinema.css` já eram idênticas byte a byte às do Site. Navegação e dados vêm da aplicação real, não do bundle de demonstração. O seletor do cabeçalho alterna área pessoal e perfil; o widget Discord continua disponível em Segurança. Permanecem os links legais, a autenticação, o tema e a verificação.
- **Avatar do cabeçalho:** o contorno de 200 unidades conserva os cantos exteriores curvos e o recorte de 70 × 70, com a segunda peça de 60 × 60 no encaixe. Radii aplicados ao contorno escalável; não se passou a lista inválida de cinco valores de `corner-shape` diretamente ao CSS. O selo do perfil continua independente.
