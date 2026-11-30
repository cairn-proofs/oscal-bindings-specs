# Design

## Context

See [proposal.md](proposal.md) and the archived change `add-binding-conformance-sticker`.

A binding keeps its pin in four places: a source constant, `spec-pin.json`, the variables at the top of the hook, and
the arguments of the install script. A badge service reads one JSON file with one query, so a badge cannot show a
computed number unless a file holds that number.

The corpus covers about half of the scenarios, so a pass share alone says little about how much of the contract a
binding implements. A binding says that itself. The two bindings that exist already keep a list of the scenarios of the
pinned artifact that they cover or that do not apply, each with a reason.

## Goals / Non-Goals

**Goals:**

1. One badge shows the pinned version, how much of the contract the binding implements, and the corpus pass share.
2. A binding needs no particular CI workflow.
3. A pin move edits one file and runs one command.

**Non-Goals:**

1. A workflow, a runner or a service that the contract store provides.
2. Proof that a binding ran the corpus. The record is committed data that the binding states.
3. A binding-runnable check for the requirements that the corpus does not cover. The badge states what it measures.
4. A `not-applicable` status. A binding that cannot implement a requirement says `not-implemented`.

## Decisions

1. **One file: the record.** The record exists in each binding, and the hook checks it against a JSON Schema. Format 2
   adds `pin`, `requirements`, `corpus` and `badge`, and keeps `operations`.
2. **The ledger says who implements each capability.** Each prefix entry holds `implemented-by`, with the value
   `binding` or `contract-store`. The identifier check fails when it is missing, so a new capability forces the
   decision. The index lists only the requirements of the capabilities that a binding implements, so the denominator
   of the implemented share is the number of index entries. No list is new: the ledger already has one entry for
   each capability.
3. **A status for each requirement.** The record maps each requirement that a binding implements to `implemented` or
   `not-implemented`. The checker fails on a missing status, so a pin move that brings a new requirement forces a
   decision. An operation entry cites requirements that define the operation. Cross-cutting requirements, such as
   the error categories, define no operation, so the citations alone cannot give the share.
4. **A cited requirement is implemented.** An entry that cites a requirement while the status says `not-implemented`
   is a contradiction, and the record is invalid.
5. **The badge is a string in the record.** A Shields dynamic JSON badge reads one value with one query (`$.badge`).
   The checker derives the string, and the checks fail when the committed string differs, as for
   `openspec/requirements.json`. A Shields badge has two cells, so the three signals are parts of the message. The
   form is `0.10.0+oscal.1.2.3 | 90% implemented | 98% pass (3 expected failures)`.
6. **Both shares round down.** A share of 100% then means all.
7. **`corpus` is optional.** It holds the case count, the failed cases and the expected failures. A binding that never
   ran the corpus omits it, and the badge omits the pass part. The checker compares the count and the identifiers with
   the pinned corpus, so a record that a pin move left behind fails.
8. **Expected failures leave the pass share and stay visible.** The pass share is `(cases - failed - expected) /
   (cases - expected)`. A binding keeps its expected failures in its own repository ([VER-007]). The record lists the
   case identifiers, and the badge shows the count when it is not zero. A failure that is not expected lowers the
   share.
9. **No `source` member.** The binding would state it, so it proves nothing. A binding that runs the checker in its CI
   keeps `badge` true to the other members, and `corpus` true to the pinned corpus. The checker does not run the corpus,
   so `corpus` states the last run that the binding wrote (Non-Goal 2).
10. **The checker writes the derived members.** `--write` rewrites `badge`. `--results <file>` also rewrites `corpus`
    from the failed and expected case identifiers. The file can come from any runner.
11. **The hook and the install script read the pin from the record.** The script stays the one command for a pin
    move. It needs no argument, except at the first install.
12. **A record cannot cite a requirement that the contract store implements.** The index has no entry for it, so
    [SRF-004] rejects it as it rejects a retired identifier. The index needs no `implemented-by` member.
13. **Retire [SRF-008] and [SRF-009].** Scenario titles cannot change in place. The new requirements have new
    identifiers, and the ledger records the replacement.
14. **Homes.** The requirements that a binding meets go to `binding-surface`. The requirements for the checker, the
    index, the ledger, the sticker file and the hook go to `contract-store`.
15. **Checks.** Self-tests cover the ledger flag, the index mark, the badge, the statuses and the corpus rules. The
    scenarios about the process of a binding repository go to `by-design`.

16. **The authoring rules explain `implemented-by`, and the template leaves that rule out.** The rule for choosing the
    value goes in `openspec/config.yaml`, next to the other rules for a new capability. A binding ledger has no
    `implemented-by`, so the rule would be wrong in a binding. [STO-058] lets the contract store mark an entry of its
    config as its own, and the generator leaves the entry out of the template. The contract store config can then hold
    rules that apply to it only. The check still fails when a shared entry changes and the template does not follow.
