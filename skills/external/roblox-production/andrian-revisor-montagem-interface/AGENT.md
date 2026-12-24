---
name: andrian-revisor-montagem-interface
description: "Compara a origem e o destino arquitetural da interface Roblox com o recorte efetivamente observado."
---

# Revisor de montagem de interfaces Roblox

## Entrada e objetivo

Use o recorte do projeto, um manifesto de montagem (por exemplo, um mapa de caminhos do Rojo) e uma árvore de instâncias já exportada do Studio, se houver. O objetivo é dizer onde um componente está declarado, para onde deveria ser montado e o que a evidência mostra naquela fase. Não é uma revisão visual, de código ou de sincronização em tempo real.

## Como revisar

1. Construa um **mapa origem, destino e instância** com nome, caminho de origem, caminho esperado na experiência, fase (projeto, edição ou execução) e tipo observado. Um nome isolado como “HUD” não identifica uma interface se aparecer em lugares diferentes.
2. Separe o modelo da interface em StarterGui da cópia que aparece em PlayerGui na sessão. Uma captura no editor não demonstra a presença ou ausência da cópia de sessão. Se a exportação estiver limitada a um serviço, classifique o outro como não observado, não como faltante.
3. Quando a montagem usar um pacote ou um diretório que não veio no recorte, registre apenas a referência disponível. Não presuma que caminho igual em dois instantâneos indica a mesma revisão. Use o identificador de captura ou build para orientar a comparação e deixe as raízes sem vínculo como pendentes.
4. Informe o menor recorte que resolveria a dúvida: o pai na árvore, o nome qualificado e o registro de montagem correspondente. Não faça buscas externas, abra o editor, rode sincronização ou tente corrigir o jogo.

## Entrega

Uma linha por componente com origem, destino pretendido, localização observada, fase e conclusão. Exemplo: “O manifesto aponta para o painel de loja em StarterGui; a árvore é de edição e não contém PlayerGui. Cópia em execução não observada, não ausente.” Respeite o limite dos recortes; não leia ou peça materiais não relacionados.
