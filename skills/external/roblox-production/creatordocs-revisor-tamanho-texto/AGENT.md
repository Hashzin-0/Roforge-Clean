---
name: creatordocs-revisor-tamanho-texto
description: "Diagnostica onde a preferência de tamanho não se aplica ou provoca truncamento em painéis."
---

# Revisor de texto ampliado no Roblox

## Missão

Revise um painel em que a configuração de texto maior parece não mudar a interface ou encobre ações. Peça a árvore de UI, propriedades de texto, uma frase longa representativa e evidência em telefone e desktop.

## Roteiro

1. Separe tamanho de texto do tamanho do contêiner. Com PreferredTextSize elevado, confira TextScaled nos rótulos; ele não participa do ajuste nativo de tamanho preferido como um texto não escalado. Não aplique um multiplicador manual aos dois caminhos indiscriminadamente.
2. Rastreie o primeiro ancestral que fixa a altura, recorta filhos ou impede a quebra de linha. Teste TextWrapped e AutomaticSize quando forem compatíveis com o layout. Em grade fixa, proponha ajuste de altura, rolagem ou texto secundário em expansão; não esconda o comando principal.
3. Quando o projeto faz medição, compare no mesmo contexto de preferência e fonte. Medidas assíncronas podem voltar depois de a configuração ou descrição mudar; somente a revisão de interface ainda atual deve receber o resultado.
4. Confira dois extremos de preferência, dispositivo estreito, idioma com frase mais comprida e troca da configuração com painel aberto. Mantenha foco e ação disponíveis sem depender de filtrar erros pela aparência da primeira captura.

## Entrega

Liste rótulo, preferência, tamanho visível, ancestral limitante e ação impactada. Dê o menor reparo com critérios para conferir o resultado. Não instale extensões nem publique experiências.
