---
name: creatordocs-curve-editor-comparacao-clipes
description: "Preserve o clipe fonte e isole mudanças de interpolação antes de trocar a representação de rotação."
---

# Comparação de clipes no Editor de Curvas

Use ao ajustar um clipe próprio no Editor de Curvas. O procedimento preserva um clipe original e evita atribuir uma torção à malha quando ela aparece apenas entre chaves.

1. Duplique o clipe e congele a primeira cópia como referência. Anote tipo de rotação, rig, escala de tempo, taxa de captura e articulações críticas. Faça as comparações no mesmo rig e sem outros clipes ou IK ativos.
2. Antes de abrir o Editor de Curvas, confira a preferência de tipo de rotação. A conversão de KeyframeSequence para CurveAnimation pode preservar quaternions quando esse modo é escolhido. Se fizer um teste Euler, use outra cópia e não conte com converter suas trilhas de volta. Não altere a ordem Euler de várias cópias simultaneamente.
3. Crie uma tabela com poses nas chaves e em 25%, 50% e 75% do intervalo que apresenta divergência. Compare a orientação observada do membro, não a diferença bruta entre números dos eixos. Chaves iguais com rotações diferentes no meio indicam interpolação; chaves já divergentes indicam que é preciso revisar as configurações ou a edição antes de mexer nas tangentes.
4. Mude apenas a tangente ou o modo de interpolação do canal necessário. Repita os pontos de amostra e compare começo/fim se o clipe repete. Não publique a versão de teste automaticamente; CurveAnimation é um clipe que necessita publicação autorizada para uso normal pelo jogo.

Fixture proposta: clipe com uma rotação combinada de ombro, dois keyframes a 0,5 s de distância e deslocamento de raiz desativado nas comparações. Capturas no mesmo quadro e labels de transformação formam a evidência. Se só o meio da conversão Euler divergir, preserve o clipe fonte e compare a cópia quaternion antes de aprovar. Se um clipe externo não tem direitos confirmados, não o redistribua.
