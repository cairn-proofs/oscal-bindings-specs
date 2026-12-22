# Proposal

## Why

PRR-041 and PRS-027 do not state their result at two edges, and the corpus does not test them
([#306]). PRR-041 lists three parse faults as exceptions, so a reader can think that each other
parse failure gives the resolution error, also a YAML failure that gives no parsed value ([#261]).
PRS-027 names "a JSON text" as its input, so a reader can think that a YAML parse error never
carries the version property ([#296]). Some scenarios of PRR-027 and PRR-041 have only a self-test,
so a binding that compares versions as strings passes the corpus ([#298]).

## What Changes

1. PRR-041 applies to an imported document only when its parse error carries the version property
   of PRS-027. The list of exceptions goes away. A new scenario states that an imported YAML
   document that is not well-formed gives the parse-error category. Source: the disposition of
   [#261], items 1 and 2.
2. Condition 1 of PRS-027 covers the JSON text of YML-005 for a YAML input. Source: the disposition
   of [#296], which chose reading A because YML-005 defines the YAML result as the JSON parse
   result.
3. A new scenario of YML-005 states that a YAML document of another major version gives a parse
   error with the version property. Source: [#296], request 2, and [#306], which allow PRS-027 or
   YML-005. YML-005 is a conditional requirement in `openspec/conditional-requirements.yaml`, so a
   binding with no YAML gives it the status `not-offered`. PRS-027 is not conditional.
4. The corpus field `expected-version-property` is allowed on a `yaml-parse` case, and one
   `yaml-parse` case uses it. Source: the disposition of [#296], item 3.
5. New `resolve-profile` cases:
   1. One case each for PRR-027.05, PRR-027.06 and PRR-027.07. Source: the disposition of
      [#298], item 2.
   2. One case that imports a catalog with `oscal-version` `2.0.0-rc1`, and cites PRR-041.02.
      Source: the disposition of [#298], item 2.
   3. One case for the new scenario of PRR-041. Source: item 1 of this list. A corpus case tests
      each binding, and a self-test tests only the store oracle.
   4. One case that imports a valid YAML catalog of `oscal-version` `2.0.0`, for a binding with
      YAML, and cites PRR-041.07. Source: the disposition of [#296], request 2, and the stated
      dependence of PRR-041 and PRS-027 for an imported YAML document.
   5. One case with an insert marker in a `title`, a `MarkupLine` member, that cites PRR-053.01.
      Source: [#306] and the disposition of [#261], item 3.
6. The corpus gets no case for PRR-041.01 and PRR-041.03. Source: the disposition of [#298], item
   3. The `resolve-profile` runner parses the profile first, and PRS-026 rejects a profile with
   `oscal-version` `2.0.0` or `2.0.0-rc1` at that parse. Their self-tests in
   `scripts/profile-resolver.ts` stay the only check.

No change is **BREAKING**. The store oracles `scripts/reference-resolver.ts` and
`scripts/profile-resolver.ts` already give the results that the new text states. No change needs
an entry in `openspec/oscal-departures.yaml`, because NIST sets no rule for a parse failure of an
imported document or for the version property.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `profile-resolution`: PRR-041 reads the declared version of an imported document from the
   version property of PRS-027, and gets the scenarios PRR-041.06 and PRR-041.07.
2. `document-parsing`: condition 1 of PRS-027 covers the JSON text of a YAML input.
3. `yaml-documents`: YML-005 gets the scenario YML-005.06.

## Impact

1. Specs: `openspec/specs/profile-resolution/spec.md`, `openspec/specs/document-parsing/spec.md`
   and `openspec/specs/yaml-documents/spec.md`. Generated: `openspec/requirements.json` and
   `openspec/coverage.json`.
2. Tooling: check 23 of `scripts/check-corpus.ts` and its self-tests.
3. Corpus: `corpus/1.2.3/cases.json`, new documents in `documents/resolution/` and
   `documents/invalid/`, their entries in `document-register.yaml`, new files in `expected/`, the
   generated `README.md` files, and the text of `expected-version-property` and `yaml-parse` in
   `corpus/1.2.3/README.md`.
4. Bindings: a corpus runner that reads `expected-version-property` only on a `parse` case must
   read it on a `yaml-parse` case too. The pin-move issue of each binding names this.
5. `VERSION` stays `0.14.0+oscal.1.2.3`. It is one minor step above the latest release
   `v0.13.0+oscal.1.2.3`, and changes between two releases share one increment (CONTRIBUTING.md,
   "Version", item 2).

[#261]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/261
[#296]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/296
[#298]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/298
[#306]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/306
