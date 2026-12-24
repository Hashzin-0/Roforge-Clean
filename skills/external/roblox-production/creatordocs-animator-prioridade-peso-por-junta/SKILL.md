---
name: creatordocs-animator-prioridade-peso-por-junta
description: "Localize as juntas disputadas entre um gesto e a locomoção; diferencie prioridade integral de mistura proporcional com pesos concorrentes."
---

# Manter a caminhada enquanto o personagem acena

Ao acenar durante a caminhada, o personagem fica com os joelhos travados. Antes de elevar toda a animação para Action4, faça um mapa das juntas que cada clipe realmente anima.

**Material.** Use um rig de teste e dois clipes próprios compatíveis no **mesmo Animator**: caminhada que anime o joelho e o ombro direito em Movement; gesto que anime inicialmente só o ombro em Action. Trabalhe numa cópia do projeto com prévia de reprodução simultânea e controle de peso já disponíveis. A ficha não instala controladores nem fornece um player. Compare poses no mesmo instante, após os fades estabilizarem.

1. Registre a pose de cada clipe isolado. Na linha de tempo do gesto confirme que a perna não tem chaves; uma chave da perna desenhando a pose neutra ainda é contribuição, não ausência de dados. Registre quais juntas estão nos dois clipes.
2. Reproduza ambos com peso 1. No **ombro direito** disputado, Action já consome todo o peso da junta e Movement não participa. No joelho sem canal do gesto, Movement continua disponível. Compare com as poses de referência. Se o corpo todo travar, confira primeiro as juntas gravadas no gesto e se os dois testes usaram o mesmo rig, antes de trocar prioridades.
3. Controle negativo: salve uma cópia do gesto e grave nela uma chave estática no joelho. Repita: a perna agora pode ser dominada por Action. Volte ao original ou remova toda a faixa indesejada na cópia; não grave mais uma chave neutra como “correção”. Não altere o clipe de caminhada para compensar.
4. Teste diferente: dois gestos com a **mesma** prioridade animando o mesmo ombro, pesos estabilizados 0,75 e 0,25. A proporção entre contribuições é **3:1**, não vitória automática do clipe iniciado por último. Com pesos 1 e 1 no mesmo nível, o par é normalizado para partes iguais. Não deduza daí um ângulo final exato ou confunda o valor numérico de Core (1000) com a prioridade mais alta: Core é a mais baixa.
5. Entregue uma tabela com junta, clipes que a animam, prioridades, pesos efetivos e resultado observado. Se o problema só ocorre durante a transição, repita medindo separadamente durante o fade e depois dele, em vez de atribuir a mudança à ordem de início.
