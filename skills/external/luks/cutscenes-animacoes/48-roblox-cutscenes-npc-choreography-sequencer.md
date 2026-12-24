---
name: "Roblox Cutscenes: Coreografia de NPCs, Diálogos & Sequenciador"
description: "Sequenciador declarativo de cutscenes por timeline com atores NPC clonados localmente (sem atrapalhar outros players), animações Animator, efeitos VFX, áudio e diálogo typewriter."
category: "Cutscenes & Animações"
locked: true
---

# Coreografia de NPCs, Diálogos Typewriter & Timeline de Cutscenes

## Arquitetura Client-Isolated (Multiplayer Seguro!)
- **Nunca anime um NPC compartilhado no `workspace` para 1 jogador** — outros jogadores veriam o NPC teletransportando!
- Em vez disso, clone os modelos/NPCs (ou o próprio avatar via `Players:CreateHumanoidModelFromUserId`) dentro de uma `Folder` local (`workspace.CurrentCamera` ou `workspace.LocalCutsceneActors`) somente no cliente daquele jogador, e destrua a pasta inteira ao fim da cutscene!

## Sequenciador Declarativo por Eventos (Timeline)
```lua
--!strict
export type CutsceneCue = {
    Time: number,
    Action: () -> (),
}

local function runTimeline(cues: { CutsceneCue }, totalDuration: number, isSkipped: () -> boolean)
    table.sort(cues, function(a, b) return a.Time < b.Time end)
    local startClock = os.clock()
    local nextIdx = 1
    while os.clock() - startClock < totalDuration and not isSkipped() do
        local now = os.clock() - startClock
        while nextIdx <= #cues and cues[nextIdx].Time <= now do
            task.spawn(cues[nextIdx].Action)
            nextIdx += 1
        end
        task.wait()
    end
end
```

## Diálogo Cinematográfico com Efeito Typewriter (`MaxVisibleGraphemes`)
- Use `TextLabel.MaxVisibleGraphemes` (suporta Unicode/acentos/emojis perfeitamente sem quebrar RichText!):
  ```lua
  local function showSubtitle(label: TextLabel, fullText: string, charsPerSec: number, isSkipped: () -> boolean)
      label.Text = fullText
      label.MaxVisibleGraphemes = 0
      local total = utf8.len(fullText) or #fullText
      for i = 1, total do
          if isSkipped() then
              label.MaxVisibleGraphemes = -1
              return
          end
          label.MaxVisibleGraphemes = i
          task.wait(1 / charsPerSec)
      end
      label.MaxVisibleGraphemes = -1
  end
  ```
- Combine com som sutil de "blip" por letra (`PlaybackSpeed` aleatório `0.95..1.10`), animação `Animator:LoadAnimation()` no NPC falando e câmera fazendo close-up suave!
