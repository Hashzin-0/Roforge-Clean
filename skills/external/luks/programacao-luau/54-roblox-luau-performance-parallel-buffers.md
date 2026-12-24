---
name: "Performance em Luau: --!native, Parallel Luau, Buffers & Memória"
description: "Otimização avançada de jogos Roblox para 60 FPS estáveis: --!native, Parallel Luau (Actors), buffer binário, object pooling, spatial queries eficientes e StreamingEnabled."
category: "Programação Luau"
locked: true
---

# Performance & Otimização Avançada em Luau (60 FPS Mobile & PC)

## 1. Zero Alocações Desnecessárias em `RenderStepped` / `Heartbeat`
- **Evite** criar `OverlapParams.new()`, `RaycastParams.new()` ou tabelas grandes a cada frame (`60x/s`): crie **uma vez fora do loop** e reutilize atualizando apenas `.FilterDescendantsInstances`!
- Use `workspace:BulkMoveTo(partsList, cframesList, Enum.BulkMoveMode.FireCFrameChanged)` quando mover dezenas de projéteis, moedas ou partículas físicas simultaneamente — é ordens de magnitude mais rápido que atribuir `.CFrame` um por um!

## 2. `--!native` e `buffer` Binário (Luau Moderno)
- Adicione `--!native` no topo de módulos com matemática intensiva (geração procedural de terreno, noise, pathfinding A*, simulação de partículas ou compressão de rede) para compilação nativa em código de máquina no servidor!
- Use a biblioteca `buffer` (`buffer.create`, `buffer.writef32`, `buffer.writeu16`) para compactar vetores/estados em pacotes de rede ou salvar grades de construção no `DataStore` ocupando 4–8× menos espaço!

## 3. Spatial Queries vs `.Touched`
- Evite centenas de conexões `.Touched` em mapas grandes (imprecisas e caras). Use `workspace:GetPartBoundsInBox()`, `workspace:GetPartBoundsInRadius()` ou `workspace:Spherecast()` em intervalos controlados!

## 4. `StreamingEnabled` & `Object Pooling`
- Com `Workspace.StreamingEnabled = true`, objetos distantes podem não existir ainda no cliente: sempre use `WaitForChild` com timeout, `CollectionService` (que dispara automaticamente quando o objeto faz stream-in!) e `ModelStreamingMode = Enum.ModelStreamingMode.Atomic` em modelos críticos (ex.: estação de ovos, bosses, veículos).
- Para projéteis, efeitos de hit e moedas frequentes, use **Object Pooling** (reaproveite instâncias ocultas fora da vista em vez de chamar `Instance.new` e `Destroy` 100× por segundo!).
