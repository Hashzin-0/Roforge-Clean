# Treinamento por referências

A página /admin/training permite a administradores criar e interromper execuções.
A migration cria a fila persistente no Supabase. O worker Python é executado em uma
máquina de confiança com CPU, CUDA ou Apple MPS. O dispositivo e o lote são
selecionados no worker, até o teto configurado. Um navegador ou função serverless
não mantém uma GPU ou um processo de treinamento ativo.

## Instalação

1. Aplique a migration no projeto Supabase usado pelo site após revisar o SQL.
2. Crie um ambiente Python, instale workers/training/requirements.txt e configure
   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, HF_TOKEN e HF_ALLOWED_OUTPUT_REPOS (lista de repositórios separados por vírgula) como segredos do worker.
   O token HF precisa ler o dataset e escrever no repositório de modelo de saída,
   que deve existir previamente. Nunca exponha essas credenciais ao navegador.
3. Execute `python workers/training/worker.py` em um host próprio ou serviço de
   processos contínuos. Verifique os testes com
   `python -m unittest discover -s workers/training`.
4. No painel, informe os repositórios, limites e meta e inicie a execução.
   O worker consulta a fila a cada cinco segundos quando ocioso.

## Contrato do dataset

O dataset Hugging Face deve conter splits train, validation e test e test com sample_id,
prediction e reference. Os dois últimos são vetores numéricos finitos da mesma
dimensão (até 2048), extraídos do mesmo espaço de características. Cada par deve
corresponder à saída real do motor para um prompt e ao modelo de referência
que originou aquele prompt. IDs devem ser únicos e disjuntos entre os três splits.
Os vetores precisam ser preparados por um extrator específico de cada motor.
A coluna de interpretação do prompt não participa da função de perda.

O worker aprende um adaptador linear residual por descida de gradiente, salva
pesos safetensors no HF e retoma do último ciclo confirmado após expiração da
concessão. A similaridade exibida é 100/(1+RMSE relativo), uma métrica de
distância no espaço de características. A meta não garante fidelidade perceptiva.
A validação é reutilizada durante os ciclos. O split test é usado na aprovação final.
Se ele falhar, revise o treinamento e reserve outro teste independente antes de retomar. Se a meta não for atingida no limite de ciclos,
a execução termina como falha. No modo contínuo, ela segue até receber uma solicitação de parada, inclusive após atingir a meta.

## Limites de integração

Este worker treina o adaptador, preservando os pesos do modelo-base. O motor
precisa carregar o adaptador e usar o mesmo extrator para aproveitar os pesos.
Não há conversão universal de pesos entre modelos de áudio e 3D. A geração dos
pares, os extratores e a aplicação do adaptador na inferência dependem de cada
motor. A fila usa Supabase e um worker próprio, sem exigir Inngest. O custo de
computação, armazenamento e limites dos provedores dependem do ambiente.

## Integração na inferência

`workers/training/adapter.py` fornece `load_adapter` e `apply_adapter`
para motores que produzam o mesmo espaço de características do dataset.
O motor deve extrair e reconstruir essas características na inferência.
A seleção Áudio/3D identifica o domínio da execução e ainda não conecta
automaticamente um gerador específico. A revisão do dataset é fixada no início
da execução para permitir retomada consistente.
