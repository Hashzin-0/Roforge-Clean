# A aproximação funciona no editor, mas que tipo ela entrega?

Uma ferramenta de trajetórias exibe vários pontos de uma curva e usa o resultado para posicionar uma câmera. No histórico da versão 0.2.0, a biblioteca registra mudanças nos tipos devolvidos por operações de posição e derivada. O enquadramento passa a usar a representação CFrame64; as derivadas usam vetores de dupla precisão. Se uma integração antiga supõe os tipos nativos do Roblox em todos os pontos, pode quebrar mesmo quando a forma da trajetória continua correta.

Defina qual parte consome o cálculo de alta precisão e qual usa a API do Studio. A documentação menciona conversões explícitas para os tipos nativos. Isso permite observar a fronteira em vez de inserir conversões espalhadas pelo fluxo. Nas curvas genéricas, o histórico também descreve o comprimento e derivadas como aproximações; trocar o tipo não torna o cálculo analítico.

Para revisar uma atualização, guarde uma trajetória curta, anote os tipos antes e depois na passagem para a câmera e compare posições da prévia. Se houver incompatibilidade, primeiro separe um valor de tipo inesperado de uma trajetória geometricamente diferente. A nota descreve a edição fixada, sem indicar que manter uma versão antiga seja necessário.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **davness e colaboradores de Curve**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão e1b5fdcd1](https://github.com/ddavness/curve/blob/e1b5fdcd1de4830b23f331e3ad2e146c01a52343/CHANGELOG.md); seções de referência: 0.2.0 / CFrame64 and Vector64 libraries; 0.2.0 / Changed; 0.2.0 / Numerical Computation for Generic Curves. [Licença da fonte e desta edição: MIT](https://github.com/ddavness/curve/blob/e1b5fdcd1de4830b23f331e3ad2e146c01a52343/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
