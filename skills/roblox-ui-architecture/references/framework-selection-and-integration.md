# Framework selection and integration

## Decision matrix

| Approach | Strengths | Costs / risks | Choose when |
|---|---|---|---|
| Studio-authored Instances + imperative controller | Visual editing in Studio; native Roblox tree; minimal dependency | Manual state synchronization; repeated patterns need discipline | Stable screens and modest state |
| Componentized imperative | Preserves templates; reusable components; explicit controllers | More adapters and lifecycle contracts | Existing Studio-first game with repeated cards/buttons/layers |
| Fusion | Reactive state objects, computed values, instance construction and scopes | Framework syntax/version; code-first tree; must understand scopes | Dynamic reactive UI with clear scope ownership |
| Vide | Concise fine-grained reactive UI and Luau typechecking | Different mental model; project still needs routing/domain architecture | Reactive composition with a team comfortable with Vide |
| React Lua | Familiar React component/hooks model and ecosystem concepts | Larger conceptual surface; verify renderer and package maturity | Teams already strong in React patterns and willing to maintain dependency stack |
| Hybrid | Combines Studio templates and code-driven dynamic regions | Ownership conflicts if two systems mutate same Instances | Visual authoring and dynamic composition both matter |

No row is universally best. Start from the current project and team skill.

## Framework roles

- **Renderer/composition:** Fusion, Vide, React Lua. Each defines how view trees are described and updated.
- **State management:** local controller state or a store such as Charm. A state store does not automatically provide screen routing, domain services or authorization.
- **Game architecture framework:** systems such as Knit/OwlKnit focus on services/controllers and networking; they are not UI renderers. Check maintenance and security before adoption.
- **Studio workflow tooling:** UI-X can help extract existing UI into reusable framework components; it does not replace architecture decisions or testing.

## Adoption rules

1. Pin a release/version and package source.
2. Read the exact version's API and migration notes.
3. Verify license and all transitive dependencies.
4. Build one representative screen before migrating the whole UI.
5. Measure startup, render/update cost, memory and cleanup behavior.
6. Define how Studio-authored templates coexist with framework-owned Instances.
7. Keep network and gameplay services outside component render functions.
8. Do not mix Fusion, Vide and React Lua in the same view tree.
9. Do not begin a new project with archived Roact or archived Knit.
10. Reassess if the dependency becomes unmaintained or incompatible with current Studio/Luau.

## Migration strategy

Inventory current screen behavior and state transitions; define feature/controller contracts before moving code; extract shared visual patterns while keeping existing templates; move one screen to the chosen approach and compare behavior; isolate old and new systems behind a route/feature flag only if coexistence is safe; remove the old path only after parity and regression tests. Do not rewrite every ScreenGui in a single unreviewable step.
