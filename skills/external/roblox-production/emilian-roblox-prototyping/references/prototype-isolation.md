# Prototype isolation checklist

## Environment

- [ ] Correct Studio instance and place confirmed.
- [ ] Unpublished/test place used, or user explicitly approved the target.
- [ ] The experiment cannot affect live players, production data, purchases, entitlements, or analytics.
- [ ] Cleanup and rollback targets are exact and limited to artifacts created by this experiment.

## Namespace

Use a unique slug consistently:

```text
ServerStorage.__Prototype_<slug>
ReplicatedStorage.__Prototype_<slug>
Workspace.__Prototype_<slug>
```

Create only the services/folders actually needed. Do not place unreviewed third-party models in a runnable service.

## Code boundary

- [ ] Production modules never require prototype modules.
- [ ] Prototype modules do not mutate production configuration or schemas.
- [ ] Any production interface consumed by the prototype is named and read-only unless mutation is the exact test subject.
- [ ] Temporary remotes validate callers and payloads even in a prototype.
- [ ] Loops, spawned tasks, events, and temporary instances have deterministic cleanup.
- [ ] Experimental constants are confined to the prototype and enumerated in the report.

## External-state boundary

- [ ] No production DataStore or OrderedDataStore writes.
- [ ] No durable MemoryStore or MessagingService effects beyond a dedicated test namespace.
- [ ] No live product purchase, receipt, entitlement, badge, inventory, group, or moderation action.
- [ ] No real player PII or copied production profile data.
- [ ] Any HTTP endpoint is a purpose-built test target and explicitly authorized.

## Run safety

- [ ] Preconditions and test accounts/data are synthetic.
- [ ] A failed run cannot leave Studio in Play, device simulation, or an altered active place.
- [ ] Instrumentation cannot grant rewards or change the measured behavior unexpectedly.
- [ ] Console errors and warnings are captured rather than ignored.

## Cleanup

- [ ] Play stopped.
- [ ] Simulator and orientation restored.
- [ ] Temporary connections/tasks ended.
- [ ] Prototype folders/remotes/config removed or deliberately retained and disabled.
- [ ] Report lists every retained artifact and why it remains.
