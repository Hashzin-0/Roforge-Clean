# Doom: exportação offline verificada

O ZIP único contém as **notas reais**, não páginas com links para baixar cofres.
A origem de cada acervo permanece em `vaults/<slug>/content` no Git. O exportador monta os arquivos diretamente no ZIP em `doom/24 Catalogo/Cofres integrados/<slug>/`, sem duplicá-los no repositório. Links internos são atualizados para apontar ao cofre integrado. O índice e o inventário são gerados no ZIP.

## Verificar e exportar

Em Linux/macOS, do checkout completo e já autorizado do Roforge (Python 3.10+, Git e espaço local suficientes):

```sh
python3 scripts/export-doom-offline.py --repo "$PWD" --plan --expected-mounts 14
python3 scripts/export-doom-offline.py --repo "$PWD" --output /destino/doom-offline.zip --expected-mounts 14
python3 scripts/test-export-doom-offline.py
```

Retire `--expected-mounts 14` ou ajuste esse número se a edição aprovada tiver mudado. O plano verifica metadados do commit, bytes e SHA dos cofres e não grava o ZIP. A exportação recusa um destino existente. Depois de extrair, abra a pasta `doom` no Obsidian em modo restrito e selecione `Comece aqui - Doom offline.md`. Nenhum plugin é necessário.

## Legado: inventário não equivale a autorização

O índice legado inclui coleções com direitos diferentes, mídia grande, código, configurações ocultas e arquivos que o checkout parcial pode não ter. Os 2,7 GB registrados no índice **não** são apresentados como totalmente redistribuíveis. Sem uma lista individual auditada, o ZIP contém todos os cofres Markdown opt-in aprovados e **zero** arquivos do legado bruto. O escopo e as omissões vêm no plano e no inventário dentro do ZIP. `--require-complete-legacy` falha se qualquer entrada continuar de fora.

`--legacy-allowlist /local/arquivo-revisado.json` permite acrescentar apenas arquivos já autorizados, preservados no caminho original. Um revisor precisa conferir autoria, licença, conteúdo completo, origem e SHA-256 do arquivo real antes de listar cada entrada. Uma licença de repositório ou um título de pasta não é suficiente. Use este formato (os valores a seguir são fictícios; não formam autorização):

```json
{
  "schema": "roforge-reviewed-doom-legacy-v1",
  "commit": "SHA-EXATO-DO-COMMIT",
  "files": [
    {
      "path": "01 UI e Interfaces/exemplo.md",
      "availability": "available",
      "redistribution": "permitted",
      "review": "public-static-reviewed",
      "author": "Autor verificável",
      "license": "CC-BY-4.0",
      "sourceUrl": "https://example.invalid/fonte",
      "licenseEvidence": "https://example.invalid/licenca",
      "sha256": "SHA256-DOS-BYTES-REVISADOS"
    }
  ]
}
```

A lista não libera conteúdo oculto, prompts de controle, executáveis, SVG/HTML ativos, arquivos aninhados ou formatos que o exportador não verifica. O filtro automático é defesa adicional: não substitui a análise humana das notas e da proveniência. A lista não deve conter URLs privadas, chaves nem credenciais.

O processo não baixa LFS, não executa nenhuma nota e não chama APIs. Se um arquivo exigido estiver ausente, modificado, for um link simbólico ou ainda for apenas um ponteiro LFS, o processo falha fechado. Se o objeto LFS autorizado já estiver montado no checkout, tamanho e SHA-256 são validados com o ponteiro Git. O exportador comprime notas em fluxo, grava mídia já comprimida sem nova compressão, verifica ZIP64/CRC/SHA-256 e só então publica o arquivo no caminho local. Este script **não** implementa upload, link público ou entrega via função Vercel.
