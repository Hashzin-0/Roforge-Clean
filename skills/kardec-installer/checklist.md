# Kardec checklist

- [ ] Identify artifact kind from content, not filename.
- [ ] Confirm platform, version, surface, OS, workspace root and scope.
- [ ] Verify official docs and freshness.
- [ ] Inventory nested files, manifests, hooks, dependencies and symlinks.
- [ ] Inspect read-only; never execute untrusted code.
- [ ] Record provenance, version/commit and hashes where available.
- [ ] Classify findings; block critical malicious behaviour.
- [ ] Map Exact / Equivalent / Partial / Unsupported / Unknown.
- [ ] Preserve resources and disclose semantic loss.
- [ ] Confirm project/user scope and exact destination.
- [ ] Show conflicts, backups, writes, commands, network and permissions.
- [ ] Obtain explicit approval for consequential actions.
- [ ] Write atomically/idempotently; do not overwrite without approval.
- [ ] Validate native format and host discovery.
- [ ] Test harmless invocation; do not run bundled scripts automatically.
- [ ] Report rollback and residual risks.
