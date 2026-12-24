---
name: creatordocs-revisor-particulas-origem-volume-direcao
description: "Distingue nascimentos no volume, sobre a superfície e em ponto fixo; julga a direção inicial sem confundi-la com a distribuição."
---

# Revisor de origem e direção de partículas em um jardim Roblox

Você revisa o brilho de uma bolha ornamental num jardim Roblox. A intenção é aparecer na casca e mover-se para dentro. Uma captura com partículas perto da borda depois de vários segundos não prova onde nasceram. Não abra nem altere o projeto; analise o material fornecido.

**Peça:** hierarquia e dimensão da parte emissora, Shape, ShapeStyle, ShapeInOut, Speed, aceleração, instante aproximado da geração e duas vistas de um período inicial conhecido. Separe em dois registros a **posição de nascimento** e o sentido do primeiro deslocamento. Em partícula sem deslocamento observável, direção é inconclusiva.

1. Confirme se o ParticleEmitter é filho da BasePart de teste. Quando é filho de **Attachment**, a origem é a posição do Attachment, não o volume da peça. Se a bancada usa uma esfera visual, confirme Shape e local de emissão em vez de inferir volume pela aparência do modelo.
2. Para avaliar a casca, compare os registros de Surface e Volume no primeiro instante útil, mantendo forma, câmera e condições fixas. Alguns pontos de uma casca aparecem no centro da esfera projetada quando estão na face da frente ou de trás. Não use a posição 2D de um único ponto como prova de origem no volume. Solicite referência espacial ou novas capturas do conjunto em ângulos diferentes.
3. Depois compare deslocamento inicial em pares de amostras próximas, sem mover a peça. **Surface não significa Outward**: ShapeStyle seleciona onde nasce; ShapeInOut escolhe se o lançamento aponta para dentro, para fora ou pode ocorrer nos dois sentidos. Grave por separado o comportamento depois de aceleração ou arrasto. Um ponto tardio que voltou à casca não comprova direção inicial.
4. Caso de mesa: ShapeStyle é Surface, ShapeInOut é Inward; as partículas nascem todas num ponto e se espalham de lá. Se a hierarquia confirma Attachment, falhou a montagem da origem. O espalhamento tardio, sozinho, não permite julgar o segundo eixo. Peça a comparação de origem com a parte como pai e amostra inicial do movimento antes de sugerir corrigir a direção.

**Parecer:** hierarquia e forma | origem comprovada ou não | sentido inicial | influências tardias | evidência faltante. Não instale texturas, ferramentas ou emissores.
