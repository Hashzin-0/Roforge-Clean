# Treinamento pelo painel admin

Use [Admin → Treinamento](/admin?tab=training). As antigas rotas
`/admin/<aba>` foram removidas, sem redirecionamento. Adicionar à fila registra
uma execução no Supabase; ela só roda quando um worker disponível a assume.

## Dataset automático e acompanhamento das PRs

- No **adaptador vetorial**, deixe o dataset em branco para selecionar
  [Roforge-Training-Smoke](https://huggingface.co/datasets/TheSawX0/Roforge-Training-Smoke).
  O worker baixa a revisão fixa do dataset privado, confere integridade e
  treina um adaptador residual real em CPU. São 96 pares sintéticos de treino,
  24 de validação e 24 de teste, sem áudio nem malhas. O teste sintético só é
  baixado quando a validação atinge a meta. Esse resultado demonstra a
  infraestrutura, não fidelidade acústica ou geométrica.
- No **3D nativo**, um campo vazio usa a primeira entrada registrada em
  `ROFORGE_NATIVE_DATASETS` no servidor, por exemplo
  `{"3d":[{"repo":"autor/dataset","revision":"<SHA de 40 caracteres>"}]}`.
  Um ID informado precisa constar no mesmo registro. A execução fixa e reutiliza
  esse SHA nas retomadas. Não há corpus nativo provisionado pelo modo sintético.
- O painel consulta as **PRs abertas ou em rascunho da conta mantenedora** dos
  dois motores no Hugging Face ao abrir e aproximadamente a cada minuto enquanto
  visível. Cada trabalho registra PR e SHA descobertos ao enfileirar, separados
  do SHA do treinador aprovado. Um commit ou PR novo não troca o treinador,
  inicia jobs ou promove pesos sozinho. Para aprovar um novo treinador, revise
  o código e confirme a compatibilidade de amostras, validação e retomada.
- **Áudio nativo permanece bloqueado**: o refinador histórico não fornece a
  separação exigida entre validação e teste durante os ciclos. Não se alteram
  pesos do violão e não se inicia o treino de piano por esse painel.

## 3D nativo: contrato do dataset v2

Manifesto `roforge-training.json` no dataset aprovado:

```json
{
  "schema": 2,
  "engine": "3d",
  "condition": "text",
  "files": {
    "data": {"path": "development.tar", "bytes": 123, "sha256": "<sha256>"},
    "initial": {"path": "student.pt", "bytes": 456, "sha256": "<sha256>"},
    "test": {"path": "test.tar", "bytes": 789, "sha256": "<sha256>"}
  }
}
```

`condition` aceita `text` ou `image`. O primeiro tar contém `manifest.jsonl`,
os arquivos de referência e `prepared/` com pares `.json` e `.pt` de **treino
e validação**, sem teste. O segundo contém `manifest.jsonl` e as referências
de **teste**, sem arquivos preparados necessários. Use referências licenciadas,
hashes dos arquivos e famílias de origem disjuntas. O manifesto segue o
contrato de `workers/shape/dataset.py` do motor fixado. O inicializador deve
ser compatível com `student.py`. O worker só baixa o segundo tar após a meta
de validação, refaz a verificação de partições e testa o checkpoint selecionado
sem voltar ao otimizador após ver o teste. A pontuação nativa é F-score
geométrico, não comprovação de fidelidade visual.

O treinador aprovado executa passos AdamW do estudante Shap-E em blocos de
até 100 passos e avalia até cinco referências por trecho, com retomada por
checkpoint. Não treina o núcleo geométrico experimental da PR. A validação
para um ensaio estagnado; a reprovação no teste independente não pode ser
contornada com **Retomar**. As variantes de prompt do mesmo objeto não
aumentam a contagem de referências únicas. Quando uma execução esgota o limite
antes de abrir o teste, **Continuar em nova execução** cria um novo trabalho com
mais ciclos a partir do checkpoint já salvo. A execução original não muda.

## Operação

- No Actions, configure os segredos `SUPABASE_SERVICE_ROLE_KEY` e `HF_TOKEN` e
  as variáveis `SUPABASE_URL` e `HF_ALLOWED_OUTPUT_REPOS`. O token precisa ler
  o dataset privado e gravar no repositório de checkpoints autorizado. O
  workflow consulta a fila na branch padrão, sujeito aos limites do GitHub.
- No worker próprio, instale `workers/training/requirements.txt` e, para o 3D,
  `workers/training/requirements-native.txt`. Configure também
  `ROFORGE_NATIVE_REGISTRY`: JSON local indexado pelo ID do dataset. Para 3D,
  informe `engine`, `revision`, `sourceRevision`, `root`, `initial`, `cache`,
  `condition`, `prepared`, `manifest`, `manifestSha256`, `testManifest` e
  `testManifestSha256`. A revisão do dataset precisa coincidir com o registro do
  servidor. Rode `python workers/training/worker.py`. Os subprocessos nativos
  recebem apenas variáveis necessárias ao runtime, sem chaves da aplicação.
- O adaptador vetorial também aceita datasets do operador com as colunas
  `sample_id`, `prediction` e `reference` e splits `train`, `validation`,
  `test` sem IDs compartilhados. O adaptador só beneficia um gerador que o
  carregue no mesmo espaço vetorial.
