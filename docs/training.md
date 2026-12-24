# Treinamento pelo painel admin

O painel /admin/training cria trabalhos em Supabase (training_runs). O worker
reivindica uma concessão renovável, detecta o dispositivo e publica checkpoints
em um repositório HF de saída separado. A fila persiste quando o navegador fecha.

## Modos e métricas

- **Áudio nativo** executa o refinador de textura espectral do RoforgeAud na
  revisão fixa indicada em native_stage.py. O refinador usa 100 mil arquivos
  de treino, 50 mil de validação e 50 mil de teste, com lote 256. A pontuação
  é a fração de previsões dentro da tolerância do refinador. Isso não avalia
  música completa, timbre perceptual ou todos os componentes do motor.
- **3D nativo** executa o treinador Shap-E do Roforge3D-Engine e compara
  malhas geradas com as malhas de referência por F-score. O treino usa um
  exemplo por passo. Checkpoints incluem o estado do otimizador. O worker
  publica o progresso a cada até 100 passos e avalia em grupos de até cinco
  referências. O checkpoint inicial deve ser compatível com --initialize-from
  do treinador original.
- **Adaptador vetorial** requer um dataset HF com splits train, validation e
  test disjuntos, sample_id, prediction e reference. O índice transforma o
  RMSE relativo. O motor deve aplicar o adaptador no mesmo espaço de vetores.

O prompt acompanha a avaliação. A referência de geometria é a malha original;
no áudio, a referência é a representação espectral preparada. Uma pontuação
alta não comprova fidelidade perceptiva nem generalização. Reserve um conjunto
externo inédito para uma avaliação final.

## Dados nativos no Hugging Face

Crie um **dataset** HF com roforge-training.json na raiz. O painel recebe
o ID autor/dataset. Na primeira execução o worker fixa o SHA do dataset e usa
essa revisão nas retomadas. Cada arquivo declarado precisa ter tamanho em
bytes e SHA-256 reais. O formato abaixo é ilustrativo.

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
