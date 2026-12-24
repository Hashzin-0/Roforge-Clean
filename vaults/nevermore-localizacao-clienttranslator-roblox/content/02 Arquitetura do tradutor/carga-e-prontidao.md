# Como o tradutor escolhe sua fonte

Uma tela pode ter a tradução de um termo pronta e ainda aguardar outra. O pacote acompanha essa prontidão por chave; esperar pelo lote inteiro atrasaria textos já disponíveis. Ao trocar o idioma no menu, o tradutor da conta Roblox não muda automaticamente para a escolha local. O projeto compara a compatibilidade antes de aceitar o resultado e só recorre à língua de origem quando necessário.

## Sobre esta edição

Recorte documental em inglês da revisão [`0a4956cb1`](https://github.com/Quenty/NevermoreEngine/blob/0a4956cb18d9bc6146f850bdf396c35a90d11c55/src/clienttranslator/docs/design.md), de **James Onnen (Quenty) e colaboradores de Nevermore**. Seleção, exemplos de aplicação em português e navegação: Roforge. Não é uma tradução integral.

Licença da nota: [MIT](https://github.com/Quenty/NevermoreEngine/blob/0a4956cb18d9bc6146f850bdf396c35a90d11c55/LICENSE.md); o texto da licença acompanha o cofre em `LICENCA-MIT.txt`. Revisão editorial: exemplos em blocos de código, embeds e a navegação do site omitidos. Consulte a fonte fixada para a referência integral.

## Texto selecionado da fonte

## The shape

Loaders only ever *queue*. Everything that touches the `LocalizationTable` goes through
`TranslatorService`.

Every box is a service. A `JSONTranslator` registers its loader on the bag during its own `Init`,
and an `InstanceLocaleLoader` registers its `TemplateProvider` during *its* `Init`, so the standard
initialization chain builds the whole stack and tears it down in reverse. Nothing in it owns
anything below it.

## Locale files are fetched, not replicated

An instance-decoded translator is a folder of per-locale JSON under `ReplicatedStorage`. Left
alone, all of it replicates to every client at join — a game with a dozen languages ships twelve to
a player who reads one. So `InstanceLocaleLoader` reaches its files through a `TemplateProvider`
named for the translator, which on a live server parks them under a `PreventReplication` camera and
replicates name-only tombstones. The client learns which locales exist without their contents, and
fetches the one it needs.

**Why the provider rather than a remote returning the JSON.** A locale file may be a `ModuleScript`
(`decodeLocaleFromInstance` requires it), and a server-only instance returned from a remote arrives
as `nil` — the client has no reference to something it never received. `TemplateProvider`'s
parent-into-`PlayerGui`-then-return is not incidental machinery for meshes; it is the only way to
hand a client an instance it does not have. For the `StringValue` case a remote would move the same
bytes, and would mean rebuilding the request dedup, the pending-promise map, and the locale
manifest the provider already has.

Four consequences worth knowing before changing any of this:

**Loading is asynchronous, but only on a live client.** `TemplateReplicationModesUtils.inferReplicationMode`
returns `SHARED` when `RunService:IsRunning()` is false, and the server path registers its templates
during `Init`, so `PromiseTemplate` resolves synchronously in Studio edit, on the server, and under
the test runner. Loading there behaves exactly as it did before any of this — which is also why
the specs do not exercise the replicated path at all.

**Decode order has to be forced.** The source locale establishes the `Source`/`Context` that every
other locale's values merge onto, and once files are fetched the order they arrive in has nothing
to do with the order they were asked for. Non-source files therefore chain behind
`PromiseSourceLocale` before decoding; the fetches still overlap, only the decode is serialized.

**"No file for this locale" and "not yet" are the same observation.** A client learns the locale set
as tombstones replicate, so concluding absence from an empty set would silently skip a file that
was merely late. `_promiseFileName` waits instead, and a file appearing later re-triggers loading
for any language already requested. A locale that genuinely has no file warns after five seconds
rather than hanging quietly.

**`PromiseLoaded` waits for the source locale**, not just the cloud translator. Acquiring the
translator takes 20–30 seconds and dominates a fetch in practice, so this changes nothing
observable — but it makes "awaited `PromiseLoaded`, so `FormatByKey` works" true by construction
instead of true by luck.

## Readiness is per key, not per batch

The obvious barrier — "wait until the pending writes have flushed" — is wrong, and was the original
bug:

- `PromiseEntriesWritten` answers for the batch pending *when it was called*. Writes queued while
  that flush resolves land in the **next** batch, so the promise can resolve before the data you
  are waiting for exists.
- A caller who asks while nothing is pending gets `Promise.resolved()` — no barrier at all.
- It was also captured once, when the observable was built, so a UI constructed after boot was
  never gated.

So readiness is tracked **per translation key**:

| API | Answers |
|---|---|
| `TranslatorService:IsTranslationReady(key)` | is nothing queued for this key |
| `TranslatorService:ObserveIsTranslationReady(key)` | `false`/`true` as that key's writes land |
| `JSONTranslator:_observeTranslationReady(key)` | the locale the key is readable for, or nil |

None of this is something a consumer should reach for. The `JSONTranslator` one is private; the two
on the service are public only because `JSONTranslator` is a separate class that consumes them, and
their docstrings say as much. Every read path (`ObserveFormatByKey`, `PromiseFormatByKey`,
`FormatByKey`, `ObserveTranslation`) already handles readiness on the caller's behalf.

Key invariants:

- A key **nothing ever registered is ready.** There is nothing to wait for, so an unknown key falls
  through to the fallback instead of hanging forever.
- Not-ready is announced only after the value is stored *and* the flush is scheduled, so a handler
  reacting to it sees state that agrees with it.
- The flush fires ready for every key in the batch — including ones `_applyPendingEntries` skipped
  as already-matching, since their data is in the table either way and a key that never went ready
  would strand its readers.
- A key a handler re-queued *during* the fan-out is skipped, because it is pending again.

### Nothing yields

Readiness is driven by the queue and the flush directly. There are no promises and no waits in the
path — which is the point: a translation read must never block a frame.

## The fallback chain, and why order matters

`JSONTranslator._doTranslation` tries, in order: the cloud translator, the local table translator
for the target locale, then the source translator.

The trap is that a `Translator` **answers in the language it was built for and succeeds**. The
cloud translator is bound to the player's Roblox locale, which a forced locale (a language
selector) does not move — so asked for a key it knows, it returns player-locale text and the chain
stops there, serving the wrong language after a swap.

So a translator is consulted only when `ResolveLocaleUtils.isCompatibleLocale` accepts it for the
locale being translated for. The source translator is exempt: answering in another language is its
whole job.

The local translator is resolved per target locale (`_getLocalTranslator`) rather than read from a
ValueObject that a locale subscription updates. Signal handlers fire **newest-connected first**, so
such a subscription can still hold the previous locale's translator while a reader is translating
for the new one — which rendered the source language permanently when swapping back to an
already-loaded locale.

## Emission rules for `ObserveFormatByKey`

- **Emits immediately on subscribe**, best-effort, rather than withholding until the batch lands. A
  subscriber must never be left blank for a frame.
- **Thereafter emits only on ready.** A locale swap must not flicker a good translation back to a
  source-language fallback while the new locale's data is queued.
- The local translator is deliberately **not** a re-emission source, though `_doTranslation` reads
  it: it swaps at the *start* of a locale change, before that locale's data has landed.

### Rejected: reading the pending queue instead

There is a tempting simplification here, and it was considered and turned down.

During the window between a locale swap and that frame's flush, the new locale's text is already
queued in `_pendingEntries` — we have it, the engine just cannot see it yet. So `_doTranslation`
could grow a rung between the local translator and the source translator that reads the queued
value directly. There would then be no wrong state to suppress, which means the latch, the
first-emission exception, and `Rx.distinct` all delete themselves, and first paint would show real
text instead of the translation key.

The blocker is formatting. A queued value is the raw source string (`"Ciao {name}"`); turning it
into `"Ciao James"` is `Translator:FormatByKey`'s job, and Roblox's formatting is documented but
not simple — it is more than `{param}` substitution. Doing it ourselves for one frame risks output
that differs from the engine's in ways that are silent, locale-specific, and would only show up for
players in the affected languages.

A frame of stale-but-correct text beats a frame of subtly wrong text. The latch stays.

If this is revisited, the deciding question is exactly what `FormatByKey` does beyond parameter
substitution — verify that first (see engine-behavior.md for how), because
everything else about the change is mechanical.

## No mesmo cofre

[[00 Start Here/Home|Índice da coleção]]
