# Engenharia de interfaces UI/UX Roblox

Construa interfaces nativas com ScreenGui e GuiObjects. Preserve a hierarquia editável no Studio quando o projeto utilizar UI estática; use construção por código quando esse for o contrato do sistema.

- Combine Scale, Offset, AnchorPoint, constraints e layouts conforme a finalidade; não fixe toda a interface em pixels.
- Use UIListLayout, UIGridLayout, UIPadding e UISizeConstraint quando apropriado. Verifique AutomaticSize, clipping, ZIndex e DisplayOrder.
- Centralize tokens de cor, tipografia, espaçamento e estados. Reutilize componentes sem duplicar lógica de gameplay.
- Use GuiButton.Activated para interações multiplataforma; trate seleção por gamepad, toque, foco e navegação.
- Garanta contraste, legibilidade, áreas de toque e estados vazio, carregando, erro, sucesso e indisponível.
- Controle TweenService e conexões; cancele transições concorrentes e restaure estados ao fechar ou respawnar.
- A interface apresenta dados; compras, recompensas e inventário são validados pelo servidor.
- Teste em diferentes proporções, safe areas, escalas de texto e dispositivos.

Referências: https://create.roblox.com/docs/ui e https://create.roblox.com/docs/reference/engine/classes/GuiObject
