# Example: reward reveal choreography

## Intent

Present a confirmed reward with anticipation, reveal and settle while keeping the reward result authoritative on the server.

## Sequence

1. Server confirms the reward result.
2. Client opens the reward layer and blocks duplicate reveal requests.
3. Container fades/scales into view.
4. Reward icon enters with a short overshoot.
5. Quantity and rarity label appear with a small stagger.
6. Optional CC0 UI sound reinforces the reveal.
7. Final stable state exposes Continue/Close immediately.
8. Reduced-motion mode skips anticipation and stagger but preserves the same reward information.

## Ownership boundary

The client must not decide the reward or grant the item. A finished animation is not proof of a successful grant. If the server response fails, show an error state rather than a reward reveal.

## Motion inventory

| Element | Trigger | Motion | Notes |
|---|---|---|---|
| Overlay | confirmed result | fade in | stop background interaction |
| Reward card | reveal start | scale + slight rise | primary motion |
| Item icon | card entrance | small settle | avoid competing with card |
| Rarity label | card entrance complete | short fade/slide | secondary emphasis |
| Continue | final state | stable/interactive | no delayed availability |

Use TweenService for the finite stages. Use one sequence controller with cancellation and a skip path; do not create independent unowned scripts for every child.
