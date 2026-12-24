# A criatura continua legível quando dobra asas e cauda?

Para o exercício, imagine um pequeno dragão anfíbio original que observa o cenário sobre uma rocha. Comece com massas neutras e sem textura: tronco baixo, cabeça larga, asa com duas dobras por lado e cauda curta. Use o comprimento do tronco em repouso como unidade interna da ficha e compare as capturas sempre da mesma escala: de lado para diferenciar cabeça e peito, de frente para ver o intervalo entre as asas e de cima para ver se a cauda invade a forma da asa. A pose dobrada precisa ser legível sem material, luz ou som.


Separe a junta que move a forma da região da pele que deforma ao redor dela. No modelador, delimite os pesos da membrana perto do ombro e da dobra; na placa rígida da cabeça, preserve o movimento solidário à cabeça sem herdar uma influência do outro lado. No Studio, a malha importada carrega o skinning e o esqueleto aparece em instâncias Bone. No Editor de Animação, o ensaio de só uma asa ajuda a identificar vértices que parecem seguir o osso errado. Se o osso mexer e a membrana não acompanhar, antes de corrigir um quadro no Studio verifique a relação entre o nome do osso e o grupo de vértices no arquivo-fonte.


Compare repouso, asa aberta até o limite do seu design e cauda virada com um só lado alterado. Na ficha de revisão, marque onde o ombro apresenta uma fenda, onde a pele se sobrepõe e onde o detalhe rígido deforma indevidamente. Não exija que esta criatura siga uma hierarquia de avatar para ganhar movimento no jogo: defina o esqueleto do papel que o modelo cumpre. A criatura descrita é exemplo autoral sem referência a personagens de terceiros; nenhum modelo acompanha o texto.

## Origem e licença desta nota

Síntese editorial em português, adaptada por Roforge a partir de **Roblox Creator Documentation Contributors**. Não é transcrição nem tradução integral. Os exemplos de revisão são do Roforge, não um teste executado pelos autores. [Documento-fonte na revisão 09adc49c0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/content/en-us/art/modeling/rigging.md); seções de referência: Rigs and bones; Types of rigs. [Licença da fonte e desta edição: CC-BY-4.0](https://github.com/Roblox/creator-docs/blob/09adc49c00d9de4b6f04a8fd1a7a327f57435b70/LICENSE). Cópia integral no arquivo `LICENCA-CC-BY-4.0.txt`.

[[00 Start Here/Home|Índice da coleção]]

Próxima leitura: [[02 Rig e clipe separados/diagnostico-sem-humanoid|A silhueta está errada ou o clipe está no rig incorreto?]].
