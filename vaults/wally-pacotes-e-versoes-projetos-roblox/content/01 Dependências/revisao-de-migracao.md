# Mudou o resolvedor ou mudou a dependência?

Ao abrir um projeto Roblox antigo, uma diferença enorme na apresentação do arquivo de travamento não prova que todos os pacotes foram atualizados. Na versão 0.3.2, as notas do Wally avisam que a geração desse arquivo mudou. A comparação útil é por nome com escopo, versão e dependências antes e depois, separando alteração de conteúdo de alteração de representação.

Um segundo caso é uma dependência que o jogo usa só nos testes. A versão 0.3.1 trouxe suporte a dependências de desenvolvimento e a 0.3.2 registrou correções na resolução e nos vínculos para elas, além da resolução entre contextos. Se o jogo abre e os testes não, anote a versão da ferramenta nos dois ambientes antes de concluir que o defeito está no módulo testado.

Checklist editorial: conserve o arquivo original, verifique qual mudança está documentada na versão realmente usada, compare as dependências por identidade e evite aplicar observações sob “Unreleased” a uma versão já publicada. As versões citadas são exemplos históricos; não são recomendações para instalar versões antigas.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Uplift Games e colaboradores do Wally**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 009558bc4](https://github.com/UpliftGames/wally/blob/009558bc417f0901b1de3015e5c3f89afed1a933/CHANGELOG.md); seções de referência: 0.3.2 (2023-06-05); 0.3.1 (2021-11-12). [Licença da fonte e desta edição: MPL-2.0](https://github.com/UpliftGames/wally/blob/009558bc417f0901b1de3015e5c3f89afed1a933/LICENSE.txt). Cópia integral no arquivo `LICENCA-MPL-2.0.txt`.

[[00 Start Here/Home|Índice da coleção]]
