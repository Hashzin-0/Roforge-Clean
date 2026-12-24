# Tirar o eco não deve interromper toda a rota de som

Numa experiência de exploração, a equipe experimenta eco apenas no canal de um efeito. Ao comparar o resultado com o som seco, o trecho em volta precisa continuar ligado. A documentação da classe InsertChain distingue as ligações externas da sequência de efeitos interna: ao mudar o que está dentro, a rota anterior à entrada e a que sai do último ponto continuam sendo as mesmas. Uma cadeia vazia é prevista como passagem direta, não como um corte de áudio.

A ordem dos efeitos e a responsabilidade sobre suas instâncias são duas perguntas. A documentação diferencia tirar de uma cadeia e devolver a instância sem destruí-la, de destruir a cadeia e encerrar os efeitos que ela ainda possui. Se o interesse é comparar um efeito fora da sequência, não trate destruição como se fosse pausa reversível.

Para revisar, escute primeiro uma rota sem efeitos, depois com um efeito e depois com ele retirado. O material original deve continuar chegando à saída durante a comparação, mesmo que a aparência sonora mude. Registre em que etapa a rota para se houver silêncio. A nota descreve apenas reprodução de áudio de jogo; não pede acesso a microfone ou gravação.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Juriaan G. e colaboradores de Orchestra**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 34dd063b1](https://github.com/JuriaanGregor/Orchestra/blob/34dd063b154f381dd302689275950a476d38a675/src/Orchestra/Components/InsertChain.luau); seções de referência: Comentário de InsertChain / entrada, saída e ciclo de vida; Add; SetInserts; Remove. [Licença da fonte e desta edição: MIT](https://github.com/JuriaanGregor/Orchestra/blob/34dd063b154f381dd302689275950a476d38a675/LICENSE). Cópia integral no arquivo `LICENCA-MIT.txt`.

[[00 Start Here/Home|Índice da coleção]]
