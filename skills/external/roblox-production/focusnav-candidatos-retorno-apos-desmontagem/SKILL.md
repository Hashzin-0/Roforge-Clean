---
name: focusnav-candidatos-retorno-apos-desmontagem
description: "Defina uma ordem de candidatos válidos ao fechar UI contextual em Roblox, mesmo se o item de origem foi removido, ocultado ou remontado."
---

# Escolher para onde o foco volta se o alvo deixou de existir

## Quando usar

Uma troca de cosmético abre um painel. Ao voltar para a lista, o card anterior já foi removido, ou a mudança de idioma recriou os objetos. Restaurar a referência antiga pode deixar a navegação sem alvo ou escolher um botão sem relação com a tarefa.

## Procedimento

1. Separe **identidade de tarefa** de **referência de interface**. Lembre o ID do card e a seção, não apenas a instância de GUI que abriu o painel. Quando sua tela for reconstruída, resolva o mesmo ID para o objeto atual, se existir.
2. Declare os candidatos em ordem justificável: último objeto válido daquela seção, card vizinho com a mesma finalidade, alvo de entrada da seção, por fim uma ação de retorno. Em `getTargets` retorne os objetos atualmente elegíveis nessa ordem. A biblioteca tenta o primeiro candidato válido ao redirecionar o foco para dentro do contêiner; nenhum candidato válido não garante que a própria biblioteca escolherá um fallback adequado.
3. Distinga validade do motor de validade da tarefa. Além de estar selecionável e dentro da árvore esperada, o alvo não deve estar atrás do modal, indisponível segundo regras da tela ou representar outra seção. Não consulte uma string traduzida para decidir se o item representa a mesma ação.
4. Use a notificação do descendente final para registrar histórico; um alvo inicial que foi redirecionado pode não ser a seleção observada. Não mova o foco por mero toque se o contrato da interface não o exige.

## Caso de verificação proposto

Feche um painel numa grade com o card ainda presente. Repita depois de ocultá-lo e depois de removê-lo ao trocar o filtro. A primeira volta resolve o mesmo ID; as seguintes seguem a ordem declarada, sem deixar seleção em objeto escondido. Registre entrada, alvo escolhido e o próximo passo por gamepad e teclado.

## Origem

[Referências, atribuição e alterações](SOURCE.md) · [Licença MIT](LICENSE.txt). Verificação proposta, sem instalar a biblioteca ou executar esta skill no Studio.
