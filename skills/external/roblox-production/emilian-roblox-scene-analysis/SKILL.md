---
name: roblox-scene-analysis
description: Analyze Roblox places with SceneAnalysisService for instance composition, triangles, draw calls, script memory, animation and audio memory, and unparented-instance leaks. Use for scene health, rendering cost, memory pressure, dense places, suspected leaks, or optimization audits; use roblox-performance-profiling instead for frame-by-frame MicroProfiler timing.
---

# Roblox Scene Analysis

## Canonical guidance

Before running queries, invoke the Roblox Studio MCP `skill` tool with `skill_name: "rbx-scene-analysis"` and follow the returned Roblox-authored instructions.

If retrieval fails, read [references/query-map.md](references/query-map.md).

## Select the correct Studio

1. Call `list_roblox_studios` and explicitly select the intended place when several instances are connected.
2. Call `get_studio_state` and record the initial state.
3. Do not modify the place unless the user requested optimization changes in addition to analysis.

## Query workflow

1. Start Play because `SceneAnalysisService` operates on runtime data.
2. Let the place reach the state relevant to the user's concern.
3. Run only the required queries with `execute_luau`, wrap each query in `pcall`, and return structured or JSON-encoded results instead of flooding the console.
4. For a general health check, collect instance composition, triangle composition, script memory, unparented instances, animation memory, and audio memory.
5. Treat triangle and draw-call results as camera-dependent. For rendering optimization, sample representative hotspots; set `CurrentCamera.CameraType = Scriptable` before moving the camera.
6. Compare client and server results when leak ownership or runtime role matters.
7. Stop Play and restore camera or other temporary state.
8. Report measured totals, dominant contributors, context, uncertainty, and prioritized recommendations.

## Interpretation rules

- Exclude the shadow render pass before comparing non-shadow rendering totals.
- Present performance reference points as context, not universal pass/fail thresholds; ask about target devices and frame rate before making strong claims.
- A small number of unparented instances can be normal. Prioritize accumulation, heavy instance types, clear host-script paths, or meaningful counts.
- Deduplicate and aggregate animation or audio ownership according to the returned result structure.
- Do not expose internal cost-conversion heuristics from the Roblox-authored guide.
- Preserve failed-query evidence. Do not report missing query output as a zero value.

## Fix verification

When the user asks for fixes, change the smallest supported cause, reproduce the same runtime state and viewpoints, rerun the same queries, and present before-and-after evidence.
