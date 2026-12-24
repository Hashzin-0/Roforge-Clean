---
name: roblox-unit-testing
description: Design, add, run, and debug deterministic Luau unit tests for Roblox ModuleScripts in Studio, including Jest-Lua, TestEZ, and a built-in fallback harness. Use when the user asks for unit tests, test coverage, existing test execution, or failing-test diagnosis; do not use for gameplay QA, visual checks, UI feel, or general Play-mode testing.
---

# Roblox Unit Testing

## Canonical guidance

Before writing or running tests, invoke the Roblox Studio MCP `skill` tool with `skill_name: "rbx-unit-test"` and follow the returned Roblox-authored instructions.

If retrieval fails, read [references/testing-principles.md](references/testing-principles.md).

## Select and inspect

1. Call `list_roblox_studios` and explicitly select the correct place before edits or test execution.
2. Use `script_search`, `script_grep`, `script_read`, `search_game_tree`, and `inspect_instance` to find the module, callers, current specs, and runner.
3. Detect Jest-Lua, TestEZ, or another established test convention before creating anything.
4. Conform to the existing framework, naming, placement, and runner. Never install Wally or missing dependencies without explicit authorization.
5. Use the Roblox-authored built-in harness only when no framework exists.

## Test design

- Unit-test ModuleScripts. Recommend extracting logic from LocalScripts or Scripts when it must be invoked in isolation.
- Derive the contract from docstrings, types, names, callers, and user intent before deriving expectations.
- Test observable public behavior, one behavior per case, with Arrange-Act-Assert structure.
- Cover normal paths, boundaries, invalid input, and error behavior without adding assertions that prove nothing.
- Isolate DataStores, HTTP, players, time, randomness, waits, and other services behind deterministic stubs or injected dependencies.
- Keep cases independent. Account for `require` caching and reset state or restart Play when necessary.
- Do not weaken a valid expectation merely to make the suite pass.

## Run and diagnose

1. Save test changes and ensure any manual fallback runner is disabled before an MCP-driven run.
2. Start Play and run the project's server-side test entry point with `execute_luau` on the Server DataModel.
3. Read both the returned totals and `get_console_output`; a run passes only with no failures or timeouts.
4. Isolate failing cases with the framework's focus or filter mechanism.
5. Decide whether the test misstates the contract or the implementation violates it. Fix only the layer supported by evidence and user scope.
6. Stop Play when finished, even after a failed run.
7. Report framework, cases added or run, final counts, and suspected implementation bugs separately with input, expected contract, and actual result.

Do not modify production code when the user asked only to add, run, or diagnose tests unless a confirmed implementation fix is also in scope.
