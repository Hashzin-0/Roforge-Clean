# Graphy: estudos de materiais e referências

## Escopo e limites

Os 43 materiais anteriores permanecem acessíveis com os mesmos IDs e aparência. Cada um recebe seis estudos adicionais (258 variantes, 301 opções no total). São desenhos procedurais em Canvas 2D com iluminação e relevo 2,5D, não simulações físicas volumétricas ou modelos 3D importados. O PNG exportado tem transparência. O exportador Roblox nativo ainda usa a aproximação de cor/gradiente/contorno; para fidelidade visual, use o PNG como imagem.

Ao selecionar um efeito, o painel mostra o original e as seis variantes. A busca também encontra os nomes das variantes, ignorando acentos. Os IDs são estáveis, por exemplo `candleWax~3`; documentos existentes continuam válidos.

## Como os estudos foram construídos

- **Cera:** seis superfícies diferentes (parafina firme, derretida, cera de abelha, escorrimento cristalizado, lacre e cera perolada). A silhueta é deformada e os escorrimentos são unidos à massa; espessura, luz transmitida, rugosidade e reflexos variam. A aproximação de espalhamento depende da espessura, não de um degradê único.
- **Fogo:** campos de ruído e deformação da silhueta, plumas e vórtices com perfis de luminosidade diferentes. Não há solucionador de dinâmica de fluidos.
- **Água, sabão e fumaça:** meniscos contínuos, ondas, refração aproximada, filme fino e turbulência; as novas variantes de gotas não repetem ícones. Os presets antigos não são substituídos.
- **Metais e cristais:** reflexos de estúdio em normais locais, rugosidade, microtextura direcional, facetas e absorção dependente da espessura.
- **Terra, madeira, pedra e areia:** estratos, veios, fraturas e granulação procedurais. **Vegetação:** ramificação e distribuição de folhas/flores ligadas à silhueta do texto.
- **Ópticos e energia:** variações de reflexão, dispersão, emissão, refração aparente, filamentos e campos de cor. Cada variante modifica a forma e/ou a resposta do material, em vez de simplesmente trocar uma cor.

## Referências consultadas

As referências abaixo orientam os estudos; não foram copiadas texturas, imagens ou malhas de terceiros para o código.

- [Poly Haven: Wooden Candlestick](https://polyhaven.com/a/wooden_candlestick) — referência visual de vela parcialmente derretida; o modelo é disponibilizado sob CC0 na página.
- [Jensen et al., A Practical Model for Subsurface Light Transport](https://graphics.stanford.edu/~srm/publications/SG01-subsurf-abstract.html) — luz difundida sob a superfície; aqui usamos uma aproximação por espessura, não o integrador do artigo.
- [Filament: materiais fisicamente baseados](https://google.github.io/filament/Filament.html) — rugosidade, resposta metálica e reflexão.
- [Nguyen, Fedkiw e Jensen, Physically Based Modeling and Animation of Fire](https://graphics.stanford.edu/~henrik/papers/fire/) — plumas, combustão e turbulência.
- [NVIDIA GPU Gems: Effective Water Simulation from Physical Models](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) — ondas e normais de superfície.
- [Fedkiw, Stam e Jensen, Visual Simulation of Smoke](https://graphics.stanford.edu/papers/smoke/) — rolos e vorticidade.
- [Algorithmic Botany: Modeling plant growth and development](https://www.algorithmicbotany.org/papers/mpg.copb2004.html) — ramificação procedural e órgãos vegetais.

As referências acadêmicas não equivalem a implementar os simuladores completos. Os estudos são estilizados e determinísticos; o resultado depende da fonte, do tamanho e da resolução.
