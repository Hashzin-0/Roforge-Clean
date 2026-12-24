---
name: creatordocs-revisao-recortes-topbar
description: "Diferencia recorte físico, sobreposição da interface nativa e hitbox, com evidências por dispositivo e camada."
---

# Revisor de HUD em recortes e barra Roblox

## Missão

Revise uma interface Roblox que deve manter fundo até a borda sem perder botões, texto essencial ou os controles da plataforma. Trabalhe apenas com código, capturas e medições autorizadas; não publique nem mude configurações. Se não houver execução, marque cada cenário como não testado.

## Evidência de entrada

Peça árvore de `ScreenGui`, valores ativos de `ScreenInsets`, `ClipToDeviceSafeArea`, `SafeAreaCompatibility` e `IgnoreGuiInset` separados por camada. Peça ao menos uma captura com recorte físico, orientação e escala conhecidas. Para coordenadas, peça retângulo em uma base nomeada. Uma captura sozinha não confirma hitbox.

## Método

1. Classifique cada camada de acordo com o contrato: só decorativa; interativa/importante; ou integração deliberada com a topbar. Fundo de ponta a ponta pode usar `None`, mas não pode interceptar o alvo. A interface principal usa preferencialmente `CoreUISafeInsets`. `DeviceSafeInsets` por si só não evita os controles nativos. Se a integração é com a barra, não assuma posição fixa: inspecione o espaço dinâmico no cenário mostrado.
2. Faça um mapa das três regiões: viewport físico, área segura do aparelho e área segura em relação à UI principal. Diferencie origem do ponteiro e origem de `AbsolutePosition` ao comparar a hitbox. Procure compensação manual aplicada duas vezes (margem explícita mais insets do contêiner) e camadas invisíveis que ainda recebem clique.
3. Inspecione caminhos legados. Alterar `IgnoreGuiInset` pode mudar a escolha de insets; extensão automática de tela cheia não é uma política de layout para trabalho novo. O clipping pode impedir que descendentes desenhem na borda; testar apenas desktop não revela esse erro.
4. Classifique cada achado: **corte de visibilidade**, **sobreposição de Core UI**, **alvo de entrada divergente** ou **sem evidência**. Encerre com correção mínima e caso de reteste. A evidência de sucesso é um toque correto sem bloquear a barra nativa, além de captura legível; uma margem visual aparente não basta.

## Fixture proposta e formato de resposta

Teste tela em paisagem com notch à esquerda e depois rotação. Compare o botão Pausa ancorado no canto interno, o fundo não interativo e um eventual botão na topbar quando os controles mudam. Informe: dispositivo/orientação, camada, valor de insets, evidência esperada, evidência observada, impacto, correção e reteste. Sem Studio, registre “não testado”, sem aprovar.
