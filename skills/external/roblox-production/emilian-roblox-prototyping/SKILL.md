---
name: roblox-prototyping
description: Plan, build, run, and evaluate isolated Roblox prototypes, spikes, proofs of concept, grayboxes, and mechanic experiments. Use when a game idea, control scheme, interaction, network approach, generated environment, performance assumption, or risky technical design should be tested cheaply before production implementation. Enforce explicit hypotheses, decision thresholds, test-place safety, no live purchases or persistent writes, prototype-to-production separation, and evidence-based proceed, pivot, or stop recommendations.
---

# Roblox Prototyping

Answer one expensive uncertainty with the smallest safe experiment. A prototype is evidence, not a shortcut into production.

## Required context

1. Read the applicable `AGENTS.md`, relevant design, and existing implementation boundaries.
2. Read [references/prototype-isolation.md](references/prototype-isolation.md) before creating or changing prototype code or Studio instances.
3. Read [references/prototype-report.md](references/prototype-report.md) before running the experiment.
4. Use `$roblox-docs` for current API/platform assumptions and `$roblox-game-design` when the player rule itself is undecided.
5. Select the correct Studio before any mutation. Prefer an unpublished test place or clearly isolated project harness.

## Define the experiment

Write an experiment contract before building:

- one falsifiable hypothesis or question;
- why the answer changes a real decision;
- representative player scenario;
- independent variable and controlled conditions;
- observable metrics and qualitative signals;
- pass, pivot, and stop thresholds;
- maximum time/scope budget;
- excluded production concerns;
- cleanup and rollback plan.

Reject vague goals such as "see if combat is fun." Prefer "players can identify the correct parry window from animation and audio cues in at least four of five scripted attacks without explanation." If no objective threshold exists, state the subjective rubric and who decides.

## Choose the cheapest prototype

| Unknown | Smallest useful form |
| --- | --- |
| Player comprehension or feel | graybox interaction with minimal feedback |
| Formula or economy behavior | deterministic simulation before Studio work |
| UI flow | native UI wireframe with representative device test |
| Replication or authority | two-client test harness with synthetic state |
| API feasibility | disposable script spike using non-production data |
| Scene/performance risk | representative stress slice with measured counts |
| Art direction | one approved sample, not a batch |

Do not build surrounding progression, polish, content, persistence, monetization, or architecture unless the hypothesis depends on it.

## Isolate safely

- Keep production code from requiring prototype modules.
- Keep prototype code from writing production DataStores, MemoryStores, analytics, moderation, inventories, leaderboards, purchases, or entitlements.
- Never test real product purchases or receipt grants. Use a purpose-built test seam with no durable reward.
- Use synthetic players/data and an unpublished or explicitly approved test environment.
- Namespace temporary remotes, folders, attributes, and configuration with `__Prototype_<name>`.
- If integration with a stable production interface is the subject of the experiment, consume only that narrow interface and remove the harness afterward.
- Do not publish, enable, or connect the experiment to live traffic without separate authorization.

Follow [references/prototype-isolation.md](references/prototype-isolation.md).

## Build the minimum slice

1. Inspect the relevant existing system and avoid accidental duplicate globals/remotes.
2. Create only the actors, UI, scripts, assets, and instrumentation required by the experiment.
3. Hardcoded experimental values are acceptable only inside the isolated namespace and must be listed in the report.
4. Add enough failure handling to protect data, Studio state, and the test result. "Prototype" does not permit unsafe external writes or unbounded loops.
5. Mark every prototype entry point and temporary instance clearly.
6. Keep instrumentation separate from the behavior being measured when possible.

## Run and measure

1. Capture baseline conditions and the exact build/place under test.
2. Run the defined scenario without changing thresholds after seeing the outcome.
3. Record console output, screenshots/video-equivalent evidence, timings/counts, and unexpected behavior.
4. Repeat enough to distinguish a one-off from a stable result, within the experiment budget.
5. Use `$roblox-playtesting` for player-observation sessions, `$roblox-device-testing` for UI/input, and profiling skills for performance hypotheses.
6. Stop Play and restore simulator/temporary state after every run.

Do not convert "it ran once" into a viability claim.

## Decide and clean up

Classify the result:

- `PROCEED`: the hypothesis met its threshold and remaining risks are understood;
- `PIVOT`: evidence supports a specific changed hypothesis or implementation direction;
- `STOP`: evidence failed the threshold or the required production cost defeats the goal;
- `INCONCLUSIVE`: the test was invalid, underpowered, or blocked by external state.

Complete [references/prototype-report.md](references/prototype-report.md), then:

- remove or disable temporary Studio instances and connections created by the experiment;
- retain only the report and intentionally preserved evidence;
- list any prototype artifacts retained for follow-up;
- specify a from-scratch production design if proceeding;
- never relabel prototype code as production-ready without normal architecture, security, persistence, testing, and review work.

## Output

Report the hypothesis, thresholds, isolation boundary, exact experiment, evidence, result classification, cleanup status, and next decision. Separate observed facts from interpretation.

## References

- [Prototype isolation](references/prototype-isolation.md): Roblox safety and cleanup boundary.
- [Prototype report](references/prototype-report.md): experiment contract and decision record.
