# Contribute

This repo holds the contract that every OSCAL binding implements. [DEVELOPING.md](DEVELOPING.md) describes the
toolchain and the checks. Run `npm run check` before you open a pull request. It runs the steps at the same time. `npm run check:serial` runs
them one at a time.

## Change a requirement

A change to the contract is an OpenSpec change in `openspec/changes/`. The identifier rules are in
[openspec/config.yaml](openspec/config.yaml), and the ledger is [openspec/spec-ids.yaml](openspec/spec-ids.yaml).

When a commit adds, renames, or removes a requirement in the main specs, do these steps in the same commit:

1. Run `npm run requirements:write`.
2. Commit `openspec/requirements.json` with the specs.
3. For a requirement that you add to or remove from the index, add or remove its value in
   [openspec/oscal-classification.yaml](openspec/oscal-classification.yaml). A new requirement with the value `true`
   needs a `Source:` line above its first scenario.
4. Run `npm run departures:write`. Commit the report in `docs/` when it changes.

`npm run check` fails when the index differs from the main specs ([STO-053]). The index lists only the requirements of
the capabilities that the ledger gives `implemented-by` `binding`. A new capability needs that value in
[openspec/spec-ids.yaml](openspec/spec-ids.yaml) ([STO-061]). The spec of a capability that the contract store
implements is not in the archive, so a shipped file does not cite it ([STO-067]).

A duty of a binding goes in a requirement, with a scenario, of a capability that a binding
implements, also when a file of `docs/` or `templates/binding/` states it ([STO-129]). A duty
is a statement that changes a result of a binding, or its traceability record, conformance
report, evaluator copy or README sticker. A step that tells a person how to run a tool is not
a duty. A requirement of a capability that the contract store implements states no binding
duty ([STO-130]). A reviewer applies these rules to each change, because no script can tell a
duty from an explanation.

When a commit adds a scenario to the main specs, the scenario needs one of these:

1. A corpus case that cites the scenario identifier.
2. A self-test in `scripts/` with a name that starts with the scenario identifier.
3. A `by-design` reason in [openspec/scenario-checks.yaml](openspec/scenario-checks.yaml). Use it only when no contract store
   script can check the scenario.

Then run `npm run coverage:write`, and commit `openspec/coverage.json` with the specs. Do not add a `gap` entry. The
`gap` list can get shorter, but not longer. `npm run coverage:check` fails for a scenario that has none of these
methods.

One pull request carries a change from proposal to archive:

