---
name: creatordocs-r15-revisor-sequencia-canais-nativos
description: "Audita classe e cobertura de juntas do avatar, transformações, duração, prioridade e limites da validação estática."
---

# Revisor estático de KeyframeSequence R15

Entrada mínima: XML .rbxmx ou sequência fornecida, nome do rig de destino, finalidade, documentação dos eventos e status de publicação. Não execute o XML, não carregue plugins, não publique, não tente obter anims privados e não declare qualidade visual a partir de nomes.

1. Verifique a classe KeyframeSequence, tempos finitos e crescentes, duração, prioridade e repetição. Uma folha FBX, nome de fonte ou Id público não prova que a sequência é editável ou que pode ser redistribuída.
2. Confira HumanoidRootPart > LowerTorso > UpperTorso como tronco; então compare os descendentes pelo nome da parte e seu pai: a pose LowerTorso controla a junta Root, mas não é chamada Root. Omissão de um ramo é cobertura parcial, não autorização para renomear um mapa R6. Liste canais alterados e ancestrais neutros separadamente.
3. Confira matrizes de rotação finitas e ortonormais, translação de raiz declarada e KeyframeMarkers claramente nomeados no tempo. Marcadores são intenções, não detecção física. Identifique dados de contatos não resolvidos, clipping, proporções e poses não observadas como pendências de ensaio.
4. Resultado: **válido estaticamente**, **revisão necessária** ou **fora de escopo**, com evidência, fonte/licença, grau de cobertura R15 e próximo teste. Não marque “funcionando no Studio” até haver ensaio real no rig alvo autorizado.
