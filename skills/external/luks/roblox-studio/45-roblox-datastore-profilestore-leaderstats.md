---
name: "Roblox DataStore Seguro, UpdateAsync & Leaderstats"
description: "Persistência à prova de perda de dados no Roblox: UpdateAsync com retry exponencial, schema versionado, leaderstats sincronizados, autosave e game:BindToClose."
category: "Roblox Studio"
locked: true
---

# DataStore Seguro, `UpdateAsync` & `leaderstats` (`--!strict`)

## Regras Invioláveis de Persistência no Roblox
1. **Use `UpdateAsync` (nunca `SetAsync` cego)** para evitar sobrescrever progresso em trocas rápidas de servidor.
2. **Retry com Backoff Exponencial**: encapsule toda chamada a `DataStoreService` em `pcall` com até 3 tentativas (`task.wait(1)`, `task.wait(2)`, `task.wait(4)`).
3. **Nunca Salve Se o Carregamento Falhou**: mantenha uma flag `loadedOk[player] = true`; se o `GetAsync` falhar por queda do Roblox, NÃO sobrescreva o save do jogador com dados zerados no `PlayerRemoving`!
4. **Autosave + `game:BindToClose`**:
   - Salve automaticamente a cada `120`–`180` segundos (distribuído com `task.wait(0.2)` entre jogadores para não estourar o budget de requisições).
   - Em `game:BindToClose`, salve todos os jogadores em paralelo com `task.spawn` aguardando conclusão antes do servidor desligar (no Studio, respeite o limite curto de shutdown).
5. **Reconciliação de Schema (`Reconcile`)**:
   - Sempre preencha novas chaves do template padrão (ex.: `Coins = 0`, `Gems = 0`, `EquippedPets = {}`, `Inventory = {}`, `Version = 1`) ao carregar perfis antigos para nunca dar `attempt to index nil` após updates do jogo!
6. **`leaderstats` Limpo**:
   - Crie a pasta `leaderstats` dentro do `Player` com `IntValue`/`NumberValue` atualizados sempre que a moeda/vitória mudar no servidor.