1. Sync the delta specs into the main specs. When the change needs a version increment, set `VERSION` as
   [Version](#version) states.
2. Archive the change in the same pull request. Steps that can run only after the merge, such as the release tag and
   follow-up issues in binding repos, go in the `## Workflow follow-up` section of `tasks.md`, not in tracked tasks.
3. After the merge, tag the release on `main`. Record the archive `sha256` in the release notes.

## Find OSCAL facts

Use this process to find what OSCAL says about a subject, and what to do when the NIST sources
disagree or are silent. Use it before you write or change a requirement that touches an OSCAL rule,
and before you ask a maintainer a question about OSCAL. The [tenets](README.md#tenets) decide what
the contract does with the answer.

### 1. Fix the release

Read each source at the OSCAL release that the store vendors, for example `1.2.3`:

1. The files in `schemas/<release>/` and `metaschema/<release>/`.
2. The files of `usnistgov/OSCAL` at the tag `v<release>`, not the default branch.
3. Other material at a version that targets the release. Record the version that you read.

### 2. Know the sources

The links name OSCAL `v1.2.3`, the release that the store vendors. For another release, use its tag.
The `SOURCE.md` file of each vendored directory records the exact upstream commits.

| Tier | Source | Vendored copy | Upstream |
|---|---|---|---|
| A | Metaschema modules | [`metaschema/1.2.3/`](metaschema/1.2.3/) | [OSCAL `src/metaschema` at v1.2.3](https://github.com/usnistgov/OSCAL/tree/v1.2.3/src/metaschema), [release assets](https://github.com/usnistgov/OSCAL/releases/tag/v1.2.3) |
| A | JSON Schema and XSD | [`schemas/1.2.3/`](schemas/1.2.3/) | [release assets v1.2.3](https://github.com/usnistgov/OSCAL/releases/tag/v1.2.3) |
| A | Datatypes XSD | [`metaschema/1.2.3/metaschema-datatypes.xsd`](metaschema/1.2.3/metaschema-datatypes.xsd) | [metaschema `v0.9.1`](https://github.com/usnistgov/metaschema/blob/v0.9.1/schema/xml/metaschema-datatypes.xsd) |
| B | Named standards, for example | none | [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986), [RFC 6531](https://www.rfc-editor.org/rfc/rfc6531) |
| B | Declared standards | none | [JSON Schema draft-07 validation](https://json-schema.org/draft-07/json-schema-validation), which reaches [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) |
| B | Format standards | none | [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259), [YAML 1.2.2](https://yaml.org/spec/1.2.2/), [RFC 3629](https://www.rfc-editor.org/rfc/rfc3629) |
| C | Profile resolution specification | none | [`profile-resolution-specml.xml` at v1.2.3](https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/specifications/profile-resolution/profile-resolution-specml.xml) |
| D1 | Spec test suite | none | [`spec-tests.json` at v1.2.3](https://github.com/usnistgov/OSCAL/blob/v1.2.3/src/specifications/profile-resolution/spec-tests.json) |
| D2 | Expected outputs | none | [`requirement-tests/` at v1.2.3](https://github.com/usnistgov/OSCAL/tree/v1.2.3/src/specifications/profile-resolution/requirement-tests) |
| D3 | NIST implementation | none | [`resolver-pipeline` at v1.2.3](https://github.com/usnistgov/OSCAL/tree/v1.2.3/src/utils/resolver-pipeline) |
| E | NIST content | none | [oscal-content](https://github.com/usnistgov/oscal-content). Its tags are content versions, not OSCAL releases: record the tag that you read |
| F | Issues and discussions | none | [OSCAL issues](https://github.com/usnistgov/OSCAL/issues), [OSCAL discussions](https://github.com/usnistgov/OSCAL/discussions), [metaschema issues](https://github.com/usnistgov/metaschema/issues) |
| none | Rendered pages, to find a source | none | [OSCAL-Reference](https://pages.nist.gov/OSCAL-Reference/) (per release), [OSCAL site](https://pages.nist.gov/OSCAL/) (from [OSCAL-Pages](https://github.com/usnistgov/OSCAL-Pages), no release tag) |

Read the sources in this order. The order is the order to read and to cite. It does not decide a
disagreement between two sources: step 4 does.

The rule sources:

1. **Tier A. Machine-readable NIST artifacts, vendored and pinned.**
   1. `metaschema/<release>/*_RESOLVED.xml`: the model, its constraints, and the descriptions and
      remarks of each assembly, field and flag. Read the flag-level text, not only the one-line
      description of an assembly.
   2. `schemas/<release>/*.json`: what JSON validation enforces.
   3. `metaschema/<release>/metaschema-datatypes.xsd`: the patterns and descriptions of the
      datatypes.
2. **Tier B. Applicable standards.** Each standard that a NIST source reaches:
   1. Named: a NIST description or remark names it, for example RFC 3986 or RFC 6531.
   2. Declared: a vendored artifact declares a standard that defines the rule. For example, the
      schema declares JSON Schema draft-07, and draft-07 defines `format: date-time` by RFC 3339.
   3. Format: it defines the format of the input, for example RFC 8259 (JSON), YAML 1.2 or UTF-8.
3. **Tier C. NIST prose at the tag.** The specification source in `usnistgov/OSCAL`, for example
   `src/specifications/profile-resolution/profile-resolution-specml.xml`. Cite a requirement by its
   `id`.

The evidence of intent. These sources show how NIST reads a rule. They do not state the rule:

1. **Tier D. NIST tests.** In order of weight:
   1. A scenario of a NIST spec test suite, for example `spec-tests.json` of profile resolution. It
      shows only what its selections check.
   2. A NIST expected output that no requirement or test binds, for example a `*_RESOLVED.xml` file
      of profile resolution. It shows the reading of its authors.
   3. The behavior of a NIST implementation, for example `src/utils/resolver-pipeline/`. It shows
      one implementation, which can be wrong.

   Where NIST publishes the tests in XML only, read them for the model content, not for the
   serialization.
2. **Tier E. NIST content.** The documents in `usnistgov/oscal-content`. They show what NIST
   publishes, and what a rule must accept.
3. **Tier F. NIST issues and discussions.** Open and closed items in `usnistgov/OSCAL` and
   `usnistgov/metaschema`. They show intent and known defects. A change that is not in a release is
   not a rule.

These are not sources:

1. The rendered pages of pages.nist.gov. NIST generates them from the source, so they are a view of
   a source, not a separate one. Two things can make a page show another version:
   1. The model reference (pages.nist.gov/OSCAL-Reference) has one set of pages for each release,
      for the `develop` branch and for prototype branches. Read the page of the vendored release.
   2. The profile resolution page of pages.nist.gov/OSCAL is an HTML file in
      `usnistgov/OSCAL-Pages`, which no release tag of `usnistgov/OSCAL` fixes.

   Cite the source at the tag, not the page.
2. The files of `manifest/<release>/`. The store generates them, so a citation of them is circular.
   Cite the metaschema that they come from.
3. A standard that the contract chose for itself, for example RFC 9535 or RFC 9485. The tenets
   govern it as a decision of the contract.
4. An implementation that NIST does not publish.
5. A tool that gives access to a source, for example the
   [OSCAL MCP server](https://pypi.org/project/mcp-server-for-oscal/). Confirm the release that it
   serves, and cite the source, not the tool.

### 3. Collect

1. Read A, then the standards of B that A reaches, then C.
2. Read D and E to see how NIST applies the rule.
3. Search F when the sources disagree, when they are silent, or when a rule looks wrong.
4. For each source that you use, record the path or the identifier and a short exact quote.

### 4. Compare and decide

1. **The sources agree.** Cite the first source in the order of step 2. Do not restate it: point to
   a machine-readable artifact, or name the prose source and let the scenarios show the rule by
   example.
2. **NIST is silent.** The contract states a rule only when bindings would otherwise give different
   results for the same input. Write `Source: NIST sets no rule.` in the requirement, and add a
   ledger entry of the kind `fills-silence` (item 5 of this step). A silence that lets
   two tools read the same input differently is also an upstream defect. Report it, in the form that
   fits:
   1. NIST states no rule: report the omission.
   2. NIST leaves the choice open on purpose, for example with MAY or SHOULD: ask NIST to state one
      result.
   3. NIST leaves the point to an underlying standard that leaves it open, for example RFC 8259 for
      a duplicate key: ask NIST to state the result for OSCAL.
3. **The sources disagree.** The disagreement is an upstream defect:
   1. Name the two sources and quote each.
   2. Decide by the intent of the standard. Use D, E and F as evidence of intent.
   3. In a ledger entry, name the source that the contract follows and the source that it departs
      from. The requirement keeps one `Source:` line that points to NIST.
   4. Report the defect upstream, then close the gap in the contract. Do not wait for upstream.
4. **The decision conflicts with an earlier decision of the contract.** Ask a maintainer. Name the
   tenet and the earlier decision.
5. **A departure.** When the NIST sources disagree or are silent, or the contract is stricter than
   NIST or does not enforce a NIST rule, add an entry to the ledger
   [`openspec/oscal-departures.yaml`](openspec/oscal-departures.yaml) in the same change. Its
   schema is [`openspec/oscal-departures.schema.json`](openspec/oscal-departures.schema.json). The
   `difference` points to the NIST source and states the delta. It does not copy NIST text, and
   no script can check that. Run `npm run requirements:write` and `npm run departures:write`, and
   commit `openspec/requirements.json` and the report in `docs/`
   ([`oscal-departures.md`](docs/oscal-departures.md)). A constraint item of the entry is a
   constraint input: see [Generated files](DEVELOPING.md#generated-files). Then run
   `npm run corpus:check`, and correct the departures of each `parse` case that it names.

### 5. Record

1. In a requirement: one `Source:` line that points to NIST. A spec does not cite an issue, and
   the line does not state a departure.
2. In the proposal or design of the change: the sources that you read, the quotes, and the URL of
   each upstream report.
3. In the ledger `openspec/oscal-departures.yaml`: each departure, with the URL of the upstream
   report, or `none` and the reason that no report exists.

### 6. Dispute an entry

To dispute an entry of the ledger, open an issue in this repository
(<https://github.com/cairn-proofs/oscal-bindings-specs/issues>) that names the `id` of the entry,
for example `D-004`.

## Version

`VERSION` holds the spec artifact version. The version is `MAJOR.MINOR.PATCH+oscal.<release>`, for example
`0.1.0+oscal.1.2.3`. It follows [Semantic Versioning 2.0.0][STO-001], has no pre-release label, and holds the OSCAL
release as [build metadata][STO-002].

1. A reviewer decides if a change is a break, an addition or a fix ([STO-001]). Semantic Versioning 2.0.0 gives the
   increment for each kind.
2. A change that needs an increment sets `VERSION` to the version of the next release. Do this also when no release
   follows at once. Changes between two releases share one increment.
3. `VERSION` must be the latest release, or one patch, minor or major step above it ([STO-004]). The latest release is
   the release tag on `main` with the highest precedence, for all OSCAL releases. `npm run releases:check` fails
   when `VERSION` is not one of these versions. It cannot find an increment that is too small, so the reviewer
   checks that too.
4. A change to a released name needs a breaking increment ([STO-029]).
5. For the steps after the merge, see [DEVELOPING.md, Release](DEVELOPING.md#release).

## Add an operation to a binding

A binding exposes only the operations that [SRF-001] allows. Each binding keeps a traceability record that conforms to
[openspec/traceability.schema.json](openspec/traceability.schema.json) ([SRF-003], [SRF-016]).

When a binding needs an operation that the contract does not define:

1. If the operation meets each condition of [SRF-002], define it in a binding-local requirement of the binding. Add
   it to the record of the binding. The contract does not change. The identifier of the requirement uses a prefix of
   the binding, never a prefix of the contract store ([SRF-010]). The binding checker in `templates/binding/` checks the
   record of the binding ([STO-057]).
2. If the operation does not meet a condition of [SRF-002], open an issue in this repo first. The binding adds the
   operation only after a contract requirement defines it.

The contract store ships one implementation, the verified constraint evaluator in `evaluator/`. A binding does not edit
it. To change it, change `formal/dafny/` and run `npm run evaluator:write` in this repo.

## Promote a binding-local operation

A second binding can need an operation that another binding declared binding-local. Then promote the operation to the
contract:

1. Open an issue in this repo. Name the operation and the binding-local requirement of each binding that has it.
2. Propose a change that adds a contract requirement for the operation. Add corpus cases when the operation has a
   result that a test can compare.
3. After the release, each binding that declared the operation binding-local follows [SRF-005] when it moves its pin.

[SRF-001]: openspec/specs/binding-surface/spec.md#requirement-srf-001-a-binding-exposes-only-operations-that-a-requirement-defines
[SRF-002]: openspec/specs/binding-surface/spec.md#requirement-srf-002-a-binding-local-operation-adds-no-contract-behavior
[SRF-003]: openspec/specs/binding-surface/spec.md#requirement-srf-003-a-binding-records-the-requirement-that-covers-each-public-operation
[SRF-016]: openspec/specs/binding-surface/spec.md#requirement-srf-016-each-requirement-that-a-binding-implements-has-a-status-in-the-record
[SRF-005]: openspec/specs/binding-surface/spec.md#requirement-srf-005-a-binding-local-operation-that-the-contract-defines-conforms-or-is-deprecated
[STO-053]: openspec/specs/contract-store/spec.md#requirement-sto-053-the-contract-store-publishes-a-requirement-index
[SRF-010]: openspec/specs/binding-surface/spec.md#requirement-srf-010-a-binding-local-requirement-does-not-use-a-contract-store-prefix
[STO-057]: openspec/specs/contract-store/spec.md#requirement-sto-057-the-binding-checker-checks-the-traceability-record
[STO-001]: openspec/specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[STO-002]: openspec/specs/contract-store/spec.md#requirement-sto-002-the-oscal-release-is-recorded-as-semantic-versioning-build-metadata
[STO-004]: openspec/specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
[STO-029]: openspec/specs/contract-store/spec.md#requirement-sto-029-a-changed-released-name-needs-a-breaking-version-increment
[STO-129]: openspec/specs/contract-store/spec.md#requirement-sto-129-a-binding-duty-that-a-shipped-doc-states-has-a-requirement-of-a-binding-capability
[STO-130]: openspec/specs/contract-store/spec.md#requirement-sto-130-a-requirement-that-the-contract-store-implements-states-no-binding-duty
