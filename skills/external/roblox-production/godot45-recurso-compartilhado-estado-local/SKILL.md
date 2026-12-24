---
name: godot45-recurso-compartilhado-estado-local
description: "Corrija mudanças que vazam numa segunda placa ou cena porque duas instâncias de PackedScene usam o mesmo Resource no Godot 4.5."
---

# Separar dados de recursos do estado por instância

## Quando usar

No editor, duas cabines informativas parecem independentes. Em jogo, mudar o tema de uma ou marcá-la como consultada altera a outra. A cena foi instanciada duas vezes a partir de uma `PackedScene` e parte dos dados é carregada como `Resource`.

## Procedimento

1. Liste o que pertence ao arquivo de origem (paleta, ícones, espaçamentos e texto padrão) e o que pertence à cabine em execução (seleção, últimas leituras e animação atual). A existência de dois nós não implica duas cópias de cada recurso usado por esses nós.
2. Mantenha configurações iguais em um recurso deliberadamente compartilhado, tratado como só leitura durante o jogo. Mova seleção e progresso para o nó, controlador ou estado da instância. Um recurso incorporado à cena também não deve ser tratado por padrão como um novo recipiente mutável a cada instanciamento.
3. Quando o recurso em si precisa mudar por cabine, escolha explicitamente uma cópia ou separação no editor ou durante a criação da instância. Verifique também objetos aninhados que podem continuar compartilhados e registre o que ainda é comum por desenho. Não use a localização do arquivo no Inspector como prova de isolamento em execução.
4. Documente qual mudança deve repercutir entre instâncias. Um ajuste editorial de configuração compartilhada e uma alteração causada pelo jogador são duas operações diferentes.

## Caso de verificação proposto

Instancie duas cabines e troque a seleção na segunda. A primeira preserva sua seleção, mas ambas continuam usando os ícones imutáveis comuns. Execute também uma mudança autorizada de estilo base ou carregue uma variação local e confira qual delas deveria repercutir. Repita após desmontar e recriar uma cabine para confirmar que o estado local não foi gravado no molde.

A separação entre template e estado aplica-se a experiências Roblox, mas o comportamento de referência descrito aqui é o da Godot. Não assume semelhança entre `PackedScene.instantiate` e clonar nós no Studio.

## Origem

Confira as [fontes e mudanças](SOURCE.md) e a [licença](LICENSE.txt). A bancada é uma proposta, não foi executada na Godot ou no Roblox Studio.
