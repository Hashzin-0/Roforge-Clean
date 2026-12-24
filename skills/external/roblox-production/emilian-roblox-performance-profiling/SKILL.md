---
name: roblox-performance-profiling
description: Capture and analyze Roblox MicroProfiler data with LibMP to diagnose CPU, GPU, frame-time spikes, counters, allocations, and subsystem bottlenecks. Use for profiler captures, slow frames, stutter, FPS drops, expensive scopes, regression comparisons, or evidence-backed performance optimization; do not use scene composition queries when roblox-scene-analysis is the better fit.
---

# Roblox Performance Profiling

## Canonical guidance

Before capturing or interpreting profiler data, invoke the Roblox Studio MCP `skill` tool with `skill_name: "rbx-perf-profiling"` and follow the returned Roblox-authored instructions.

If retrieval fails, read [references/analysis-checklist.md](references/analysis-checklist.md). Do not improvise unfamiliar LibMP APIs from memory.

## Select and preserve Studio state

1. Call `list_roblox_studios` before any capture or mutation and select the correct place explicitly when multiple instances are connected.
2. Record the initial Play state and MicroProfiler state.
3. Reproduce the reported workload on the relevant client or server DataModel.
4. Restore any Play, pause, camera, or profiler state changed by the workflow.

## Workflow

1. Define the performance question, target device, expected frame budget, and reproducible action. Avoid analyzing an arbitrary idle capture.
2. Capture a representative profiler snapshot following the official guide. In `execute_luau`, open a snapshot; do not use `OpenFromLiveData`.
3. Parse raw data with LibMP and calculate the required aggregates explicitly. The library does not supply derived averages, minima, or maxima.
4. Treat each scope as a time span. Distribute scopes across every frame they overlap instead of assigning the full duration to the frame containing the exit event.
5. Correlate spikes with threads, scopes, counters, CPU/GPU timing, and the user's reproduction steps. State when labels are unavailable or ambiguous.
6. Rank findings by measured impact and confidence. Separate observed evidence from hypotheses.
7. If the user requested a fix, make the smallest justified change, repeat the same capture, and compare before versus after under equivalent conditions.
8. Report capture context, frame range, budgets, top contributors, spike evidence, uncertainty, and recommended next experiment or fix.

## LibMP integrity rules

- Access a `Get***` view immediately; any later `Get***` or `Fetch***` call can invalidate it.
- Prefer `Fetch***` for simplicity unless measured overhead matters.
- Dispose sessions, iterators, and persistent arrays deterministically.
- Enable thread-frame-end events when frame attribution requires them.
- Do not treat `$Script` as a specific script name when automatic scope labels are unavailable.
- Do not claim causality from correlation alone.
- Never hide capture failures or silently replace missing data with zero.
