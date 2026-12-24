---
name: "Roblox UI: Loja Clean, Gamepasses & Developer Products"
description: "Construção completa de loja moderna no Roblox com cards de destaque, ícones 3D, verificação segura via MarketplaceService no servidor e feedback instantâneo na UI."
category: "UI & Menus"
locked: true
---

# Loja Clean, Gamepasses & Developer Products (`MarketplaceService`)

## Arquitetura Segura Client + Server
1. **Nunca conceda benefícios pelo Cliente**:
   - O botão na UI apenas dispara `MarketplaceService:PromptGamePassPurchase(player, passId)` ou `PromptProductPurchase(player, productId)`.
   - O **Servidor** valida tudo em `MarketplaceService.ProcessReceipt` (Developer Products, com idempotência por `PurchaseId` no `DataStore` para nunca cobrar 2x nem perder entrega!) e `MarketplaceService.PromptGamePassPurchaseFinished` + `UserOwnsGamePassAsync` no `PlayerAdded`.
2. **Layout de Loja de Alta Conversão (Clean & Legível)**:
   - Seções claras com divisores limpos: **Destaque / Pacote Inicial** (banner horizontal largo com badge `"MELHOR VALOR"`), **Gamepasses** (grid 2 ou 3 colunas com ícone + descrição curta de 1 linha + botão verde com preço em Robux ou badge `"ADQUIRIDO ✓"`), **Moedas / Gemas** (cards em escada de bônus `+15%`, `+35%`).
3. **Preços Dinâmicos Reais**:
   - Busque `MarketplaceService:GetProductInfo(id, Enum.InfoType.GamePass).PriceInRobux` dentro de `pcall` para nunca exibir preço desatualizado hardcoded!
4. **Feedback Visual & Sonoro**:
   - Ao concluir compra, reproduza som de celebração, exiba toast verde clean no topo e atualize o botão do Gamepass para `"✓ Adquirido"` (desabilitado).
