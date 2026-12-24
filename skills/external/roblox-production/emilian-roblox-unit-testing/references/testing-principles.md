# Luau unit testing fallback

Use this only when the live `rbx-unit-test` guide cannot be retrieved.

## Framework detection

1. Search for `JestGlobals`, `Jest`, or Jest-Lua runners.
2. Search for `TestEZ`, `TestBootstrap`, `describe(`, and `*.spec` modules.
3. Reuse the existing framework and runner when found.
4. If a referenced package is missing, report the missing dependency instead of inventing a replacement.

## Unit boundary

- Test ModuleScripts on the server DataModel during Play.
- Replace real network calls, DataStores, players, time, randomness, and waits with deterministic fakes.
- Prefer dependency injection and fresh instances per case.
- Derive expectations from the intended contract, not the current result.

## Result integrity

A failure that demonstrates a contract violation is useful evidence. Report the input, expected result, actual result, and contract source. Never delete or weaken a valid test solely to obtain a green run.