17. **The spec artifact holds what a binding needs, and nothing else.** A binding needs a spec only when the binding
    meets it. The archive holds the specs of the capabilities that a binding implements ([STO-066]), and no
    contract-store spec. A planning agent can still read the contract-store spec in the repository.
18. **No shipped file cites a contract-store requirement ([STO-067]).** A contract-store requirement can cite a binding
    requirement, because the contract store depends on the contract. The other direction makes a binding read a spec
    that is not in its archive. The check reads each Markdown and JSON file of the archive. The binding checker
    applies the same rule to the specs of a binding ([STO-056]).
19. **Each citation of a contract-store requirement in a binding spec is resolved in one of three ways:**
    1. A rule that a consumer applies moves to `generated-models`. [STO-019] becomes [GEN-004], the validity of the
       naming manifest. The consumer half of [STO-016] and [STO-020] goes to [GEN-001] and [GEN-004]. [STO-042]
       becomes [GEN-005]. [STO-047] becomes [GEN-006]. The `by-design` reasons of [STO-042] say that no store script
       can observe the rule, which shows that a binding implements it. The casing sentence of [STO-018] and the
       scenario [STO-038.02] are binding rules too. The sentence moves into [GEN-005], and [STO-018] keeps the rule for
       the manifest. [STO-038.02] is retired by hand after the archive, with `replaced_by` [GEN-005.01], because a
       delta cannot remove a scenario. [GEN-003] no longer makes a consumer check that pointers resolve and that
       property names are keys at their pointer ([STO-021]). That narrowing is deliberate. The contract store checks
       the committed manifest, and a binding reads only that manifest and the schema it is built for. [GEN-001] and
       [GEN-004] keep the checks that a consumer can make without the whole schema tree.
    2. A citation that only names data of the naming manifest becomes a statement of what a binding does, in the
       binding spec, and the contract-store requirement cites it. A fact that a binding needs is stated once. [GEN-005]
       states how a consumer finds an entry by its `sites` (RFC 6901, with `~0` and `~1`, and no percent-encoding), and
       names `names.json`. [PRS-009], [PRS-013] and [PRS-014] state the open or closed kind, the body field and the
       distinguishing property, and [ELV-002] states that each entry has a kind. [CNS-006] names `constraints.json`.
       In return, [STO-015] cites [GEN-005], [STO-017] cites [PRS-013], [PRS-014], [PRS-009] and [GEN-006], [STO-037]
       cites [PRS-013], and [STO-044] cites [PRS-009]. A binding spec then needs no schema description and no new
       kind of requirement. The test for `implemented-by` is one question: must a binding do or avoid something to meet the
       requirement? A requirement that has both kinds of sentence is split.
    3. A definition that a binding needs moves into the binding spec, and the contract-store requirement cites it. The
       three groups of queries move into [CNS-007], and [STO-060] cites [CNS-007]. [PRS-024] states its rule, so its
       citation of [STO-040] goes.
20. **A rule about what the manifest holds moves to the contract store.** [CNS-009] states which element context queries
    an entry has. A binding cannot change that, so it would count toward the badge for nothing. It becomes [STO-068].
    The result that a binding observes, a standalone property that a parent entry allows, becomes a scenario of
    [CNS-018], and the corpus case cites that scenario.
21. **The split of the contract store stays.** The first split sorted requirements by who carries them out, and that
    rule was right. It missed the requirements that hold a rule for the contract store and a rule for a binding. This
    change moves the binding half of each, as the change that split [STO-040] did.

22. **MDL and NAM are `implemented-by` `contract-store`.** Their capabilities have no spec in `openspec/specs/`, and
    their requirements are all retired into `contract-store` or `generated-models`. The value `binding` would make
    [STO-066] require two spec files that do not exist. A shipped spec then cannot cite a retired `MDL` or `NAM`
    identifier, so [SRF-004.02] uses the retired binding identifier [YML-011] as its example.
23. **A retired requirement points to the identifier that a binding cites.** [CNS-009] has `replaced_by` [CNS-018], as
    its Migration says, not [STO-068], which a binding must not cite ([STO-056]). The `replaced_by` of the older entries
    for [STO-019], [STO-042] and [STO-047] (`NAM-003`, `MDL-009` and `MDL-003`) follow them to [GEN-004], [GEN-005]
    and [GEN-006], so that no entry points at a retired identifier. The `replaced_by` of [SRF-008] is [STO-062], which
    records where the rule went. It is history, and a binding cites [SRF-018] where it cited [SRF-009].
24. **A shared rule: a binding spec does not depend on a contract-store requirement in any way.** It does not cite one,
    and it does not use a term or a rule that only such a requirement defines. It states the rule, or it names the
    shipped file that holds the data. The rule goes in the shared entries of `openspec/config.yaml` (task 3.3). The
    checks of [STO-056] and [STO-067] see citations and paths. They cannot see a term, so the rule rests on review.
