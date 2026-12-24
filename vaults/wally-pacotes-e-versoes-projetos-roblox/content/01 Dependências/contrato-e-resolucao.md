# Manifesto e resolução: por que dois projetos instalaram versões diferentes?

Quando o projeto depende de um módulo de inventário, o nome curto usado pela equipe não identifica sozinho o pacote. No manifesto, procure o nome com escopo, o registro e o intervalo de versões. No arquivo de travamento, procure a versão escolhida e suas dependências. O manifesto registra escolhas aceitas; o arquivo de travamento registra a escolha feita. Uma diferença entre esses dois papéis não é, por si só, um erro.

Compare também o destino. Uma biblioteca compartilhada precisa fazer sentido dos dois lados do jogo. Um componente exclusivo do servidor deve permanecer do lado do servidor; um utilitário de testes pode ser necessário apenas durante o desenvolvimento. Não classifique um módulo pelo nome da pasta nem assuma que uma dependência de teste é compartilhada em produção.

Revisão sugerida: compare escopo e nome completos dos dois projetos, versão resolvida e contexto de uso. Se as versões são iguais mas a experiência difere no cliente, investigue a classificação e o local real de replicação antes de atribuir o sintoma ao resolvedor.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Uplift Games e colaboradores do Wally**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 009558bc4](https://github.com/UpliftGames/wally/blob/009558bc417f0901b1de3015e5c3f89afed1a933/README.md); seções de referência: Manifest Format; Lockfile Format. [Licença da fonte e desta edição: MPL-2.0](https://github.com/UpliftGames/wally/blob/009558bc417f0901b1de3015e5c3f89afed1a933/LICENSE.txt). Cópia integral no arquivo `LICENCA-MPL-2.0.txt`.

[[00 Start Here/Home|Índice da coleção]]
