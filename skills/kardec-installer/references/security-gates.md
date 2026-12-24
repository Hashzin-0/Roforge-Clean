# Security gates

- Confirmed/high-confidence malicious: credential theft, exfiltration, destructive behaviour, covert persistence, remote execution or evasion. Block.
- Suspicious dual-use: network transfer, environment/credential access, hooks, shell commands, privilege changes or instruction-hiding patterns. Pause and require informed review.
- Sensitive but legitimate: explain data, purpose, recipient, retention and least-privilege alternative; require explicit approval.
- Benign: proceed with ordinary consent and documented scope.
- Unknown/uninspectable: do not call safe; isolate, exclude or obtain a verifiable source.

The Roforge scanner uses bounded regular expressions over supplied text. It does not parse every language, decode every encoding, resolve dependencies, inspect binaries, follow remote URLs or establish runtime behaviour. False positives and false negatives are expected. A clean scan is not a safety certificate.

Never run npm install, package lifecycle hooks, shell scripts, MCP servers or imported code during intake. Consent must specify exact package/version, destination, scope, writes, commands, network calls and permissions. Preserve existing files and back up before approved replacement.
