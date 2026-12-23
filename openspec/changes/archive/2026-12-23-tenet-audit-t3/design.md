# Design

## Context

See [proposal.md, Why](proposal.md#why) for the motivation. This section states only the facts that
shape the approach.

1. The constraint-validation capability has `implemented-by` `binding`, and contract-store has
   `implemented-by` `contract-store` (`openspec/spec-ids.yaml`). A rule of `openspec/config.yaml`
   says that a spec of a binding capability cites no contract-store requirement and uses no term
   that only such a requirement defines. It states the rule, or it names the shipped file that holds
   the data. The archive holds `manifest/constraints.schema.json` and
   `manifest/<release>/constraints.json` (`CONTENTS` in `scripts/build-archive.ts`).
2. A STO requirement can cite a CNS requirement. STO-060 cites [CNS-007], STO-068 cites [CNS-007]
   and [CNS-008], and STO-069 cites [CNS-027]. Each of these citations stays true after the change.
3. Another rule of `openspec/config.yaml` says that a delta cannot rename or remove a scenario of a
   requirement. A person does it by hand after the archive. OpenSpec 2.4.1 rejects a MODIFIED block
   that omits a scenario that the main spec has.
4. `scripts/coverage.ts` counts a self-test as the check of a scenario when the test name starts with
   the scenario identifier and `:` or a space. Today `npm run coverage:check` prints
   `963 scenarios: 863 checked, 100 by-design, 0 gap`, and `npm run requirements:check` prints
   `192 requirements`.
5. The self-tests that check the rules that move are in `scripts/constraints.ts` and
   `scripts/constraint-reference.ts`. The table of [D6](#d6-the-new-scenarios-and-their-checks)
   lists them. No corpus case and no entry of `openspec/scenario-checks.yaml` cites CNS-014.02.
6. `VERSION` is `0.14.0+oscal.1.2.3`, and the latest release tag is `v0.13.0+oscal.1.2.3`.

## Goals / Non-Goals

**Goals:**

1. Each rule on the content of the manifest has one statement, in contract-store.
2. Each CNS requirement that this change touches states a result that a consumer can observe.
3. No check changes what it checks, and no manifest, schema, corpus or evaluator file changes.

**Non-Goals:**

1. Rules of CNS-008, CNS-011, CNS-012, CNS-015, CNS-017, CNS-018, CNS-025, CNS-026 and CNS-028
   to CNS-030 stay as they are. The issue and its decisions name no rule in them.

## Decisions

### D1: STO-069 stays, and CNS-027 loses its manifest rule

Decision: keep STO-069 and trim the member rule out of CNS-027. Source: the analysis on #250. The
proposed rule of the issue puts manifest content in contract-store. The alternative was to retire
STO-069 and keep CNS-027. It keeps a manifest rule in a binding capability, against tenet 2.

### D2: Every CNS requirement identifier stays

Decision: no CNS requirement is retired. Source: the analysis on #250. The issue says that a retired
CNS identifier breaks bindings, and each touched requirement keeps a consumer rule. So the change
has no v1.0 deadline. CNS-016 keeps the pass and fail rule of an `expect` entry.

### D3: The rules that move, and their new owners

Decision: move the rules that the issue lists, and also the three CNS rules on manifest content
that the issue does not list: the single-or-many rule of CNS-023, the target query rule of CNS-024
and the key field rule of CNS-013. Source: the decision on #250 to move all three, because the
proposed rule of the issue covers them. Each rule goes to the STO requirement that already holds
its subject. Source: the analysis on #250
adds the CNS-010 rule to STO-059 and the CNS-014 rule to STO-069 by tenet 3. The same reason puts
the three other rules in STO-060, which holds the queries of an entry. The alternative was a new STO
requirement for each rule. It adds identifiers and changes no behavior.

| Rule | From | To |
|---|---|---|
| The pattern of a `matches` entry is an I-Regexp | CNS-010 | STO-059 |
| The generation fails for a pattern that it cannot write as an I-Regexp | CNS-010 | STO-059 |
| The element context queries of a single-or-many type are those of its item type | CNS-023 | STO-060 |
| A target query selects only the context node or nodes in it | CNS-024 | STO-060 |
| A key field of an `is-unique` entry selects one value or none | CNS-013 | STO-060 |
| An `index` entry states when its constraint selects nodes in another document | CNS-014 | STO-069 |
| A partial index entry holds the member `remote` | CNS-027 | STO-069 (already there) |
| An `expect` entry holds a test query | CNS-016 | `manifest/constraints.schema.json` (already there) |
| An entry holds context and target queries | CNS-007 | STO-060 (already there) |

STO-059 states the I-Regexp rule for the pattern of a `matches` entry by name. Its text today names
only a regular expression in a query, and its scenarios STO-059.01 and STO-059.02 already check the
pattern of an entry.

### D4: CNS states the selected nodes and names the manifest file

Decision: CNS-006, CNS-007, CNS-023 and CNS-027 state the nodes that each query selects. Source: the
analysis on #250, by tenet 2. Their titles change through RENAMED headers. CNS-006 names
`constraints.json` in `manifest/<release>/`. CNS-007, CNS-014, CNS-016 and CNS-027 name the queries
and members of an entry without a SHALL, because the config rule of Context item 1 lets a binding
spec name the shipped file that holds the data. CNS-010 states the match by RFC 9485 and not the
dialect of the pattern. CNS-024 gets a SHALL on its rule of the same node, as `openspec validate
--strict` requires.

The scenarios CNS-023.01, CNS-027.01 and CNS-027.02 keep their titles. Their WHEN and THEN lines
state the selected nodes, because the old lines used the moved single-or-many rule or said "a
binding runs".

### D5: CNS-014 defines a partial index by the member `partial`

Decision: CNS-014 says that the index of a name is partial when an `index` entry with that name has
`partial` true. Source: the config rule of Context item 1. CNS-015 and CNS-027 use the term
"partial", so CNS must define it without STO-069. `formal/dafny/Spec.dfy` already states the same
rule ("an `index` entry with that name states it").

### D6: The new scenarios and their checks

Each new scenario takes an existing self-test as its check. The build renames the test. No test
changes its code.

| Scenario | File | Test name today | New name prefix |
|---|---|---|---|
| STO-060.03 | `scripts/constraints.ts` | `CNS-023.01: the element context queries of mapping-collection-mappings are those of mapping` | `STO-060.03:` |
| STO-060.04 | `scripts/constraints.ts` | `CNS-024: a target query that selects the array that holds the context node fails the check` | `STO-060.04:` |
| STO-060.05 | `scripts/constraints.ts` | `D7.4: the generation fails for a key field of an is-unique entry that can select several values` | `STO-060.05:` |
| STO-069.03 | `scripts/constraints.ts` | `CNS-014.02: the index entry with a doc() branch states that its index is partial` | `STO-069.03:` |

CNS-023.01 keeps its other self-test, "CNS-023.01: the queries apply to each of the two mappings of
a list, on an array that holds only the mapping".

These tests name a rule that moves, and no scenario. They get the identifier of the new owner, so
that a reader finds the rule:

1. `CNS-010: the generation fails for a pattern that is not an I-Regexp` becomes `STO-059: ...`.
2. `CNS-010: the generation fails for a datatype without a pattern` becomes `STO-059: ...`.
3. `CNS-024: a remote target query that selects the array fails the check` becomes `STO-060: ...`.
4. The comment `// CNS-024: a target query runs on an array ...` in `checkManifest` of
   `scripts/constraints.ts` names STO-060.

After the build, `npm run coverage:check` prints
`967 scenarios: 867 checked, 100 by-design, 0 gap`.

### D7: CNS-014.02 leaves after the archive

Decision: the delta keeps CNS-014.02 without a change, and a person removes it from the main spec
after the archive, in the same pull request. Source: the config rule and the OpenSpec behavior of
Context item 3. So this step cannot be a task of the build, which runs before the archive.

Until that step, the reference evaluator test
`CNS-014.02 and D9: an index with a part in another document is partial, and still checks the local
keys` in `scripts/constraint-reference.ts` keeps its name. So CNS-014.02 has a check in each state,
and `npm run coverage:check` passes before and after the step. The step after the archive does
these edits:

1. Remove the scenario CNS-014.02 from `openspec/specs/constraint-validation/spec.md`.
2. Add a `retired` entry for CNS-014.02 to `openspec/spec-ids.yaml`, with `replaced_by`
   STO-069.03. The reason follows the entry of CNS-007.01: "The scenario describes how the
   constraint manifest is generated, so it moved to the contract-store capability."
3. Rename the reference evaluator test to `STO-069.03 and D9: ...`.
4. Run `npm run coverage:write`. `npm run coverage:check` then prints
   `966 scenarios: 866 checked, 100 by-design, 0 gap`.

### D8: The sync is by hand, and the ledger changes only after the archive

Decision: the build copies each block of the delta specs into the main specs by hand. Source: the
precedent of the archived changes `2026-12-20-tenet-audit-error-model-and-document-parsing` and
`2026-12-22-align-spec-text-with-corpus`. The archive then finds the specs in sync. The change adds
no requirement, so `next` of `CNS` (31) and of `STO` (122) stay. The only ledger edit is the entry
of [D7](#d7-cns-01402-leaves-after-the-archive).

### D9: The formal report names the new owner of the key field rule

Decision: item 14 of section 4, "Prose ambiguities", in `formal/REPORT.md` says "Prose: a key
field of an `is-unique` entry selects one value or none". The build adds "(STO-060)" after "none". Source:
[D3](#d3-the-rules-that-move-and-their-new-owners) moves that prose out of CNS-013. No Dafny file
changes.

### D10: VERSION stays

Decision: `VERSION` stays `0.14.0+oscal.1.2.3`. Source: CONTRIBUTING.md, Version, item 2. The
latest release is `v0.13.0+oscal.1.2.3`, so `VERSION` already holds the minor increment that the
changes since that release share.

## Risks / Trade-offs

1. [Risk] A binding test names CNS-014.02. → The ledger entry gives `replaced_by` STO-069.03, and
   the pin-move issue names it.
2. [Trade-off] CNS-014.02 stays in the main spec between the archive and the step after it. → The
   step is in the same pull request, so no release holds the state between them.
3. [Risk] The edit of `formal/REPORT.md` makes `npm run check` run `formal:check`, which needs the
   pinned Dafny tool. → The tool is in `mise.toml`, and the run proves the same Dafny files as on
   `main`.

## Migration Plan

A binding needs no code change. Its traceability record cites CNS requirement identifiers, and each
of them stays. The pin-move issue of the next release names the new text of the nine CNS
requirements, the four new titles, and the retired scenario CNS-014.02 with its replacement.

## Error handling and testability

The change edits specs, test names and one line of a report. No operation of a script gets a new
failure condition. The checks that the tasks run are the existing checks: `npm run validate`,
`npm run spec-ids`, `npm run requirements:check`, `npm run coverage:check`,
`npm run constraints:self-test` and `npm run reference:self-test`.
