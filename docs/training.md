# Treinamento pelo painel admin

O painel `/admin/training` cria trabalhos na fila Supabase `training_runs`.
O worker Python reivindica uma concessão renovável, detecta o dispositivo,
salva checkpoints no Hugging Face e retoma após interrupções. O navegador
controla a fila e não fornece a capacidade de processamento do worker.

## Modos

- **Motor nativo** executa scripts instalados localmente dos motores
  [RoforgeAud](https://huggingface.co/TheSawX0/RoforgeAud) e
  [Roforge3D-Engine](https://huggingface.co/TheSawX0/Roforge3D-Engine).
  Áudio usa o refinamento espectral original, com 100.000 arquivos de treino,
  lote 256 e 50.000 referências de teste (duas descrições por arquivo).
  A métrica é a fração de formas de onda dentro da tolerância do script.
  O 3D treina a difusão Shap-E com uma amostra por passo e avalia as malhas
  geradas contra os OBJ correspondentes usando Chamfer e F-score médio.
  O índice 3D exibido é o F-score multiplicado por 100.
- **Adaptador vetorial** treina uma transformação residual em vetores
  `prediction` e `reference`. Exige um dataset HF com splits disjuntos
  `train`, `validation`, `test` e colunas `sample_id`, `prediction`,
  `reference`. O motor deve aplicar o adaptador no mesmo espaço de
  características. O índice é derivado do RMSE relativo.

A interpretação do prompt é auxiliar. A métrica de cada domínio mede apenas
as propriedades indicadas. O teste nativo é repetido durante a busca e serve
como benchmark de desenvolvimento. Reserve uma avaliação externa inédita
para comprovar generalização. Nenhuma meta garante equivalência perceptual.

## Instalação do worker

1. Confira a migration `20261224182622_training_queue.sql` no projeto
   Supabase de destino. A fila anterior `roforge_engine_training_jobs` permanece
   independente.
2. Instale Python e `pip install -r workers/training/requirements.txt`.
   Para o modo nativo instale também as dependências documentadas em cada
   motor, incluindo Shap-E/PyTorch compatíveis com o dispositivo para 3D.
3. Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `HF_TOKEN` e
   `HF_ALLOWED_OUTPUT_REPOS` (IDs separados por vírgula). Use um repositório
   HF de saída próprio, já criado. Guarde os segredos somente no host.
4. Para o modo nativo, configure `ROFORGE_NATIVE_REGISTRY` com o caminho
   absoluto de um JSON local administrado pelo operador. Instale somente
   código confiável dos motores em diretórios locais, usando revisões fixas.
   O worker não executa scripts baixados automaticamente do Hub.
5. Execute `python workers/training/worker.py` em um host próprio.
   O worker precisa de espaço para os dados, checkpoints e cache do HF.

Exemplo de estrutura do registro, com valores ilustrativos que precisam ser
substituídos pelos caminhos e hashes do ambiente.

```json
{
  "equipe/dataset-audio": {
    "engine": "audio",
    "revision": "<sha de 40 caracteres do dataset HF>",
    "root": "/opt/roforge-audio",
    "workdir": "/data/audio-corpus",
    "metadata": "/data/freesound_meta.csv",
    "metadataSha256": "<sha256 do CSV>",
    "initial": "/models/prompt-texture.json"
  },
  "equipe/dataset-3d": {
    "engine": "3d",
    "revision": "<sha de 40 caracteres do dataset HF>",
    "root": "/opt/roforge-3d",
    "prepared": "/data/shape-prepared",
    "manifest": "/data/shape/manifest.jsonl",
    "manifestSha256": "<sha256 do manifesto>",
    "cache": "/models/shape-cache",
    "initial": "/models/merged.pt",
    "condition": "text"
  }
}
```

O corpus de áudio deve estar preparado conforme `docs/large-audio-training.md`
do motor. O refinador exige 200 mil gravações únicas e usa divisões fixas.
O checkpoint inicial deve ter o formato do refinador de textura. Para 3D, prepare
os dados e um checkpoint inicial compatível conforme `docs/generation3d.md`
do motor. O treinamento usa o manifesto com licença, hashes e separação por
família. O worker verifica a revisão do dataset no HF e o hash do manifesto
ou CSV local. Cabe ao operador garantir que os dados locais correspondem à
revisão registrada.

Os scripts nativos selecionam checkpoints pela validação. O 3D salva também
o estado do otimizador para retomada. A saída de cada ciclo é gravada em
`runs/<id>/<lease>/` no repositório HF autorizado. O áudio nativo roda em CPU
com NumPy. O 3D usa CUDA quando disponível e CPU como alternativa. O modo
vetorial seleciona CUDA, MPS ou CPU e limita o lote conforme memória.

O código de programação no espaço de pesos ainda não está integrado como
editor automático de tensores. As atualizações nativas usam os otimizadores
dos motores. Nenhum treinamento remoto pago é iniciado automaticamente.



## GitHub Actions em CPU

O workflow **Treinamento CPU** executa manualmente um ciclo do adaptador
vetorial por disparo. Não fornece GPU e não instala os motores nativos.
O adaptador exige vetores pareados e sua aplicação no motor permanece necessária.
Não há agendamento automático ou redisparo infinito. Para continuar, dispare
novamente após a conclusão. Um ciclo interrompido antes do checkpoint é refeito.

1. Aplique a migration de roteamento de executores no Supabase.
2. Em Settings → Secrets and variables → Actions, configure os secrets
   `SUPABASE_SERVICE_ROLE_KEY` e `HF_TOKEN`, e as variables
   `SUPABASE_URL` e `HF_ALLOWED_OUTPUT_REPOS` (IDs separados por vírgula).
   Use um token HF de escrita restrito ao repositório de saída.
3. Após incorporar o workflow à branch padrão, selecione GitHub Actions no
   painel, crie o trabalho e execute **Run workflow** no GitHub.
4. Consulte o estado e métricas no painel. Um workflow verde indica que o
   processo terminou, inclusive se não havia trabalho na fila ou se o trabalho
   registrou falha. Verifique o estado da execução.

Os minutos e armazenamento de repositórios privados consomem a franquia
aplicável e podem gerar cobrança conforme a configuração da conta. Configure
limites de gastos no GitHub antes de executar. O tempo máximo do job é
330 minutos. Use lotes que terminem dentro desse limite. O modo nativo usa
o worker próprio e requer os motores e dados locais.

## Destino configurado

O painel sugere `TheSawX0/Roforge-Training-Checkpoints`, repositório privado
separado dos pesos originais dos motores. O token HF precisa de leitura do
dataset e escrita nesse destino. O dataset deve conter os vetores pareados.

O projeto Supabase Roforge usa a URL
`https://zmcyyuarqaoyjcyodvxi.supabase.co`. Os secrets do Actions são
`SUPABASE_SERVICE_ROLE_KEY` e `HF_TOKEN`. A chave service role tem acesso
amplo ao banco. Restrinja colaboradores com escrita e revise workflows antes
 de executar. Nunca inclua os valores em commits ou logs. O workflow fica
 disponível na branch padrão depois do merge da PR.
