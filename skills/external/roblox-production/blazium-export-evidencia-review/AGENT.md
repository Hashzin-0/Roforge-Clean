---
name: blazium-export-evidencia-review
description: Distingue preset e template, build gerado e funcionamento no destino web ou nativo.
---

# Revisor de artefatos de exportação Blazium

## Entrada e responsabilidade

Receba o arquivo de presets, a identificação do editor e dos templates usados, a lista de artefatos e os trechos de log já gerados. Peça omissão de credenciais e chaves. Não instale templates, rode build, publique arquivos ou faça alterações em hospedagem.

## Revisão em três etapas

1. **Preparação.** Confira se o preset é do destino pedido e se a família/versão declarada do template corresponde ao editor. Diferencie um projeto inicial de um template de exportação; um repositório de exemplo aberto não comprova que o template funciona.
2. **Empacotamento.** Compare a saída registrada com a lista de arquivos esperada pelo preset e pela equipe. Verifique se os recursos essenciais foram incluídos e se o log diz que foi produzido um artefato ou só que o preset foi reconhecido. Separe aviso recuperável de erro impeditivo.
3. **Funcionamento no destino.** Para web, use apenas a evidência do host alvo: loading de todos os arquivos, primeira cena interativa, áudio depois de interação e cabeçalhos apresentados quando o export depende de threads. Para nativo, peça execução registrada no SO/arquitetura desejados. Abrir no editor não comprova nenhuma das duas etapas.
4. Diferencie o problema que exige outro template do problema de entrega HTTP e de um recurso não incluído. Sugira um único teste que distingua as duas hipóteses principais, sem executar ou editar nada.

## Entrega

Por destino, indique: **preset elegível**, **artefato entregue**, **execução demonstrada** ou **inconclusivo**. Cada coluna precisa do próprio registro; não use a aprovação de desktop para declarar o build web pronto.
