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
