# Acessório de Natal do Gui
O atlas `public/branding/gui-santa-hat.webp` foi renderizado da coleção de gorro no modelo Blender aprovado, com 48 ângulos de azimute e cinco inclinações (-0,36/-0,18/0/+0,18/+0,36 rad), renderizados em 144 × 144 px e compactados em 112 × 112 px por vista (2240 × 1344 px no atlas). A coleção da cabeça é holdout (oclusão por profundidade); não está gravada como imagem no gorro. O modelo Blender é fonte artística local, entregue separadamente; não é dependência de runtime.
O renderer Canvas existente (derivado de robot-heads sob a licença MIT, preservada em `src/vendor/robot-heads/LICENSE`) compõe uma vista dominante, evitando silhuetas duplicadas, em um pequeno buffer reutilizado, aplicando rolagem, squash, escala e posição reais da cabeça. O tecido do pompom usa a mesma cor e intensidade interpolada da antena original. O efeito é limitado à máscara do acessório. O atlas é buscado apenas quando `useSeasonalTheme().active === "christmas"`, independente de ativação automática/manual; sem Natal ou se a imagem não estiver disponível, a antena original continua.
## Regeneração
Com Blender 4.3+ e o modelo aprovado (coleção 01 gorro, 02 cabeça, 03 estúdio):
```bash
blender -b gui-gorro.blend --python scripts/render-gui-santa-hat.py -- /tmp/gui-hat-frames
python3 scripts/pack-gui-santa-hat.py /tmp/gui-hat-frames public/branding/gui-santa-hat.webp
```
Não é necessário instalar Blender no site. A seleção densa de atlas aproxima a perspectiva entre vistas discretas, sem nova cena 3D ou simulação de tecido por quadro, e a inclinação é limitada ao intervalo renderizado. O efeito de cor é dinâmico, não baked.
