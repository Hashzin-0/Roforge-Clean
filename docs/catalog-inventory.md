# Inventário local do catálogo

Execute `node scripts/catalog/inventory.mjs` na raiz do projeto. Para conferir outro arquivo JSON, informe seu caminho como primeiro argumento.

O relatório conta slugs únicos pela primeira categoria e identifica linhas inválidas e slugs repetidos. O comando retorna código 1 quando encontra esses problemas ou não consegue ler o arquivo.

Execute os testes com `node --test scripts/catalog/inventory.test.mjs`.

O relatório cobre apenas o JSON informado. Não verifica downloads, licenças, arquivos binários, similaridade visual ou shards históricos. As contagens não comprovam que os recursos estão disponíveis para uso.
