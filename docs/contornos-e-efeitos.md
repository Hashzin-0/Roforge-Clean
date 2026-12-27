# Contornos e efeitos de interface

Quando um efeito representa a **borda, o preenchimento, a seleção ou o foco do próprio componente**, ele deve seguir exatamente o contorno visível desse componente: cantos retos, arredondados, chanfrados ou côncavos, recortes, entalhes, saliências e combinações. A regra se aplica também a pseudoelementos, traçados SVG, animações, máscaras, brilho e efeitos filhos; não é exclusiva dos chanfros.

- Defina uma fonte de geometria. Reuse o mesmo path, máscara ou parâmetros do contorno no acabamento e no efeito. Um traço interno pode ter uma margem uniforme, mas não pode virar um retângulo nem aproximar um recorte por outro formato. A versão fallback segue o mesmo desenho.
- Separe camadas. Ícones, texto e faixas de luz podem ter movimento independente. O traço, a máscara e o preenchimento que representam o frame ficam alinhados àquele frame, inclusive durante foco, hover, mudanças de largura e troca de aba.
- O foco por teclado deve continuar visível e ter contraste, inclusive em alto contraste. Verifique mouse, toque e teclado nos temas claro e escuro, em largura estreita e durante a animação (não só antes e depois).
- **Exceção:** se o efeito age além do componente, ele precisa de uma camada separada e não deve ser clipado por ele. Exemplo: o corte dimensional atravessa a tag por cima e passa de suas bordas; a onda negativa se propaga pela página. O brilho interno da própria tag continua contido pelo seu contorno.
- Não mude o contorno existente para acomodar um efeito. Antes de substituir um efeito existente que não faça parte da tarefa atual, registre onde aparece e o que não acompanha.
