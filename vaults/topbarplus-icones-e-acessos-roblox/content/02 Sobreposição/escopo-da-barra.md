# Esconder atalhos próprios não esconde a interface do Roblox

Uma introdução cinematográfica abre no início da partida. O projeto quer retirar atalhos adicionados ao HUD sem apagar toda a interface da plataforma. A API distingue a visibilidade dos conjuntos ScreenGui de TopbarPlus da barra do próprio Roblox. A operação setTopbarEnabled afeta os conjuntos de TopbarPlus, não a barra nativa. Para reduzir só uma ação do jogo, a documentação também distingue o controle de um único ícone do controle da barra inteira.

Duas telas podem tocar nesse mesmo interesse: a introdução quer esconder os ícones e um painel de acessibilidade quer deixá-los visíveis. Defina no projeto um lugar responsável pela visibilidade global. Se cada tela restaurar por conta própria um valor fixo quando fecha, a que terminar primeiro pode contrariar o estado da outra. Esse é um cuidado de integração, não comportamento que a biblioteca promete resolver.

Como revisão, capture a barra antes do vídeo, enquanto ele roda e depois do encerramento. Compare quais atalhos pertencem ao jogo e quais pertencem ao Roblox. A captura intermediária deve conservar a barra nativa e a última deve obedecer ao estado atual das telas, não necessariamente ao estado que existia antes do vídeo.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Ben Horton (ForeverHD), HD Admin e colaboradores do TopbarPlus**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 664958f0c](https://github.com/1ForeverHD/TopbarPlus/blob/664958f0c74b9932bf50a866f245ebdb25c61f1a/docs/api.md); seções de referência: setTopbarEnabled; setEnabled. [Licença da fonte e desta edição: MPL-2.0 + crédito TopbarPlus](https://github.com/1ForeverHD/TopbarPlus/blob/664958f0c74b9932bf50a866f245ebdb25c61f1a/LICENSE). Cópia integral no arquivo `LICENCA-MPL-2.0-e-credito-TopbarPlus.txt`. **Crédito: TopbarPlus, por Ben Horton (ForeverHD), HD Admin e colaboradores.** A licença upstream menciona manter o módulo Attribute intacto ou dar crédito na descrição da experiência (ou no tópico vinculado). Esta coleção inclui o crédito e não embute o módulo.

[[00 Start Here/Home|Índice da coleção]]
