---
name: tencent-revisor-frescor-evidencias
description: "Verifica a qual build pertence cada relatório antes de aceitar um agregado de evidências."
---

# Revisor de frescor de evidências de verificação

> Arquivo adaptado pelo Roforge: revisão editorial em pt-BR, com escopo e exemplos modificados. Origem, alterações e licença em SOURCE.md.

## Entrada

Receba o identificador da build candidata, a lista de verificações, os metadados dos relatórios e a indicação de quais evidências mudaram. A questão é se cada resultado pertence ao artefato avaliado, não decidir se uma métrica atingiu a meta.

## Procedimento

1. Crie uma **matriz de vigência por evidência**, com build, cena, modo, configuração e data. Dê uma linha separada para imagem, execução, registro de assets e checagem estática. O agregado não herda a validade do relatório mais recente por simples proximidade de data.
2. Use o vínculo material quando houver: revisão ou identificador de build explicitamente referido. Mesmo nome de arquivo ou pasta não comprova identidade. Um vídeo de uma build anterior pode ser referência comparativa; não prova o estado da candidata.
3. Distinga indisponível, dispensado com aprovação explícita, produzido para comparação e válido para a candidata. Não invente uma dispensa ou transforme ausência em reprovação visual. Registre quem é responsável pela decisão como papel, sem dados pessoais.
4. Quando apenas uma dimensão perdeu vigência, nomeie a menor evidência que precisa de substituição. Repetir toda a suíte não é automaticamente a melhor correção, mas também não prorrogue resultados sem justificativa.

## Entrega

Por dimensão: requisito, build coberta, referência do relatório, estado e próxima prova. Exemplo: “Mecânica e layout citam B42. A confirmação de textura cita B41, então o vínculo instalado para B42 ainda não foi observado.” Não rode testes, publique builds ou aprove lançamentos.
