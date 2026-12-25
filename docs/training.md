# Treinamento pelo painel admin

O painel [/admin?tab=training](/admin?tab=training) cria trabalhos em Supabase (`training_runs`). O worker
reivindica uma concessão renovável, detecta o dispositivo e publica checkpoints
em um repositório HF de saída separado. A fila persiste quando o navegador fecha.

## O que realmente é treinado

O botão **Adicionar à fila** registra o trabalho; ele não treina no navegador ou
na função da Vercel. O worker precisa receber a tarefa, localizar os dados da
revisão fixada e executar um treinador compatível. O catálogo e as PRs dos
motores não são um corpus pronto e não entram automaticamente na fila.

- **Áudio nativo** chama o [refinador de textura espectral do RoforgeAud fixado no worker](https://huggingface.co/TheSawX0/RoforgeAud/blob/9fe34edc0918c212cbc9ab4e977d4be5165d5871/scripts/audio/refine-prompt-texture.py#L84).
  O refinador atualiza pesos e vieses sobre 100 mil exemplos de treino, usa
  50 mil para selecionar o melhor checkpoint e avalia 50 mil no final; lote 256.
  A métrica é a proporção dentro da tolerância de `1e-4` nas 64 bandas da
  textura. Isso **não** treina o Transformer musical, o sintetizador de piano,
  o violão, o codec ou a geração completa. O próprio relatório fixado informa
  que uma rodada anterior já mediu o conjunto combinado de validação e teste:
  essa pontuação não deve ser tratada como teste externo inédito.
- **3D nativo** chama o [treinador fixado do estudante Shap-E](https://huggingface.co/TheSawX0/Roforge3D-Engine/blob/d1e38afb6973bb496fd5db3abe7b1b08f32667e2/workers/shape/train.py#L119).
  Ele executa passos AdamW de verdade, com um exemplo por passo; a avaliação
  renderiza a malha do checkpoint e mede F-score contra a referência. O worker
  registra o progresso em trechos de até 100 passos e avalia até cinco
  referências por trecho. O checkpoint inicial deve ser compatível com
  `--initialize-from`. Isso **não** treina automaticamente o núcleo geométrico
  em expansão na PR.
- **Adaptador vetorial** treina apenas a correção de vetores, não os pesos
  do gerador. Exige splits `train`, `validation` e `test` disjuntos e
  campos `sample_id`, `prediction` e `reference`. O índice transforma o
  RMSE relativo e só tem efeito se o gerador carregar o adaptador no mesmo
  espaço de vetores.

Nenhum desses caminhos é um treinador completo dos dois motores atuais. O
worker do Actions usa a lista de arquivos e os SHAs explícitos de
[`native_stage.py`](../workers/training/native_stage.py#L11), não o último
commit das PRs. Para conectar um novo núcleo, é preciso um executor para seu
treinador, um formato versionado de amostras e checkpoints, uma validação
independente e um contrato para retomar sem perder estado do otimizador.
Também falta ao painel um preparador que converta fontes autorizadas nesse
formato antes de enfileirar. Uma porcentagem alta nas métricas atuais não
comprova fidelidade perceptiva ou generalização.

## Dados nativos no Hugging Face

No **GitHub Actions**, crie um dataset HF com `roforge-training.json` na raiz.
O painel recebe o ID `autor/dataset`. O manifesto descreve as entradas e seus
alvos de referência, sem os quais não há perda supervisionada para calcular,
uma validação para escolher checkpoint ou um teste para medir a saída. HF é o
meio de distribuir esses dados ao runner sem depender do navegador; não é
uma exigência matemática do treino. O worker fixa a revisão do dataset na
primeira execução, confere tamanho e SHA-256 dos arquivos e reutiliza a mesma
revisão nas retomadas. Um **worker próprio** usa seu registro local, descrito
abaixo, em vez de baixar o manifesto raiz no Actions. Use somente dados
autorizados e mantenha um teste externo realmente independente.

```json
{
  "schema": 1,
  "engine": "audio",
  "files": {
    "features": {"path": "features.tar", "bytes": 123, "sha256": "<sha256>"},
    "metadata": {"path": "freesound_meta.csv", "bytes": 456, "sha256": "<sha256>"}
  }
}
```

O arquivo tar (também pode ser comprimido) deve conter os arquivos
features-*.npz no nível superior, com ids, hashes, features, durations e
licenses no formato do train-large-audio.py. Os metadados devem corresponder
aos arquivos e conter licenças aceitas pelo refinador. Use dados autorizados.
O checkpoint inicial de áudio vem da revisão fixa do motor.

Para 3D, use engine "3d", condition "text" ou "image", e arquivos "data"
(arquivo tar) e "initial" (checkpoint compatível com o treinador nativo).
O tar deve conter manifest.jsonl, prepared/ com pares .json e .pt,
e as malhas/imagens referenciadas pelo manifesto. O Shap-E baixa seus pesos oficiais para um cache separado. O manifesto deve seguir
workers/shape/dataset.py do motor. O inicializador deve seguir a validação
de student.py do mesmo motor. Use divisões por família de origem sem vazamento.

```json
{
  "schema": 1,
  "engine": "3d",
  "condition": "text",
  "files": {
    "data": {"path": "shape.tar", "bytes": 123, "sha256": "<sha256>"},
    "initial": {"path": "merged.pt", "bytes": 456, "sha256": "<sha256>"}
  }
}
```

O worker rejeita links, caminhos fora do pacote e arquivos executáveis no tar.
O código dos motores é obtido apenas dos repositórios e revisões fixados em
native_stage.py. Dados grandes podem exceder espaço, memória ou tempo do runner.
O refinador de áudio original é monolítico e só salva ao concluir um ciclo.
Se um ciclo não couber no tempo disponível, use um worker próprio. O 3D retoma
do último trecho confirmado. Alterações de origem exigem revisar os SHAs e os
formatos. O código original dos motores permanece intacto.

## GitHub Actions

O workflow Treinamento CPU consulta a fila a cada cinco minutos e pode ser
iniciado manualmente. O GitHub pode atrasar ou desativar agendas. Após um
trecho interrompido com progresso, o workflow dispara a continuação na branch
padrão. A execução termina ao atingir a meta, esgotar os ciclos definidos ou
ser desligada no painel. Sem limite de ciclos, não há cota diária imposta pelo
Roforge. O uso continua sujeito às políticas e aos limites do GitHub.

O runner hospedado usa CPU, com timeout de 360 minutos e margem para
checkpoint. Se não houver progresso antes do prazo, a execução falha para
evitar reinícios infinitos. O painel permite retomar após corrigir a causa.
O job de continuação usa GITHUB_TOKEN com actions:write. O workflow só estará
disponível na branch padrão após merge.

Configure os secrets SUPABASE_SERVICE_ROLE_KEY e HF_TOKEN e as variáveis
SUPABASE_URL e HF_ALLOWED_OUTPUT_REPOS no GitHub Actions. O token HF precisa
ler os datasets usados e escrever nos repositórios de saída autorizados.
Restrinja o token e os colaboradores com acesso de escrita. O repositório
sugerido é TheSawX0/Roforge-Training-Checkpoints. Nunca inclua segredos no código.

## Worker próprio

Execute pip install -r workers/training/requirements.txt e instale as
dependências nativas do motor e uma versão compatível de PyTorch. Para modo
nativo local, configure ROFORGE_NATIVE_REGISTRY com o caminho absoluto de um
JSON administrado pelo operador. Cada entrada associa o ID de dataset ao motor,
revision (SHA de 40 caracteres), root, initial e caminhos locais. Áudio exige
workdir, metadata e metadataSha256. 3D exige prepared, manifest,
manifestSha256, cache e condition. Os arquivos locais precisam corresponder à
revisão declarada. Configure as mesmas variáveis de ambiente do Actions e execute
python workers/training/worker.py. O dispositivo CUDA ou MPS é detectado quando
compatível, com CPU como alternativa. O 3D nativo usa CUDA ou CPU.
