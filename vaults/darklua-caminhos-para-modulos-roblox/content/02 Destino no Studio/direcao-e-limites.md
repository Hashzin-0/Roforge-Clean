# Referências portáveis não tornam um módulo inteiro portável

Uma biblioteca de telas pode chegar como árvore de arquivos Luau e precisar de referências dirigidas a instâncias no jogo. A regra documentada distingue duas escolhas: a convenção de leitura das referências já existentes e a convenção de escrita das novas. Na revisão indicada, path e luau podem ser origens ou destinos; roblox é um destino, não uma origem.

Isso permite raciocinar sobre o sentido da conversão antes de contar uma importação. Uma biblioteca que já procura diretamente instâncias de Roblox não vira automaticamente uma árvore de caminhos de arquivos por esta regra. O caso inverso, uma fonte em caminhos convertida para Roblox, também não comprova que bibliotecas ou APIs exigidas em tempo de execução existem no Studio.

Exemplo de aceitação editorial: registre, para um módulo de layout, o arquivo de entrada, o modo em que suas referências foram escritas e o modo de destino. Compare a instância de destino prevista com a hierarquia do projeto. Se os serviços externos continuarem indispensáveis e não houver equivalente em Studio, não descreva o pacote como portado. O cofre explica a revisão; não executa a transformação nem atesta playtest.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **jeparlefrancais e colaboradores de darklua**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 83a3a9d0a](https://github.com/seaofvoices/darklua/blob/83a3a9d0a241fb193140807e4e77e81545f6f60d/site/content/rules/convert_require.md); seções de referência: support matrix; Configuration Overview. [Licença da fonte e desta edição: MIT](https://github.com/seaofvoices/darklua/blob/83a3a9d0a241fb193140807e4e77e81545f6f60d/site/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
