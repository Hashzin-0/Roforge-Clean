# Isolar a camada do defeito

Comece pelo sintoma e tente refutar a primeira hipótese. Uma falha de modelo não é automaticamente “bug de export”. Dê nomes às versões, registre por captura ou tabela e mantenha um controle A que o candidato B precisa superar em uma métrica concreta.

| Sintoma | Controle inicial | Próxima camada se persistir |
|---|---|---|
| Canto não se encontra, mas a forma parece certa | mesma unidade/grade, dois pontos de encaixe | pivô e ordem de transformação |
| Mancha triangular muda com a luz | mesma câmera e textura neutra | triangulação ou normais, um controle por vez |
| Detalhe some ao olhar de dentro | dobrar a vista ou comparar orientação das faces | intenção de peça sólida versus placa dupla |
| Padrão quadriculado fica retangular | medidas por eixo, imagem e UV anotadas | normalização de ilha ou escala da textura |
| Colisão bloqueia um vão visível | andar pela mesma abertura no lugar de teste | representação simplificada e pontos de contato |

### Três níveis de evidência

- **Desconhecido:** não há export, outro ambiente ou pareamento da câmera. Peça a evidência ausente.
- **Reproduzido offline:** um problema foi observado em leitura de malha, reimportação ou cena Blender. Não o chame de defeito do Studio.
- **Observado no Studio:** a revisão verificou o cenário e documentou versão e configuração usadas. Não generalize para jogos, aparelhos ou iluminação diferentes.

Escolha o menor teste reversível que produz diferença entre hipóteses. Corrigir textura, UV, escala e colisão na mesma tentativa cria uma resposta útil visualmente, mas sem evidência do fator que resolveu.

Referências: [especificações de malha](https://create.roblox.com/docs/art/modeling/specifications), [MeshPart](https://create.roblox.com/docs/reference/engine/classes/MeshPart).

Próximo: [[02 Diagnóstico controlado/Cena de prova reproduzível]].
