# Fluxo de trabalho e política de atualizações

## Princípio: alterações consolidadas

O Roforge deve evoluir por lotes de trabalho coerentes, não por uma sequência de pequenas atualizações publicadas a cada ajuste. Ao iniciar uma tarefa, investigue o estado atual do projeto, identifique todas as mudanças necessárias para cumprir o objetivo e prepare um único conjunto de edições.

**Regra padrão: um objetivo de trabalho, um lote revisado, um commit.**

## Procedimento obrigatório

1. **Inspecionar antes de editar**
   - Ler `AGENTS.md`, esta documentação e as instruções locais aplicáveis.
   - Conferir a implementação atual, dependências, contratos, testes e estado da branch.
   - Investigar a causa raiz de erros; não publicar correções especulativas em etapas sucessivas.

2. **Planejar o lote completo**
   - Listar mentalmente ou no plano de trabalho todos os arquivos e camadas afetados.
   - Incluir no mesmo lote as mudanças dependentes: implementação, tipos, schemas, testes, documentação, API/OpenAPI e configuração quando realmente necessárias.
   - Verificar se há alterações adjacentes indispensáveis para manter compatibilidade.
   - Não ampliar o escopo com melhorias não relacionadas.

3. **Implementar em conjunto**
   - Preparar todas as edições necessárias antes de publicar.
   - Manter contratos e comportamento existente, salvo mudança expressamente necessária.
   - Evitar commits intermediários para ajustes pequenos que pertencem ao mesmo objetivo.
   - Não usar commits separados apenas porque os arquivos ou camadas são diferentes.

4. **Revisar o conjunto**
   - Revisar diffs e consistência entre código, testes e documentação.
   - Procurar erros de tipagem, imports, referências desatualizadas, incompatibilidades de schema e efeitos colaterais.
   - Confirmar que nenhuma alteração fora do escopo foi incluída.

5. **Validar antes de publicar**
   - Executar lint, typecheck, testes e build conforme os scripts e recursos disponíveis.
   - Corrigir falhas encontradas dentro do mesmo lote e repetir as verificações pertinentes.
   - Se uma verificação não puder ser executada, registrar a limitação; não declarar validação concluída.
   - Não publicar uma mudança conhecida por quebrar o build, exceto quando houver autorização explícita para um checkpoint incompleto.

6. **Publicar uma única atualização**
   - Consolidar o lote revisado em um único commit, com mensagem que descreva o objetivo completo.
   - Preferir uma atualização atômica da árvore Git quando várias rotas de escrita forem necessárias.
   - Não criar uma série de commits para cada arquivo, etapa ou correção pertencente ao mesmo lote.
   - Após publicar, acompanhar a CI e o deploy acionados por essa atualização; não criar commits extras apenas para narrar progresso.

## Exceções controladas

Uma publicação separada só é justificável quando:
- uma correção urgente de segurança, perda de dados ou indisponibilidade precisa ser isolada e liberada imediatamente;
- a mudança é realmente independente, tem critérios de aceitação próprios e pode ser validada e revertida sem depender do lote em andamento;
- uma limitação técnica ou operacional exige um checkpoint intermediário, e isso foi explicitamente combinado.

A exceção não deve virar pretexto para fragmentar uma tarefa normal. Quando uma correção descoberta durante a validação pertence ao mesmo objetivo, incorpore-a ao lote antes da publicação.

## Critério de conclusão

Uma tarefa está pronta para publicação quando o conjunto completo foi implementado, revisado e passou pelas verificações disponíveis, ou quando as limitações restantes foram explicitamente aceitas. O resultado esperado é uma atualização coesa, rastreável e verificável — não uma sucessão de pequenas atualizações.
