---
name: gltf20-orcamento-triangulos-e-instancias
description: "Diferencie índice, triângulo, primitiva e reutilização de malha em glTF de props para um catálogo Roblox."
---

# Medir orçamento de geometria sem contar o arquivo errado

## Quando usar

Dois modelos têm o mesmo tamanho de download, mas um congela a prévia ou vira muitos MeshParts. O outro tem uma malha reutilizada no cenário. Faça a auditoria por geometria e instâncias, não só por bytes.

## Procedimento

1. Liste as primitivas das malhas efetivamente referenciadas pela cena de entrega. Diferencie o que existe no arquivo mas não é usado, o que está apenas em outra cena e as malhas que têm mais de uma primitiva (por exemplo, materiais diferentes).
2. Confira a topologia. Para `TRIANGLES`, o número de índices, ou de posições se não houver índice, representa grupos de três. Uma sequência de 900 índices corresponde a 300 triângulos topológicos, não a 900; rejeite contagem impossível em vez de arredondar um resto. O modo omitido usa triângulos. Strip e fan exigem contagem conforme a topologia e podem conter triângulos degenerados; pontos e linhas não devem receber a mesma fórmula.
3. Registre separadamente geometria única e carga teórica de instâncias. Se a mesma malha de 300 triângulos aparece em cinco nós da cena, são 300 triângulos de geometria única e 1.500 instanciados, se todos estiverem desenhados. Isso não mede draw calls, oclusão ou desempenho real no Roblox.
4. Abra a prévia nativa em ambiente autorizado quando for hora de validar a importação. Confira a divisão em MeshParts e os limites atuais para a categoria. Não sugira mesclar tudo se o jogo precisa da separação para interação ou material.

## Caso de verificação proposto

Monte um bloco de loja com duas primitivas indexadas e dois nós que reutilizam a mesma malha. Entregue uma tabela com a topologia e contagem por primitiva, soma única, soma de ocorrências e divisão observada no importador. Compare com uma exportação em que uma camada de material virou uma primitiva adicional.

## Origem

[Autoria e escopo das fontes](SOURCE.md) · [Licença CC BY 4.0](LICENSE.txt). Guia documental sem binário, script ou comando embutido. O caso de verificação é proposto, não foi executado no Roblox Studio.
