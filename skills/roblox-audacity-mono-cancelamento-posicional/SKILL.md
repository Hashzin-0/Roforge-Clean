---
name: roblox-audacity-mono-cancelamento-posicional
description: Diagnose esquerdo/direito que se cancelam ao converter um efeito estéreo no Audacity e valide um mono intencional no AudioEmitter de Roblox Studio.
license: MIT
---

# Audacity → Roblox: corrigir um efeito posicional que some em mono

Use quando um som pontual, como o clique de uma alavanca ou a pancada de uma porta, perder o ataque ao virar mono antes de ser colocado no mundo Roblox. Esta rotina cobre a qualidade do arquivo, não a costura de loops, mixagem de música, filtros, oclusão nem uma exigência geral de que os assets da plataforma sejam mono. Preserve em estéreo as entregas com perspectiva que o design realmente usa.

## 1. Congele um trecho que prove o problema

1. Abra a gravação autorizada no Audacity, mantenha o original e selecione só a cópia de trabalho da faixa estéreo. Anote início, fim e a função perceptiva do ataque. Escolha um evento claramente identificável, sem música ou outras faixas ativadas para comparação.
2. Na cópia A, use **Tracks → Mix → Mix Stereo Down to Mono**. Ouça à mesma regulagem de monitor e inspecione o ataque. Não normalize a evidência antes de registrar o resultado: normalizar não recria um ataque cancelado.
3. Na cópia B, use **Split Stereo to Mono** e ouça cada canal isoladamente com ganho e pan comparáveis. Inspecione os dois canais no mesmo instante. A coincidência de um pico positivo com outro negativo só sugere cancelamento quando se repete num trecho; um único pico não prova que todo o arquivo está invertido.

Caso de controle numérico, sem arquivo externo: para amostras coincidentes L = +0,4 e R = −0,4, a média é 0; para L = +0,4 e R = +0,4, a média continua +0,4. O primeiro caso distingue oposição entre canais de um simples volume baixo.

## 2. Escolha o que vai ser ouvido de um ponto no mapa

- Se um único canal preserva o ataque e o timbre, use esse canal como fonte mono intencional. Anote qual. Se ambos contêm partes diferentes indispensáveis, peça a faixa original/central ou faça uma nova gravação. Não inverta o canal inteiro com base em um exemplo isolado.
- Reescute ataque, cauda e ruído de fundo. Guarde o master estéreo e exporte apenas o resultado escolhido em WAV ou FLAC, um canal, respeitando os requisitos atuais de importação do Roblox. Não mande a faixa de comparação nem os canais originais como duas versões do mesmo efeito para o catálogo.

## 3. Separe defeito do arquivo de defeito do mundo 3D

Em um place de teste autorizado, use dois assets de comparação apenas se já disponíveis para o projeto: o mono diagnóstico e a correção. Toque-os em sequência com o mesmo `AudioPlayer`, no mesmo `Wire` para o mesmo `AudioEmitter`. Mantenha a posição do ouvinte, o ganho, a curva de distância e os demais efeitos iguais. Confirme que o projeto tem acesso ao áudio e que a saída do cliente está funcionando. Se o ataque já faltava no arquivo local, a causa antecede o emissor; se o arquivo local está íntegro e ambos somem no Studio, investigue acesso e ligação da cena antes de reeditar ou aumentar volume.

**Aceite:** mesmo incidente de teste, ataque reconhecível no arquivo mono e no emissor sem compensação de ganho usada para esconder perda; informe canal/versão, ponto de escuta, resultado local e resultado em Studio separadamente. Se não rodou o Studio, marque esta última etapa como pendente.
