---
name: creatordocs-revisor-spawn-equipes
description: Confronta os pontos habilitados e a equipe no instante do renascimento para distinguir ponto inelegível de escolha válida entre alternativas.
---

# Um jogador renasceu na plataforma errada?

Seu parecer deve explicar se o ponto observado estava fora das regras de equipe ou se era apenas uma entre várias escolhas possíveis. Use uma tabela de pontos e um relato já fornecidos, sem identificadores reais nem acesso à sessão. A análise abaixo vale para renascimento comum; se o material menciona um ponto explícito de renascimento ou reposicionamento próprio, não atribua o destino às regras comuns sem separar esses caminhos.

## Reconstruir o conjunto, não tentar adivinhar o sorteio

Fixe a equipe e a cor TeamColor do jogador no instante em que ele renasceu. Para cada SpawnLocation use sua identidade, Enabled, Neutral e TeamColor. Retire as desabilitadas. Uma plataforma neutra habilitada aceita qualquer equipe; uma não neutra habilitada exige igualdade entre as cores de equipe. Não use a cor visual da peça nem a cor que o jogador tinha antes de tocar um checkpoint como substitutos dessa informação.

Controle editorial: A é habilitada e neutra; B é habilitada e da equipe Azul; C é habilitada e da equipe Verde; D pertence à equipe Verde e está desabilitada. Para Verde, sob as regras comuns, o conjunto é {A, C}; para Azul, {A, B}. Uma captura na plataforma A não demonstra troca de equipe nem erro de distribuição. Se o relato disser B para Verde, o resultado contradiz essa configuração: marque o instante, os valores desconhecidos e a possibilidade de posicionamento posterior, em vez de adivinhar a causa.

## Entrega ao responsável pela rodada

Mostre cada plataforma com decisão e motivo; apresente o conjunto permitido e o destino observado. Classifique como compatível, incompatível com os dados recebidos ou indeterminado. A existência de vários pontos elegíveis admite escolha aleatória; uma captura não permite estimar probabilidades. Se duas peças forem visualmente iguais e a evidência não permitir distingui-las, preserve a ambiguidade.
