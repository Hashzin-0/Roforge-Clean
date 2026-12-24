# Assets externos

O catálogo inclui 10.652 registros Sketchfab selecionados do Objaverse 1.0, além da amostra gratuita pública da Kim Library e referências individuais de Free3D, CGTrader, Pixabay e itch.io.

## Proveniência e download

Os lotes em `assets/objaverse/` contêm metadados, não cópias locais dos modelos. A seleção cruza as anotações LVIS e os metadados do Objaverse, exigindo download indicado, CC0 ou CC BY, geometria com mais de 30 faces, ausência de restrição etária e pelo menos uma curtida ou seleção editorial. A popularidade é um sinal de seleção e não constitui benchmark de qualidade. Os arquivos GLB convertidos estão disponíveis no conjunto público [Objaverse](https://huggingface.co/datasets/allenai/objaverse/tree/d77892b9b88fbd7967754d6f022fe8fe2bec15a9). A disponibilidade futura depende do serviço externo.

O MCP oferece `discover` com domínio `assets`, `search` com tipo `asset`, e `execute` com capacidade `asset.download` e entrada `{ "slug": "..." }`. Para Sketchfab, o resultado inclui a página, o endpoint oficial de download que exige credencial do próprio usuário e o GLB convertido do Objaverse. A API do Roforge redireciona o download ao arquivo público correspondente. O arquivo original pode diferir da conversão. Para arquivos públicos, `execute` com `asset.fetch` retorna trechos base64 de até 128 KiB. Reenvie `offset` com o valor de `nextOffset` até null e concatene os bytes decodificados. O parâmetro `part` começa em 1. Não envie tokens ao Roforge.

A [Kim Library](https://nextz0123.github.io/catalogo-3d/) disponibiliza uma amostra gratuita pública. Foram incluídos somente os arquivos dessa amostra com resposta HTTP bem-sucedida, mantendo os hashes publicados e a atribuição Kim Library. O usuário informou autorização do proprietário para os itens gratuitos. Direitos sobre personagens e marcas de terceiros podem exigir permissões adicionais. Os modelos GLB são exportações estáticas e os efeitos RBXMX podem depender do Roblox.

As referências de Free3D, CGTrader, Pixabay e itch.io apontam para a página de origem. A plataforma pode exigir conta ou aceite de licença. O MCP fornece instruções de acesso à página; não há verificação de arquivo direto nesses registros. O catálogo não concede direitos adicionais nem executa arquivos externos.
