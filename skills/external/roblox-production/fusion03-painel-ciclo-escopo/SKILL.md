---
name: fusion03-painel-ciclo-escopo
description: "Evite listeners duplicados, descarte prematuro de estados e callbacks atrasados ao reabrir mapas e painéis em Fusion 0.3 no Roblox."
---

# Desmontar painéis reabertos com escopos Fusion

## Quando usar

Um menu de viagem abre normalmente a primeira vez, mas a terceira abertura mostra marcadores em dobro, recebe atualização de uma tela fechada ou perde a seleção compartilhada. Use este roteiro se a interface já usa Fusion 0.3. O objetivo é separar o que dura uma sessão do que dura uma abertura.

## Mapeie os donos antes de corrigir

| Dono | Exemplos | Término |
| --- | --- | --- |
| Sessão local da interface | contexto visual, seleção compartilhada, serviço de apresentação | desmontagem do HUD ou troca de contexto que o possui |
| Abertura do painel | widgets, observadores, vínculos exclusivos daquela abertura | botão voltar, troca de rota ou fim da sessão |
| Operação assíncrona | orçamento, ícone ou lista ainda carregando | resultado aceito, cancelamento ou descarte por geração antiga |

1. Use `innerScope` quando a abertura deve morrer junto com o escopo da sessão. Use `deriveScope` apenas quando a posse e descarte independentes forem deliberados. Declare estados de vida longa antes dos consumidores de vida curta: `doCleanup` percorre a lista em ordem inversa.
2. Ao fechar, invalide a chave da abertura antes de descartar seu subescopo; limpe a referência mantida pelo painel. Acrescente ao escopo só conexões e recursos de sua propriedade. Se um estado é do HUD, um painel não deve destruí-lo.
3. Compare a geração da solicitação com a geração ainda ativa no ponto de aplicar respostas atrasadas. Scope reciclado não é identificador, e destruir uma árvore visual não cancela por si só toda operação em espera.
4. Se não sabe quem criou uma conexão, peça evidência de propriedade antes de adicionar uma segunda rotina de descarte. Reutilize o mecanismo existente.

## Caso de verificação proposto

Abra o mapa, inicie uma consulta de marcadores com resposta controlada, feche e reabra. Entregue a resposta antiga depois da nova. Aceite se apenas a nova abertura aplicar marcadores; se o número de observadores voltar ao basal após fechar; e se a seleção do HUD sobreviver. Repita a desmontagem da sessão com o painel ainda aberto para verificar a cadeia de posse.

## Origem

Guia documental para projetos que já usam Fusion 0.3. Veja [fontes e mudanças](SOURCE.md) e a [licença MIT](LICENSE.txt). A verificação descrita é proposta, sem instalação, script executável ou sessão de Studio embutida.
