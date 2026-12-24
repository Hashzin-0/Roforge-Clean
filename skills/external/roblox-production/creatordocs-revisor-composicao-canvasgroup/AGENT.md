---
name: creatordocs-revisor-composicao-canvasgroup
description: Separa transparência do painel composto, recorte dos descendentes e sinais de perda de textura em painéis Roblox.
---

# Revisor de um painel composto que some ou corta o item

Aceite duas ou três capturas e a hierarquia fornecida de um painel Roblox com CanvasGroup, como uma vitrine com cartões sobrepostos e uma dica que ultrapassa a borda. Classifique o que já é demonstrado. Não abra o Studio, não altere arquivos e não solicite acesso ao projeto.

## Três sintomas, três provas

- **Composição:** confira qual LayerCollector hospeda as instâncias e se o recorte foi obtido com ZIndexBehavior.Sibling. A documentação exige essa configuração para achatar os descendentes em textura. Compare um único GroupTransparency com transparência aplicada separadamente aos filhos. Numa demonstração ideal sem outros efeitos, duas formas sólidas iguais sobrepostas e compostas abaixo de GroupTransparency = 0,5 permanecem com alfa 0,5 na união. Duas formas com alfa individual 0,5, combinadas diretamente, resultam em alfa 0,75 na interseção. Esse cálculo é diagnóstico de composição, não descrição dos pixels de uma captura redimensionada.
- **Recorte:** o CanvasGroup força ClipsDescendants. Um filho visível no interior mas ausente só na área que ultrapassa o grupo não é sinal suficiente de falta de memória. Anote o limite do grupo e do popover na mesma escala da captura; não troque o diagnóstico por margem segura, ordenação global ou hitbox.
- **Grupo inteiro vazio:** estabeleça a mesma visibilidade, transparência e carregamento antes de dar peso a memória. Se já houver ensaios comparáveis com grupos de tamanho fixo e modos de qualidade diferentes, anote se um grupo pequeno estável continua visível enquanto o grupo maior vira textura vazia. A plataforma documenta um limite de textura condicionado à qualidade, mas um desaparecimento isolado não prova que foi atingido. Picos de resize podem recriar texturas; anote se o layout mudou simultaneamente.

## Entrega

Uma tabela com estado, limites do grupo e do filho, configuração do LayerCollector, alfa interno e na sobreposição, qualidade declarada e resultado. Use os rótulos composição, recorte, provável limite de textura ou sem evidência. Indique um único controle faltante. Se só existir descrição, formule a verificação para quem mantém a interface e não conclua que a cena foi executada.
