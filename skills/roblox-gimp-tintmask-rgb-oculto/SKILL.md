---
name: roblox-gimp-tintmask-rgb-oculto
description: Preserve a cor RGB sob alpha zero ao exportar no GIMP uma ColorMap de Roblox Studio que recolore apenas partes da malha com TintMask.
license: MIT
---

# GIMP → Roblox: preservar a cor não tingida de uma TintMask

Use para recolorir, por exemplo, a faixa de uma placa de equipe, mantendo intactos o símbolo impresso, os parafusos e o corpo opaco. A entrega é **uma ColorMap RGBA reaproveitável**, não uma PNG semitransparente de HUD, não um recorte de folhagem e não um segundo material para cada equipe.

## 1. Construa um controle de três zonas

- Na cópia de trabalho do GIMP, prepare uma única camada RGB com as cores completas da placa. Se veio de várias camadas, consolide a arte RGB **antes** de criar a máscara. Guarde o projeto editável separado.
- Adicione uma máscara de camada. Faça três faixas de controle com o **mesmo RGB neutro não preto** no interior: alpha 0 (símbolo que não deve mudar), alpha 128 de 255 (borda de transição) e alpha 255 (faixa que muda).
- Exporte um PNG RGBA com uma única camada e a opção de preservar os valores de cor de pixels transparentes. Não pré-multiplique a cor pelo alpha. A miniatura comum pode ocultar o símbolo onde alpha = 0; isso não quer dizer que seu RGB deve sumir.
- Reabra a cópia exportada em um leitor que mostre RGBA por canal, em vez de amostrar a visualização composta. Compare um ponto interno de cada faixa: o RGB deve continuar igual nos três e o alpha deve aumentar. Se o primeiro RGB virou preto ou mudou com a opacidade, corrija exportação ou composição antes de importar.

## 2. Prove o uso no material, não na miniatura

Na malha com UV conhecida e `MeshPart.Transparency` em zero, associe o PNG autorizado a `SurfaceAppearance.ColorMap`. Com `SurfaceAppearance.AlphaMode = Enum.AlphaMode.TintMask`, use duas cópias idênticas da malha, mesma iluminação e mesmo mapa. Deixe `SurfaceAppearance.Color` branca na primeira e escolha uma cor perceptível na segunda. Não varie `MeshPart.Color` no A/B.

| Alpha no PNG | Observação esperada com TintMask |
| --- | --- |
| 0 | A arte RGB original aparece sem a cor de equipe. |
| 128 | Tingimento intermediário; a faixa continua parte da superfície. |
| 255 | Tingimento mais forte do teste. |

Não imponha igualdade de valores de pixel da captura com os do PNG: iluminação e renderização mudam a imagem final. Compare a região correspondente com o controle branco. Uma faixa que virou um buraco sugere que o teste está em `Transparency`; uma que mostra a cor sólida da peça revela confusão com `Overlay`. Se a área permanece visível mas escura, confira primeiro os valores RGB exportados e a suposta pré-multiplicação. Esses outros modos são controles de diagnóstico, não substitutos de TintMask.

**Aceite:** PNG com RGB preservado, diferença seletiva em duas cores de equipe na mesma malha, nenhuma área sumindo como recorte e evidência separada do exportador e da renderização. Se o modo não estiver disponível no Studio usado, registre ambiente/versão e deixe o teste pendente; não prometa equivalência via Overlay.
