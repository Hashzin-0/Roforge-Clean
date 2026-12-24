# Fechar uma janela não basta para encerrar tudo o que ela iniciou

Considere um painel de missões criado a cada abertura. A janela desaparece ao ser destruída, mas o projeto também pode ter registrado uma conexão em um botão persistente ou iniciado uma animação que tem vida própria. A documentação apresenta Janitor como uma forma de agrupar essas responsabilidades e de vincular a limpeza à destruição de uma instância. A instância escolhida deve representar o fim real daquilo que foi criado.

Anote cada recurso, quem o criou e a ação que o encerra. Uma conexão é desligada; para uma animação que deve parar, a operação correta depende do tipo concreto. Janitor aceita a indicação do método de limpeza. Isso evita confundir destruir um objeto compartilhado com cancelar um efeito temporário da janela. Ocultar um painel persistente é ainda outro caso: não é o mesmo evento que destruir a instância à qual a limpeza foi vinculada.

Sugestão para revisão no Studio: abra e feche duas vezes, execute uma ação de teste por abertura e observe quantas respostas aparecem. Se uma ação dispara duas vezes na segunda abertura, identifique o registro sobrevivente em vez de esconder o problema com um atraso entre cliques. A contagem é uma observação proposta, não um resultado já medido.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Validark, howmanysmall e colaboradores do Janitor**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 47acf39d7](https://github.com/howmanysmall/Janitor/blob/47acf39d7b265fad409e438e976affa9468ff0a2/docs/why-use-janitor.md); seções de referência: Custom Cleanup Methods; LinkToInstance. [Licença da fonte e desta edição: MIT](https://github.com/howmanysmall/Janitor/blob/47acf39d7b265fad409e438e976affa9468ff0a2/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
