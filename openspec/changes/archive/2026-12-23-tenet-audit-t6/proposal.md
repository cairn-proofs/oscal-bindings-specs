# Proposal

## Why

The tenet audit (#238, theme T6) found defects in schema-versioning, binding-surface and
backmatter-builders (#253). Some requirements hold a rule of the contract store, a build mechanism
or a duplicate rule. VER-001 also claims that OSCAL is compatible within a major version, and no
NIST source supports that claim. Tenet 2 says that the contract governs only what a consumer can
observe, and tenet 3 asks for the smallest durable change.

## What Changes

1. The rule that the contract store distributes each release as a tagged archive, with the tag
   `v` and the artifact version, moves from VER-005 to the new contract-store requirement STO-125.
   VER-005 keeps the rule that a binding pins the archive by its hash and verifies the hash. VER-005
   gets a new title. STO-004 cites STO-125 for the release tag.
2. VER-002 keeps the rule that a binding has one active OSCAL release, records it and shows it to
   a consumer. The build mechanism and the sentence "a binding supports the vendored release and
   earlier" leave. VER-002 gets a new title. The scenario VER-002.01, which tests the build
   mechanism, leaves after the archive.
3. The rule "The corpus states one expected result for every binding" moves from VER-007 to
   STO-003. VER-007 keeps the rule that a binding records its expected failures in its own
   repository.
4. VER-001 keeps one namespace for each OSCAL major version, with its two scenarios. The claim that
   OSCAL is backward-compatible within a major version leaves. The text points to the NIST
   statement that a MAJOR increment marks an incompatible model change.
5. **BREAKING** SRF-015 points to the traceability schema and keeps two facts that the schema cannot
   state: `VERSION` of the archive that `pin.sha256` fixes gives the version, and `pin.sha256`, not
   the URL, fixes the content. SRF-021 retires, and its two scenarios move to SRF-015. SRF-015 gets
   a new title.
6. **BREAKING** SRF-004 retires and folds into SRF-016, which already accepts only the identifiers
   of the requirement index. SRF-016 states that an identifier that an operation entry cites names
   a requirement in the index. The retired-identifier scenario SRF-004.02 moves to SRF-016.
7. **BREAKING** BMB-005 retires. BMB-001, BMB-002 and BMB-003 each state the constraint manifest
   rule for their own builder. The scenario of the hash moves to BMB-001, and the scenario of the
   resource moves to BMB-003. BMB-001 no longer names the choice between a named form and a string
   form of the algorithm, because that choice is the idiom of each binding.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `schema-versioning`: VER-001, VER-002, VER-005 and VER-007 change. VER-002 and VER-005 get new
  titles.
- `binding-surface`: SRF-004 and SRF-021 are removed. SRF-015 gets a new title and the scenarios
  of SRF-021. SRF-016 gets the rule and the scenario SRF-004.02.
- `backmatter-builders`: BMB-005 is removed. BMB-001, BMB-002 and BMB-003 state the constraint
  manifest rule, and BMB-001 and BMB-003 get the scenarios of BMB-005.
- `contract-store`: STO-125 is added. STO-003 gets the corpus rule of VER-007. STO-004 and STO-057
  cite the new owners of the rules.

## Impact

1. Specs: the four spec files of the modified capabilities. The Purpose of schema-versioning and
   of binding-surface changes by hand.
2. Generated index: `openspec/requirements.json` loses SRF-004, SRF-021 and BMB-005 and gets the
   new titles of VER-002, VER-005 and SRF-015. It then holds 182 requirements in place of 185.
3. Ledger: `openspec/spec-ids.yaml` gets three retired requirements and five retired scenarios.
   `next` of `STO` becomes 126.
4. `openspec/oscal-classification.yaml` loses SRF-004, SRF-021 and BMB-005.
   `openspec/scenario-checks.yaml` gets `by-design` entries for STO-125.01 and STO-125.02.
   `openspec/coverage.json` is regenerated.
5. Corpus: two cases in `corpus/1.2.3/cases.json` cite the moved BMB scenarios, and two notes stop
   citing VER-007 for the corpus rule. No input and no expected output changes.
6. Scripts: five self-test names in `scripts/requirements.ts` and `scripts/traceability.ts` and
   three comments change. The binding checker `templates/binding/bin/check-binding.mjs` is
   regenerated. No check changes what it checks.
7. Documents: `AGENTS.md`, `CONTRIBUTING.md`, `openspec/config.yaml` and
   `templates/binding/AGENTS.md` cite the new owners of the rules.
8. Bindings: a break. A binding traceability record that cites SRF-004, SRF-021 or BMB-005 changes
   the citation. The ledger names the replacement of each. The binding gets the new text through
   the pin-move issue of the next release. `VERSION` stays `0.14.0+oscal.1.2.3`, the same release
   as the other tenet audit changes.
