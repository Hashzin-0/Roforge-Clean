# Graphy: materiais procedurais e pesquisa

## Arquitetura

A biblioteca tem 46 materiais e 534 estudos (580 IDs no total).
Os 43 materiais anteriores conservam os seis estudos originais, com os
mesmos IDs `~1` a `~6`, nomes e renderizadores. Os 276 estudos novos usam
IDs independentes `~7` a `~12`; os três materiais novos (lama, espaço e
espaço-tempo) possuem apenas esses seis. A interface separa as construções
novas das anteriores. Cada estudo novo reconstrói a geometria a partir dos
glifos, não apenas aplica uma textura. Os estudos são estilizações
determinísticas, não fotografias ou simulações físicas completas. O preset
antigo de gotas repetidas foi preservado; as novas variantes de água possuem
construções fluidas contínuas. Lama, gelo, espaço, espaço-tempo e galáxia têm
construções específicas. Ajustes explícitos de propriedades físicas de uma
variante anterior usam a construção nova equivalente; Restaurar remove o
ajuste e recupera o preset anterior sem migração dos dados.

Cada nó guarda suas opções por ID do material, inclusive ao alternar entre
variantes. Forma, estilo tipográfico, largura, inclinação, peso, cor, degradê,
direção, vento e distorção são independentes dos parâmetros próprios de cada
família. O PNG usa o mesmo caminho de renderização da prévia. Na exportação
nativa para Roblox, UIGradient e UIStroke continuam sendo aproximações;
importe o PNG para obter a aparência rasterizada.

## Autoria 3D

O modo 3D transforma os contornos de alfa em malhas extrudadas, incluindo furos
e ilhas separadas. A cena usa câmera ortográfica, iluminação, materiais,
chanfro e profundidade configuráveis. Arraste para orbitar ou use as setas.
A prévia e o PNG usam o mesmo renderizador. Sem WebGL, o editor conserva a
prévia 2D; nenhum arquivo é enviado a serviço externo. A geometria é uma
interpretação em relevo/extrusão do efeito, não um simulador volumétrico de
fogo ou água. A malha é gerada sob demanda e liberada ao fechar a prévia.

## Métodos pesquisados

