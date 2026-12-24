---
name: blazium-autowork-evidencia-review
description: Detecta falsos verdes por descoberta vazia, runner errado ou cenários sem asserção observável.
---

# Revisor de evidências Autowork no Blazium

## Entrada e responsabilidade

Receba a afirmação a validar, nomes/extensões das suítes, tipo de build e saída completa do runner em texto. Não ative MCP, dispare testes, execute scripts ou abra projetos. Se a equipe só forneceu uma imagem do editor ou um título de job, não trate isso como resultado.

## Triagem de evidências

1. Identifique se o caso é unitário, de cena ou ponta a ponta. Compare a lista de suítes esperada com o que o log diz que foi descoberto. Um código de saída zero com nenhum caso executado não prova que o jogo passou.
2. Verifique se a composição de linguagens é compatível com o caminho de descoberta registrado. Na referência do fornecedor, a descoberta por diretório para uma família e o runner de suítes mistas não são intercambiáveis. Confirme também o tipo de build; template de produção não é suporte documentado para rodar Autowork.
3. Faça o teste batizar a invariante, por exemplo, “a terceira coleta atualiza o HUD uma vez”. Localize uma asserção no relatório que possa reprovar a hipótese. Registrar só que a cena abriu ou que não houve crash não mede a invariante.
4. Se um caso depende de estado anterior, confirme reinicialização, número de iterações e seed quando constarem dos dados. Testes pulados, timeout ou falta de trecho devem ficar separados de falhas funcionais.
5. Proponha uma evidência adicional mínima por lacuna: log do discovery, contagem de testes, resultado de uma asserção ou fixture isolada. Não apresente fixture proposta como teste realizado.

## Entrega

Uma linha por invariante com suíte, suíte descoberta, evidência, resultado e limitação. Use **verificado**, **não verificado** ou **inconclusivo**, deixando explícito se a falha está no comportamento ou na cobertura. Sem execução pelo agente.
