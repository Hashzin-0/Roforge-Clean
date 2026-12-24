---
name: "Roblox Armas, Espadas, Tools & Combate Seguro"
description: "Configuração profissional de Tools 3D importadas do Blender (Handle, Grip, Motor6D, WeldConstraint), hitbox server-side com GetPartBoundsInBox, cooldown e anti-exploit."
category: "Roblox Studio"
locked: true
---

# Armas, Espadas, Tools & Combate Seguro (Blender → Roblox)

## 1. Montagem Limpa de `Tool` vinda do Blender
- A peça onde o jogador segura DEVE se chamar **`Handle`** (com `CanCollide = false`, `Massless = true` nas peças secundárias, `Anchored = false`).
- Una todas as partes secundárias da arma (`Blade`, `Guard`, `Crystal`) à `Handle` via `WeldConstraint` (`Part0 = Handle`, `Part1 = peça`).
- Ajuste `Tool.Grip` (`CFrame.new(...) * CFrame.Angles(...)`) ou use **`Motor6D`** na `RightHand` (R15) para animar livremente a espada em ataques combo!
- Dica de pivô no Blender: modelar o centro do cabo em `(0, 0, 0)` com a lâmina apontando para `+Z` ou `+Y` facilita o encaixe perfeito na mão do R15.

## 2. Hitbox Segura Server-Side (`workspace:GetPartBoundsInBox`)
- **NUNCA** confie em dano ou alvo calculado só no cliente (vulnerável a exploit de alcance infinito!).
- **Fluxo Seguro**:
  1. Cliente dispara `AttackRemote:FireServer()` + toca animação, som de swing e ativa o `Trail` instantaneamente (zero lag percebido!).
  2. Servidor valida: jogador vivo (`Health > 0`), ferramenta equipada, cooldown (`os.clock() - lastHit[player] >= COOLDOWN`).
  3. Servidor consulta `OverlapParams` (excluindo o próprio personagem) e chama `workspace:GetPartBoundsInBox(hrp.CFrame * CFrame.new(0, 0, -4), Vector3.new(5, 5, 6), params)`.
  4. Aplica dano único por `Humanoid` atingido no golpe, knockback leve e envia `HitFeedbackRemote:FireAllClients(hitPosition)` para tocar partículas e número de dano flutuante!