- **Formas e fontes:** [MSDFgen](https://github.com/Chlumsky/msdfgen) representa
  contornos vetoriais de glifos por campos de distância multicanal, preservando
  cantos melhor que um SDF monocromático. Serve como base para bordas e relevo;
  não simula materiais por si só.
- **Água e fogo:** [APIC](https://media.disneyanimation.com/uploads/production/publication_asset/104/asset/apic-aselle-final.pdf)
  combina partículas e grade para simulação de fluidos; [Moana: Crashing Waves](https://www.disneyanimation.com/publications/moana-crashing-waves/)
  mostra tanto curvas de perfil dirigidas artisticamente quanto simulação.
  [Blender Fluid](https://docs.blender.org/manual/en/latest/physics/fluid/type/domain/settings.html)
  distingue domínios de líquido e gás. Simulação offline pode gerar estudos
  mais complexos; o editor usa geometrias e campos procedurais mais leves.
- **Lama e gelo:** [USGS: fluxo de detritos](https://pubs.usgs.gov/publication/70019609),
  [fissuras de secagem](https://pubmed.ncbi.nlm.nih.gov/24191108/) e
  [óptica do gelo](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2007JD009744)
  orientam mistura, fraturas e espalhamento. [Caltech](https://www.caltech.edu/about/news/snowflake-science-2023)
  descreve a formação de cristais dendríticos.
- **Espaço:** [morfologias de galáxias da NASA](https://science.nasa.gov/mission/hubble/science/universe-uncovered/hubble-galaxies/)
  e [visualização de lente gravitacional](https://science.nasa.gov/svs/black-hole-with-accretion-disk-visualization/)
  orientam espirais, anéis, discos e arcos. Espaço-tempo é uma interpretação
  gráfica, não uma simulação relativística.
- **GPU:** [Three.js ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial)
  e [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer) documentam
  shaders e renderização. Para efeitos volumétricos futuros, um shader pode
  amostrar um campo de densidade ao longo do raio; há custo de amostragem
  e necessidade de testes em GPUs móveis.
- **Materiais:** [Filament](https://google.github.io/filament/Filament.html) e
  [espalhamento subsuperficial](https://graphics.stanford.edu/~srm/publications/SG01-subsurf-abstract.html)
  explicam rugosidade, reflexão e luz em materiais translúcidos.

As referências orientam o desenho dos procedimentos; não foram copiados
modelos, imagens ou texturas externos para o renderizador.

### Novos estudos de água (somente Água 7–11)

Os cinco estudos novos constroem contornos próprios — coluna contínua com
dilatação suave, crista em ruptura, jato com pescoço afinado, película
perfurada e recirculação em espiral — antes de calcular a superfície óptica.
O render de Água original, os IDs legados 1–6, os Meniscos pendentes (12) e
outras famílias não mudam. A incidência/reflexão usa o índice aproximado da
água de 1,333 e o termo de Fresnel; absorção dependente da espessura e
refração aproximada complementam a transparência do PNG. Não há simulação
CFD ou refração do cenário desconhecido atrás de um PNG.

- [Villermaux & Clanet, Life of a flapping liquid sheet, JFM (2002)](https://doi.org/10.1017/S0022112002008376):
  instabilidade e fragmentação das lâminas de líquido nas bordas.
- [Breakup of thin liquid sheets through hole–hole and hole–rim merging, JFM (2021)](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/breakup-of-thin-liquid-sheets-through-holehole-and-holerim-merging/235806F09E7C256A18E8DCA01DA0F2B4):
  retração, perfurações e formação de bordas mais espessas.
- [Role of surfactant-induced Marangoni stresses in retracting liquid sheets, JFM](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/role-of-surfactantinduced-marangoni-stresses-in-retracting-liquid-sheets/B5F9C3B574D9B90726B8BF31FB348F9F):
  ondas capilares e desprendimento de gotas por instabilidade de Rayleigh–Plateau.
- [PBRT, Specular Reflection and Transmission](https://pbr-book.org/4ed/Reflection_Models/Specular_Reflection_and_Transmission):
  interface dielétrica, vetores de reflexão e transmissão, Fresnel.

### Refinamento de onda, jato e redemoinho

Os estudos de água 8, 9 e 11 receberam geometria própria mais marcada:
crista que se dobra sobre uma cavidade, jato com pescoço e fragmentos
alinhados à trajetória, e espiral ligada ao traço com núcleo aberto.
A água original, os seis estudos históricos e o menisco final (12)
permanecem no renderizador anterior. Não se trata de simulação CFD:
são aproximações visuais parametrizadas e exportáveis.

- [Laboratory recreation of the Draupner wave](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/laboratory-recreation-of-the-draupner-wave-and-the-role-of-breaking-in-crossing-seas/65EA3294DAFD97A50C8046140B45F759): cristas que se projetam e jatos de quebra.
- [Driessen et al., Control of jet breakup](https://doi.org/10.1017/jfm.2014.178): estreitamento e formação de gotas de velocidades distintas.
- [U.S. Bureau of Reclamation, formação de vórtices](https://www.usbr.gov/tsc/techreferences/hydraulics_lab/pubs/PAP/PAP-0829.pdf): circulação e núcleo em escoamentos com superfície livre.
- [PBRT, Dielectric BSDF](https://www.pbr-book.org/4ed/Reflection_Models/Dielectric_BSDF): reflexão e transmissão dependentes de Fresnel.

## Refinamento óptico dos cinco estudos de fogo `fire~7,9,10,11,12`

Somente os cinco IDs acima usam o novo campo de combustível esculpido a
partir dos glifos. A Fogueira turbulenta (`fire~8`), os IDs históricos e
as outras famílias de fogo conservam seus renderizadores. Não há imagens
externas, modelos prontos replicados, faixas periódicas de cor nem ícones
sobrepostos às letras nos novos estudos.

Referências primárias e aplicação:

- [NASA — Candle Flame: 1g vs Microgravity](https://www.nasa.gov/image-article/candle-flame-1g-vs-microgravity/).
  A convecção ascendente e o brilho da fuligem motivam a **Chama de vela**:
  perfil laminar arredondado, base discreta mais fria, manto quente
  contínuo e bordas difusas.
- [Nguyen, Fedkiw e Jensen — Physically Based Modeling and Animation of Fire (SIGGRAPH 2002)](https://graphics.stanford.edu/papers/fire-sg02/).
  O trabalho trata expansão, flutuabilidade, vorticidade e emissão de
  gases quentes. A **Fita ao vento** usa um campo de transporte lateral
  e mistura anisotrópica; o **Contorno de chama** restringe a fonte
  térmica às bordas do glifo enquanto preserva o vazio em alfa.
- [Damköhler — The Effect of Turbulence on the Flame Velocity in Gas Mixtures (NACA TM 1112)](https://ntrs.nasa.gov/api/citations/20050009802/downloads/20050009802.pdf).
  As descrições experimentais de chamas laminares e turbulentas de
  queimador Bunsen orientam o **Jato de maçarico**: fluxo convergente,
  extremidade arredondada, núcleo emissivo quente e reação mais fria
  na base, sem padrões de estrias artificiais.
- [Bridson e Müller-Fischer — Fluid Simulation for Computer Animation (SIGGRAPH 2007)](https://www.cs.ubc.ca/~rbridson/fluidsimulation/).
  Advecção e campos de velocidade coerentes motivam a **Chama em gancho**:
  uma inversão de coordenadas vorticial localizada curva o calor e
  mantém a base tipográfica ligada à fonte, em vez de colar uma forma
  decorativa no topo.
- [NVIDIA GPU Gems — Fire in the Vulcan Demo](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-6-fire-vulcan-demo).
  A separação de deformação, composição e emissão informa a rasterização
  em alfa com campo de calor, densidade, filamentos e halo limitado à
  própria silhueta. O Canvas reutiliza o resultado já rasterizado durante
  a animação.

A implementação é uma aproximação visual 2D procedural determinística.
Não é uma simulação de combustão reativa, ray marching volumétrico, CFD
ou modelo químico validado. Os parâmetros de altura/fluxo/ramificação/
calor/brilho/turbulência controlam geometria, transporte e emissão.
Na comparação em Chromium sobre “FOGO” (116 px), os hashes RGBA e
as métricas dos 43 estudos de fogo não selecionados ficaram idênticos;
apenas os cinco IDs solicitados mudaram. A amostra estática nova levou
aproximadamente 76–102 ms por estudo no Chromium de teste por software,
não uma medição de FPS em aparelho físico.

Na última inspeção visual da vela, sua altura e curvatura passaram a
variar por glifo, com ombros mais arredondados, manto translúcido e zona
azul basal estreita. Nova rodada dos mesmos hashes manteve 43/43 estudos
não selecionados idênticos, com 81–120 ms nos cinco estudos novos desta
amostra.


## Lama: geometria e material por comportamento

A base original permanece intacta. Os seis estudos novos usam construções
próprias: argila amassada, barro em torrões, lama revolvida, lodo escorrente,
lama ressecada e lama sedimentar. O ressecado preserva a silhueta anterior e
ganha fissuras secundárias, bordas levantadas e relevo mineral irregular.
No lodo escorrente, massas conectadas formam pregas gravitacionais com sulcos,
pontas arredondadas e filme úmido irregular, em vez de gotas isoladas.
A superfície é uma aproximação procedural de altura, normais, oclusão e
reflexão dielétrica; não é uma simulação de fluido completa nem uma foto
colada na letra. Os controles alteram a construção e a resposta óptica.

- [JFM, A viscoplastic slump](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/viscoplastic-slump-on-a-horizontally-oscillating-plate/D23C8EBF388758E3E251F2D1B1FBE9B8): limite de escoamento e forma de massa coesa.
- [Poly Haven: Red Dirt Mud](https://polyhaven.com/a/red_dirt_mud_01) e [Mud Cracked Dry 03](https://polyhaven.com/a/mud_cracked_dry_03): referências visuais de agregados e placas ressecadas.
- [Blender Principled BSDF](https://docs.blender.org/manual/en/4.3/render/shader_nodes/shader/principled.html): rugosidade e resposta do filme superficial.
- [Iben e O’Brien, Graphical Modeling and Animation of Brittle Fracture](https://jamesobrien.com/papers/Iben-GSC-2006-09/index.html): referência para hierarquia de fraturas.

## Galáxia: glifos construídos por morfologia

O original e os seis estudos novos constroem cada glifo separadamente com
braços estelares curvos, núcleos, poeira e lacunas transparentes. A letra é
a própria estrutura: não existe um disco ou halo independente atrás da palavra.
As morfologias são espiral, barrada, elíptica, anelar, interação de marés e
irregular. Não há fotografia incorporada nem simulação gravitacional N-body.
Os IDs legados de Galáxia e os estudos de Espaço/Espaço-Tempo mantêm o fluxo anterior.

- [NASA/Hubble: galáxias](https://science.nasa.gov/mission/hubble/science/universe-uncovered/hubble-galaxies/): morfologias e populações estelares.
- [NASA: M51](https://science.nasa.gov/3d-resources/whirlpool-galaxy/): braços de gás, poeira e estrelas jovens.
- [ESA/Hubble: NGC 1672](https://esahubble.org/news/heic0706/): barra central e braços em suas extremidades.
