# O que a equipe observou na LocalizationTable

Dois textos de tela podem parecer distintos para o autor porque têm contextos diferentes, mas uma tabela organizada pela mesma chave não representa duas entradas separadas nesse fluxo. Prefira chaves independentes para sentidos diferentes. A equipe distingue resultados que mediu de hipóteses sobre custo: a existência de uma pausa na interface não comprova o custo relativo de cada método. Estas observações pertencem à revisão da fonte, não são uma garantia da Roblox para todas as versões.

## Sobre esta edição

Recorte documental em inglês da revisão [`0a4956cb1`](https://github.com/Quenty/NevermoreEngine/blob/0a4956cb18d9bc6146f850bdf396c35a90d11c55/src/clienttranslator/docs/engine-behavior.md), de **James Onnen (Quenty) e colaboradores de Nevermore**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MIT](https://github.com/Quenty/NevermoreEngine/blob/0a4956cb18d9bc6146f850bdf396c35a90d11c55/LICENSE.md); o texto da licença acompanha o cofre em `LICENCA-MIT.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Texto selecionado da fonte

## A LocalizationTable keys its entries by translation key alone

Source and context are metadata; they do **not** widen an entry's identity.

- `SetEntryValue(key, sourceA, contextA, ...)` then `SetEntryValue(key, sourceB, contextB, ...)`
  leaves a **single** entry, and it keeps `sourceA`/`contextA`. On an entry that already exists the
  source and context are matched against, not written — the second call updates the value and
  silently discards the new metadata, whether or not it changes a value. There is therefore **no
  targeted call that lands metadata at all**, and `TranslatorService` rebuilds the table for any
  batch that changes some. Pinned by `TranslatorService.spec.lua` ("SetEntryValue leaves an
  existing entry's source and context alone", "queues a write that changes only the source or
  context", "rewrites a key with a new source/context across flushes without duplicating it").

  This was first written down as metadata landing *provided the call also changed a value*, which
  was a guess that read plausibly and was never pinned: the spec behind it went through the rebuild
  path. It cost a silent mirror desync — the mirror recorded metadata the table had refused — until
  a test asserted the source after a value-changing rewrite.
- `SetEntries` **rejects** an array holding two entries that share a key, even with differing
  source and context:

  Despite the "(key,source,context)" wording, same key with *distinct* non-empty contexts still
  collides. With an empty context the check narrows further to the key alone, ignoring source. The
  check also trims surrounding whitespace, so `"ctx"` and `"ctx "` are the same.

`GetEntries` returns what was stored verbatim — no trimming, no normalization — so a
`GetEntries` → mutate → `SetEntries` round trip throws if the array ever holds two entries the
engine considers equal.

**Consequence for this package:** `TranslatorService` holds at most one pending delta per key. The
original design queued per `(key, source, context)` and fed `SetEntries` a duplicate key whenever a
game registered the same key twice (e.g. `collectable.toolUnlocked` written as a collectable name
and again as a generated dialog line), crashing the flush. Pinned by
`TranslatorService.spec.lua` ("entry merging").

## A targeted write leaves the rest of the entry alone

`SetEntryValue` does not disturb the entry's example, and `SetEntryExample` does not disturb its
values. Pinned by `TranslatorService.spec.lua` ("LocalizationTable behavior the targeted writes
rest on"), because `TranslatorService` lands small batches as targeted writes and mirrors the
result rather than reading the table back — a call that clobbered a neighbouring field would put
the mirror permanently out of step with the table, silently.

What is **not** established is whether `SetEntryExample` overwrites source and context in place at
all. It does not need to be: no targeted call lands metadata on its own (see above), so the flush
never asks an example write to carry it; see `design.md` ("Two write regimes").

## Write cost: assumed, not measured

The two write regimes rest on a cost model that was reasoned about rather than profiled:

- every mutating call — `SetEntries` and `SetEntryValue` alike — invalidates the engine's cached
  table contents, so N targeted writes cost N invalidations;
- `SetEntries` additionally re-serializes every entry in the table, so its cost scales with the
  table rather than with the batch.

The symptom that motivated it is real and reproducible — a frame spike each time new text appeared
on screen, on a table holding thousands of entries — but `INVALIDATION_ENTRY_COST` (the ratio
between the two) is a judgment call. If you profile this properly, write the numbers here.

The symptom outlived the first fix in a narrower form: a spike on text the player had not seen
before, and none on repeats. That was not the cost model being wrong, it was a metadata-only write
manufactured per line by `ToTranslationKey`, forcing the rebuild path; see
`design.md` ("…but minting does not ask about context"). Worth remembering as a
diagnostic: `GetLocalizationRebuildCount` climbing once per newly-shown line means something is
queueing a change that cannot be expressed as a targeted write, not that the crossover is
mistuned.

## A translator answers in the language it was built for — and succeeds

This is the subtle one. `LocalizationService:GetTranslatorForPlayerAsync` returns a translator
bound to the **player's Roblox locale**. An in-game language selector does not move that. Asked for
a key it knows, it returns player-locale text and **succeeds**, so a fallback chain that consults
it first silently serves the wrong language after a locale swap.

A translator's locale is readable as `translator.LocaleId`.

## A regional translator resolves values stored under the bare language

A translator for `en-us` answers keys whose entry only carries an `en` value, and reports
`LocaleId = "en-us"` while doing it. Checked against a running game whose table stored every value
under `en`:

This is what makes the loaders' `en`-keyed data readable for a real player at all, so anything
reasoning about whether a key is readable **in a locale** has to reason about the same fallback
set — a queued `en` value blocks a read for `en-us`, even though the entry has nothing queued
under `en-us` (`IsTranslationReadyForLocale`).

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