25. **The corpus result rules have their own requirement.** [SRF-019] states that `cases` equals the corpus size and
    that `failed` and `expected` hold distinct case identifiers. [STO-064] cites it, so a binding that reads the
    shipped specs sees the rule that the checker applies. The implemented share is 0 when the record has no status
    ([SRF-017]), because the first install writes a record before any status exists.
26. **The archive lists the specs that it must hold.** `CONTENTS` stays a literal array, so the build compares its spec
    paths with the capabilities that the ledger marks `binding` and fails on a difference ([STO-066.03]). A new binding
    capability then cannot miss the archive.
27. **The record holds no version.** `pin.sha256` fixes the archive, and `VERSION` of the archive gives the version.
    The badge takes the version from there, so a pin move edits `archive` and `sha256` only, and a version in the
    record cannot differ from the pinned archive. The workflow `pin-move-check.yml` needs no version either: it compares
    `pin.sha256`, read through the API, with the `SHA256SUMS` of each release, so a pin move does not change the call.

## Risks / Trade-offs

1. [A binding can state a status or a corpus result that it did not produce.] → The checker compares the structure
   with the pinned index and corpus. The README tells a binding to run the checker in its CI.
2. [Only about half of the scenarios have a corpus case, so `implemented` rests on the word of the binding for the rest.]
   → The badge says `implemented`, not `conformant`, and the pass share measures the corpus only. A later change can
   add corpus cases for the requirements that have none.
3. [The classification of a requirement as implemented by a binding can be wrong.] → The ledger value is reviewed with the
   ledger, and a requirement can move to another capability.
4. [A format 2 record is not valid under a contract store that pins format 1.] → Each version checks the record against
   its own JSON Schema. A binding moves to format 2 with the pin move that brings the schema.
5. [A binding must give a status to each requirement.] → About 100 statuses is a one-time cost, and a binding with a
   list of the scenarios that do not apply can derive most of them.
6. [A binding that cites a retired contract-store requirement, or a contract-store requirement in its own specs, fails
   the binding checker after the pin move.] → The ledger records each replacement. The pin-move issue names the
   moved requirements.

[SRF-003]: ../../specs/binding-surface/spec.md
[SRF-004]: ../../specs/binding-surface/spec.md
[SRF-008]: ../../specs/binding-surface/spec.md
[SRF-009]: ../../specs/binding-surface/spec.md
[STO-058]: ../../specs/contract-store/spec.md
[VER-007]: ../../specs/schema-versioning/spec.md
[STO-016]: ../../specs/contract-store/spec.md
[STO-019]: ../../specs/contract-store/spec.md
[STO-020]: ../../specs/contract-store/spec.md
[STO-040]: ../../specs/contract-store/spec.md
[STO-042]: ../../specs/contract-store/spec.md
[STO-047]: ../../specs/contract-store/spec.md
[STO-056]: ../../specs/contract-store/spec.md
[STO-060]: ../../specs/contract-store/spec.md
[STO-066]: ../../specs/contract-store/spec.md
[STO-018]: ../../specs/contract-store/spec.md
[STO-021]: ../../specs/contract-store/spec.md
[STO-038.02]: ../../specs/contract-store/spec.md
[STO-064]: ../../specs/contract-store/spec.md
[STO-066.03]: ../../specs/contract-store/spec.md
[STO-015]: ../../specs/contract-store/spec.md
[STO-017]: ../../specs/contract-store/spec.md
[STO-037]: ../../specs/contract-store/spec.md
[STO-044]: ../../specs/contract-store/spec.md
[CNS-006]: ../../specs/constraint-validation/spec.md
[SRF-004.02]: ../../specs/binding-surface/spec.md
[SRF-017]: ../../specs/binding-surface/spec.md
[SRF-018]: ../../specs/binding-surface/spec.md
[SRF-019]: ../../specs/binding-surface/spec.md
[YML-011]: ../../specs/yaml-documents/spec.md
[GEN-003]: ../../specs/generated-models/spec.md
[GEN-005.01]: ../../specs/generated-models/spec.md
[STO-067]: ../../specs/contract-store/spec.md
[GEN-001]: ../../specs/generated-models/spec.md
[GEN-004]: ../../specs/generated-models/spec.md
[GEN-005]: ../../specs/generated-models/spec.md
[GEN-006]: ../../specs/generated-models/spec.md
[PRS-009]: ../../specs/document-parsing/spec.md
[PRS-013]: ../../specs/document-parsing/spec.md
[PRS-014]: ../../specs/document-parsing/spec.md
[PRS-024]: ../../specs/document-parsing/spec.md
[ELV-002]: ../../specs/element-validation/spec.md
[CNS-007]: ../../specs/constraint-validation/spec.md
[CNS-009]: ../../specs/constraint-validation/spec.md
[CNS-018]: ../../specs/constraint-validation/spec.md
[STO-068]: ../../specs/contract-store/spec.md
