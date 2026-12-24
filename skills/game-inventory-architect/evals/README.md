# Evaluation fixtures

These fixtures check activation boundaries and the presence of essential concepts in the Skill corpus. They are deterministic heuristics, not model-quality benchmarks, exploit tests or Roblox Studio integration tests.

Positive cases cover item/instance modeling, stacking, secure remotes, DataStore/session ownership, creature/egg lifecycle and trade/receipt handling. Negative cases ensure this Skill does not absorb motion, responsive layout, 3D viewing, screenshot reconstruction or broad UI architecture.

Run the repository-level evaluator with npm run evaluate:skills. The per-skill script is available for focused inspection.
