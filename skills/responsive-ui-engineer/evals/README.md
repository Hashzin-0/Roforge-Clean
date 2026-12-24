# Responsive UI Engineer evaluation suite

Run from repository root:
- npm run validate:skills
- npm run evaluate:skills

Positive fixtures cover responsive layout, StyleQuery, safe areas, adaptive input and device testing. Negative fixtures ensure the specialist does not activate for motion-only, inventory-domain, 3D viewer, screenshot reconstruction or broad UI architecture requests.

The runner uses deterministic lexical/structural heuristics. It does not benchmark model reasoning, inspect actual Roblox Studio behavior or replace human evaluation.
