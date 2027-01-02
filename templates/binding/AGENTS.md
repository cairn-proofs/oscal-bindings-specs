<!-- BEGIN oscal-bindings-specs -->
## OSCAL bindings contract store

The contract store owns the text between the two marker lines of this block. The install script rewrites the block on
each run, so do not edit it. Write the notes of this binding outside the markers. The block comes from
`templates/binding/AGENTS.md` of the spec artifact that this binding pins.

A citation such as [PRS-001] names a requirement that this binding implements. It resolves in `openspec/specs/` of the
pinned spec artifact. The spec artifact holds the specs of the capabilities that a binding implements, and no other
spec. Do not cite a requirement that the contract store implements.

### The contract store and this binding

1. The contract store,
   [cairn-proofs/oscal-bindings-specs](https://github.com/cairn-proofs/oscal-bindings-specs), holds the
   language-neutral contract: the capability specs, the vendored NIST OSCAL JSON Schema, the naming manifest, the
   conformance corpus and the binding templates. It holds no binding code.
2. This binding implements the contract in one programming language. It holds its code, its binding-local
   requirements, its traceability record and its expected conformance failures.
3. Dependencies go from this binding to the contract store, never back. Do not put the state of this binding in the
   contract store: no defect, no expected failure, no supported version, and no link to an issue of this binding.

### How this binding reads the contract store

1. Builds, conformance runs and checks use only the release archive that this binding pins by its sha256 [VER-005].
   Do not read the `main` branch of the contract store. The archive file can be at any path, in this repository or
   outside it. `OSCAL_SPECS_ARCHIVE` names the file for the pre-commit hook, and `--archive` names it for the install
   script.
2. Do not copy a contract file of the contract store into this binding and edit it. The schemas, the manifest and the
   corpus come from the pinned archive without change.
3. No step of an install, of a pin move or of a build needs a clone of the contract store, and none needs a checkout
   of a tag.
4. A departure identifier, such as `D-008`, is the `id` of an entry of `docs/oscal-departures.json` of the pinned
   archive. The member `departures` of the requirement index, the member `departure` of a manifest entry or of a
   corpus case, and the departure of a structured entry [ERR-017] hold such identifiers. The entry holds each member
   of the departure, with its reason. `docs/oscal-departures.md` is its readable form.

### The contract rules that this binding follows

1. A contract requirement defines each public operation, or the operation is binding-local [SRF-001]. A
   binding-local operation adds no contract behavior [SRF-002].
2. A binding-local requirement is in `openspec/specs/` of this binding. Its identifier uses a prefix of this binding
   from `openspec/spec-ids.yaml`, never a prefix of the contract store [SRF-010].
3. The traceability record, `openspec/traceability.json` by default, holds one entry for each public operation
   [SRF-003]. Each contract identifier in it is in the requirement index of the pinned archive [SRF-016].
4. The record also holds `pin`, a status for each requirement in the index [SRF-016], the `badge` text [SRF-017], and
   optionally the result of the corpus [SRF-019]. `pin` is the only place that holds the pin of this binding.
   `pin.archive` is the URL of the release asset that holds the pinned archive [SRF-015], and `pin.sha256` fixes the
   content. The workflow `pin-move-check.yml` compares `pin.sha256` with the hashes that each release publishes.
   The conformance report, `docs/conformance.md` or the path in the member `report`, restates the record. This binding
   keeps it at that path [SRF-025].
5. This binding keeps its expected conformance failures in its own repository [VER-007].
6. This binding can run the evaluator that the pinned archive ships in `evaluator/<language>/`. A JavaScript or Python
   binding keeps the files of its copy with no change, and gives the `language` and the `path` of the copy in the member
   `evaluator` of the record. On each pin move, copy the directory again. Do not edit a file of the copy [SRF-020]. A Go
   binding requires the module `github.com/cairn-proofs/oscal-bindings-specs/evaluator/go` at the version of the pin, with
   no `replace` directive, and keeps no `go.work` file and no `vendor/` copy of the module at its root [SRF-024]. It
   commits `go.mod` and `go.sum`, and gives `language` `go` and the module `version` in the member `evaluator`, with no
   `path` [SRF-023].

### Where a change goes

1. A change to the code of this binding, or to a binding-local requirement that meets [SRF-002], is a change in this
   repository.
2. A change to the contract goes to the
   [contract store issue tracker](https://github.com/cairn-proofs/oscal-bindings-specs/issues). Examples: an
   operation that does not meet [SRF-002], a defect in a contract store spec, the corpus or the manifest, and a rule
   that this binding cannot meet. Do not work around the contract in this binding.
3. A binding-local operation that another binding also needs goes to the contract store issue tracker for promotion.
   When a pinned release defines it, follow [SRF-005].
4. A pin move has these steps:
   1. Edit `sha256` in `pin`.
   2. Run `templates/binding/bin/install.sh` of the new spec artifact. Give it `--archive <new file>`, or set
      `OSCAL_SPECS_ARCHIVE` to the new file. Give no `--sha256`. Give the same `--record`, `--hooks-dir` and
      `--openspec` options as the first install. When the first install gave `--store-dir`, give another directory,
      because a store directory holds the store of one release. The script writes the new `pin.archive` URL, this
      block, and the pre-commit hook.
   3. With `--openspec`, set the `id` of the `references` entry in `openspec/config.yaml` to the store id that the
      script prints.
   4. Give a status to each new requirement, and apply the requirements of the new release. Give `not-offered`, as
      [SRF-016] states, to each conditional requirement of a feature that this binding does not offer, also when the
      requirement is not new.
   5. Run the script again to refresh `badge` and to write the conformance report. Commit the report.

### Checks before each commit

The pre-commit hook reads `pin.sha256` from the staged record, and verifies the archive file that `OSCAL_SPECS_ARCHIVE`
names by that hash. The hook fails when the variable is not set or names no file. Its message holds the `pin.archive`
URL. Then it runs the binding checker of that archive on the staged files. When the staged files hold
`openspec/spec-ids.yaml`, it also runs `openspec validate --all --strict`. The binding checker checks the traceability
record: its contract identifiers, its statuses, its corpus result and its badge. It also checks the conformance report,
`docs/conformance.md` by default, which restates the record. It also checks each sticker of `docs/sticker.md` in
`README.md`: the badge reads the record and links to the report [SRF-018]. For a binding that has
`openspec/spec-ids.yaml`, it also
applies the identifier rules of the contract store to the specs of this binding. Each failure starts with the name of
its rule. Fix the cause. Run the checker with `--write` to refresh `badge` and to write the report, and commit the
report with the record. Do not skip the hook with `--no-verify`.

### When this binding uses OpenSpec

This section applies when this binding has `openspec/spec-ids.yaml`.

1. Setup: run the install script with `--openspec`. It writes `openspec/spec-ids.yaml` and a scaffold
   `openspec/config.yaml` when they do not exist. It also registers the pinned archive as an OpenSpec store.
2. Work against the pinned version: the `references` entry of `openspec/config.yaml` names the store id of the pinned
   archive. The install script prints the id. Do not use a git clone of the contract store for a released version.
3. Work against another released version, such as the planning of a pin move: register the archive of that release
   under its own store id, and reference that id for the planning. `README.md` of the templates gives the commands.
4. The binding checker enforces these authoring rules:
   1. Each requirement heading and each scenario heading holds its identifier.
   2. `next` in the ledger is above the number of each requirement of its prefix. A new requirement and a new scenario
      take the next numbers.
   3. Each capability has one prefix. A prefix of the contract store is not allowed [SRF-010].
   4. An identifier is never reused.
   5. A citation has the form `[PREFIX-NNN]`, or `[PREFIX-NNN.NN]` for a scenario.
   6. A citation names a requirement that is above it in its spec.
   7. A scenario is not renamed and not removed in place.
   8. A link to a spec heading resolves.
   9. A citation with a prefix of the contract store names a live or retired identifier of a capability that a binding
      implements.
   10. A new prefix enters the ledger in the commit that writes the first requirement of its capability, through
       `spec-ids prefix add`. Every other ledger change, such as `retire` and `sync`, is in the commit that syncs or
       archives a change. Each removed identifier gets a `retired` entry.
<!-- END oscal-bindings-specs -->
