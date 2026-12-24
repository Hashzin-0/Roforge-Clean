# Asset catalog schema

Use one durable record per semantic asset. Keep the semantic key stable when a numeric content ID changes.

## Required record

| Field | Meaning |
| --- | --- |
| `key` | Stable project key such as `audio.ui.button_click` |
| `category` / `subcategory` | Taxonomy from the category guide |
| `assetType` | Exact Roblox/tool type used by the consumer |
| `contentId` | Verified content ID string; omit while still a candidate |
| `name` | Human-readable asset name |
| `status` | `candidate`, `quarantined`, `approved`, `rejected`, `deprecated`, or `blocked` |
| `source` | Scope, query or generation brief, result/source URL when available, creator identity |
| `destination` | Experience/universe and owning user/group identity |
| `acquisition` | Free/paid/custom, observed price, purchase state, and date observed |
| `rights` | Verification state, evidence, verifier, date, intended use, restrictions |
| `security` | Script/remote/package findings and review outcome |
| `performance` | Relevant size, count, memory, render, physics, or audio observations |
| `integration` | Studio path, consumers, fallback, and preload priority |
| `review` | Reviewer, date, checks performed, decision, and notes |
| `history` | Previous IDs, replacement reason, migration date, rollback note |

## Example shape

This is a structural example, not an approved asset entry. Do not replace the sentinel values until the corresponding evidence exists.

```json
{
  "key": "audio.ui.button_click",
  "category": "audio",
  "subcategory": "ui",
  "assetType": "Audio",
  "contentId": null,
  "name": "Button Click",
  "status": "candidate",
  "source": {
    "scope": "group",
    "query": "short button click",
    "creatorId": null,
    "creatorName": null,
    "sourceUrl": null,
    "generationBrief": null
  },
  "destination": {
    "universeId": null,
    "creatorType": "Group",
    "creatorId": null,
    "creatorName": null
  },
  "acquisition": {
    "kind": "unknown",
    "priceCentsObserved": null,
    "purchaseState": "not_required_or_not_started",
    "observedAt": null
  },
  "rights": {
    "status": "pending",
    "intendedUse": "in_experience_audio",
    "evidence": [],
    "verifiedBy": null,
    "verifiedAt": null,
    "restrictions": []
  },
  "security": {
    "reviewed": false,
    "luaSourceContainers": null,
    "remotes": null,
    "packageLinks": null,
    "notes": []
  },
  "performance": {
    "measurements": {},
    "targetDevices": ["desktop", "mobile"],
    "notes": []
  },
  "integration": {
    "studioPath": null,
    "consumers": [],
    "fallbackKey": null,
    "preloadPriority": "none"
  },
  "review": {
    "reviewedBy": null,
    "reviewedAt": null,
    "checks": [],
    "decision": "pending",
    "notes": []
  },
  "history": []
}
```

## Evidence rules

- `contentId` is a string so large numeric IDs are never rounded by JSON tooling.
- `rights.status = "verified"` requires a concrete evidence entry and verification date.
- Creator identity and destination identity are separate; do not infer one from the other.
- Record price with the observation date because price and availability can change.
- Thumbnail review belongs in `review.checks`; it does not satisfy security or rights review.
- Record rejected candidates and reasons when that decision will prevent repeated unsafe searches.
- Do not put API keys, cookies, private credentials, or personal notes in the catalog.

## Recommended library views

Generate views from the catalog rather than duplicating sources of truth:

- semantic key to content ID for runtime configuration;
- category and subcategory index for developers;
- unverified/blocked report for production readiness;
- deprecated ID and consumer report for migrations;
- preload list containing only approved, critical assets.
