# Checklist de regressão

- **Limites e câmera:** centro fora do quadro com quina visível; movimento rápido e reversão; alteração de FOV ou teleporte; reentrada sem sumiço, atraso ou oscilação. Teste dimensões diferentes de tela.
- **Oclusores:** parede opaca versus vidro, porta em movimento, janela, fresta, grama e superfícies finas. Não trate penumbra, reflexo ou transparência como se fossem parede.
- **Malhas:** orbite sólido e malha aberta; contraste frente/trás e confira normais. Evite buraco visual causado por tratar superfície fina como volume.
- **Sombras:** alguém fora da câmera deixa sombra na área visível; ao mover a câmera, essa contribuição não muda só por sair da tela.
- **Simulação:** mesmo objeto invisível sustenta personagem, mantém `CanCollide`/`CanTouch`/`CanQuery`, permanece selecionável e raycastável conforme as regras originais, e não perde atualização de script. Teste dois jogadores observando o mesmo objeto de ângulos diferentes; não compartilhe o estado de visibilidade entre câmeras.
- **Decisão:** reverta se houver falha visual ou funcional. Sem evidência mensurável, mantenha o comportamento nativo.
