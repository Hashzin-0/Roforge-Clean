# Security and client/server boundaries

The client owns presentation and local input. The server owns game-critical decisions and persistent state.

Client may animate local panels, preview/rotate models, show pending state and send requests to interact/equip/buy/claim/activate.

Server validates player identity, target validity/allowlist, distance, enabled state, permissions, ownership, inventory, currency, cooldowns, prerequisites, rate limits and duplicate/idempotency conditions. Server derives authoritative prices, rewards, rarity, stats and unlock calculations.

Never trust client-supplied prices, rewards, rarity, ownership, target permission or distance.

Define narrow RemoteEvent/RemoteFunction contracts. Validate types, bounds and allowed identifiers. Reject unexpected payloads. Apply per-player rate limits for valuable actions. Reuse existing project service boundaries and error conventions.

Client-side ProximityPrompt visibility is not authorization. For raycast-driven interactions, validate the request on the server according to action risk.

Return explicit outcomes: success, target unavailable, out of range, not owned, insufficient currency, cooldown, rate limited, invalid request or internal failure. Do not expose internal traces or sensitive server details.
