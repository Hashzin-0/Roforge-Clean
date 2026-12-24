"""Cheap preflight before installing PyTorch. Never print credentials."""
import json
import os
import urllib.request
import time

url = os.environ["SUPABASE_URL"].rstrip("/") + "/rest/v1/rpc/training_actions_ready"
key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
request = urllib.request.Request(url, data=b"{}", method="POST", headers={
    "apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json"
})
with urllib.request.urlopen(request, timeout=30) as response:
    ready = json.load(response)
if not isinstance(ready, bool):
    raise ValueError("Resposta inesperada do preflight")
with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
    out.write("ready=" + str(ready).lower() + "\n")
if ready:
    # Leave a five-minute margin before GitHub's six-hour job limit.
    with open(os.environ["GITHUB_ENV"], "a", encoding="utf-8") as out:
        out.write("TRAINING_DEADLINE_UNIX=" + str(int(time.time()) + 21300) + "\n")
print("Fila disponível." if ready else "Sem trabalho elegível.")
