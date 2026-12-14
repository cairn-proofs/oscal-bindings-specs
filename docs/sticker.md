# README sticker for bindings

A binding can show this sticker at the top of its README. The sticker is one badge. The badge shows the text of
`badge` in the traceability record of the binding. The text has three parts:

1. The spec artifact version that the binding pins: the text of `VERSION` in the pinned archive. That version holds
   the contract store release and the OSCAL release, for example `0.11.0+oscal.1.2.3`. The record holds no copy of it.
2. The share of requirements that the binding implements: `<I>% implemented`.
3. The share of corpus cases that the binding passes: `<P>% pass`. When the record states expected failures, the
   text adds their number, for example `(3 expected failures)`. A binding that did not run the corpus has no
   pass part.

For example: `0.11.0+oscal.1.2.3 | 90% implemented | 98% pass (3 expected failures)`.

The first share counts the requirements that the record marks `implemented`, over the requirements that the record does
not mark `not-offered`. The second share counts the cases of the pinned corpus. The badge does not prove that the binding ran the corpus. It shows what the record states, and the
binding checker fails when the committed text is not the text that the other members of the record give.
[SRF-018] defines when a binding can show the sticker.

## Add the sticker

1. Give the record `pin`, a status for each requirement in the requirement index, and `badge`. Run the binding
   checker with `--write`. It writes `badge`.
2. Add this line at the top of the README. Replace each placeholder:

   1. `<owner>/<repo>`: the GitHub owner and the name of the repository of the binding.
   2. `<branch>`: the default branch of the repository.

   ```markdown
   [![oscal-bindings-specs](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2F<owner>%2F<repo>%2F<branch>%2Fopenspec%2Ftraceability.json&query=%24.badge&label=oscal-bindings-specs)](https://github.com/cairn-proofs/oscal-bindings-specs)
   ```

   The URL names the default record path, `openspec/traceability.json`. For another path, encode that path in place of
   `openspec%2Ftraceability.json`.
3. Run the binding checker in the CI of the binding. The CI then fails when `badge` is not the text that the other
   members give, or when `corpus` names a case that the pinned corpus does not hold. The checker does not run the
   corpus, so `corpus` states only the last run that the binding wrote with `--results`.
4. To state a corpus result, run the corpus, and write the identifiers of the failed cases and of the expected
   failures to a JSON file with the arrays `failed` and `expected`. Run the binding checker with `--write --results
   <file>`. It writes `corpus` and `badge`.
5. To move the pin, edit `sha256` in `pin`, and run the install script of the new spec artifact with `--archive <file>`
   or with `OSCAL_SPECS_ARCHIVE` set to the file. The script writes the `pin.archive` URL of the release asset, and
   refreshes `badge`.

The badge shows data that a third-party service, [Shields](https://shields.io), reads from the public repository of the
binding. The contract store needs no access to that repository.

[SRF-018]: ../openspec/specs/binding-surface/spec.md
