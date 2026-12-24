---
name: "Roblox Animações R15: Animator, Motor6D, Blending & Keyframe Markers"
description: "Domínio completo de animações R15: hierarquia de 15 partes, Animator:LoadAnimation(), AnimationPriority, blending suave, GetMarkerReachedSignal e exportação FBX do Blender."
category: "Cutscenes & Animações"
locked: true
---

# Animações R15 Profissionais (`Animator`, `AnimationTrack`, `Motor6D`)

## 1. Hierarquia Oficial R15 (15 Partes + `HumanoidRootPart`)
- Raiz: `HumanoidRootPart` → `LowerTorso` (`Root`) → `UpperTorso` (`Waist`) → `Head` (`Neck`).
- Braços: `LeftUpperArm`/`LeftLowerArm`/`LeftHand` e `RightUpperArm`/`RightLowerArm`/`RightHand`.
- Pernas: `LeftUpperLeg`/`LeftLowerLeg`/`LeftFoot` e `RightUpperLeg`/`RightLowerLeg`/`RightFoot`.

## 2. Regras Modernas de Reprodução (`Animator`, NUNCA `Humanoid:LoadAnimation`)
- `Humanoid:LoadAnimation()` está **depreciado**. Sempre carregue no `Animator`:
  ```lua
  --!strict
  local humanoid = character:WaitForChild("Humanoid") :: Humanoid
  local animator = humanoid:WaitForChild("Animator") :: Animator

  local anim = Instance.new("Animation")
  anim.AnimationId = "rbxassetid://123456789"
  local track = animator:LoadAnimation(anim)
  track.Priority = Enum.AnimationPriority.Action2
  track.Looped = false
  track:Play(0.12, 1.0, 1.0) -- fadeTime=0.12s, weight=1.0, speed=1.0
  ```
- **Hierarquia de Prioridades (`AnimationPriority`)**:
  - `Idle` → postura parada customizada
  - `Movement` → andar / correr / pular
  - `Action` → ataques básicos / coletar / segurar ferramenta
  - `Action2`–`Action4` → habilidades especiais, esquiva, golpe crítico, emotes prioritários!
- **Sincronização Exata de Hitbox & VFX (`GetMarkerReachedSignal`)**:
  - Em vez de `task.wait(0.35)` chutado, use eventos nomeados no Animation Editor (`HitStart`, `HitEnd`, `SlashSFX`):
  ```lua
  track:GetMarkerReachedSignal("HitStart"):Connect(function()
      enableBladeTrail(true)
      triggerServerHitbox()
  end)
  ```

## 3. Blender → Roblox R15 Animation Export
- No Blender, anime a Armature R15 em 30 ou 60 FPS com `Scale = (1,1,1)` aplicado e exporte `.fbx` com `add_leaf_bones=False`, `bake_anim=True`, `bake_anim_use_nla_strips=False` e `axis_forward='-Z'`, `axis_up='Y'`.
- Para armas animáveis junto com a mão R15, crie um `Motor6D` ligando `RightHand` → `WeaponHandle` com `Name = "WeaponGrip"` para animar livremente giros e combos!
