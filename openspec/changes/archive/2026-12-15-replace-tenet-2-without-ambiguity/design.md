# Design

## Context

See [proposal.md](proposal.md#why). The text of the new tenet 2 is the "Proposed text" of
[issue #240](https://github.com/cairn-proofs/oscal-bindings-specs/issues/240). The rule for the
two copies is [STO-088].

1. The working tree of `README.md` held an uncommitted edit by the user. The edit renames the
   heading to `## Tenets`, changes the intro sentence and moves the section
   `## Formally verified constraints` after the tenets. The user chose to commit the whole edit
   with this change, so the move ships with it. The edit also changes two lines that issue #240
   does not concern: item 4 of that section (`**Fast**` becomes `**Benchmarked**`) and the
   sentence "To get an issue when a newer release" (`an issue` becomes `a GitHub issue`). These two
   lines stay in the working tree and out of this change. With this edit, `npm run tenets:check` fails, because `README.md` has no section
   `## Contract tenets`.
2. `openspec/config.yaml` holds `context` as a YAML literal block (`|`) with an indentation of two
   spaces. The continuation lines of a list item have three more spaces.
3. `scripts/check-tenets.ts` finds the section by the constant `HEADING`. Its self-test builds all
   fixtures from `HEADING`, and its failure texts quote `HEADING`.
4. These files name the old heading or its anchor (`git grep -n -i 'contract-tenets\|contract
   tenets'`, without `openspec/changes/archive/`): `AGENTS.md` (line 228), `DEVELOPING.md`
   (line 110), `openspec/config.yaml` (line 28), `openspec/specs/contract-store/spec.md` (lines
   1914 and 1937) and `scripts/check-tenets.ts` (lines 5 and 25). `.agents/summary/`,
   `CONTRIBUTING.md`, `docs/` and `templates/` name neither.
5. `CONTENTS` in `scripts/build-archive.ts` holds none of the changed files.
   `openspec/coverage.json` holds the identifiers of [STO-088], not its text.

## Goals / Non-Goals

**Goals:**

1. `README.md` and `openspec/config.yaml` hold the same section `## Tenets`, with the new tenet 2.
2. `npm run check` passes with the new heading (task 3.3).

**Non-Goals:**

1. A change to tenets 1, 3, 4 or 5. Source: issue #240, Scope, item 2.
2. The audit test of issue #240 ("if two bindings differ only in a requirement…") as text in a
   file. Source: issue #240, Scope, item 1 replaces tenet 2 with the proposed text only. The audit
   in issue #238 uses the test.
3. A change to an archived change in `openspec/changes/archive/`. Source: user decision.

## Decisions

1. **The text of tenet 2 is the proposed text of issue #240, word for word.** The text is not
   rewritten to the writing rules of `openspec/config.yaml`, because that would change the text of
   the issue. Source: issue #240, Scope, item 1. In `README.md`, the item is:

   ```markdown
   2. **Govern only what we must.** The contract governs only what every binding must do the same,
      and only what a consumer can observe: what a binding offers, how it behaves, and its evidence
      of conformance. The rest is up to its maintainers. Consumers in every language get the same
      capabilities and behavior, in the idiom of their language. Dependencies run from a binding to
      the contract, never back. The contract keeps no binding state.
   ```

2. **The section of `openspec/config.yaml` becomes this text, inside `context`.** The heading and
   the intro sentence are the words of the user's `README.md` edit. Tenets 1, 3, 4 and 5 keep
   their words and line breaks. No line is longer than 100 columns. Source: [STO-088] requires the
   same heading and text in the two files.

   ```yaml
     ## Tenets

     The project has five tenets. They state the purpose of the contract and act as tie-breakers and
     decision aids.

     1. **Same input, same result.** Interoperability is the purpose of this initiative. The contract's
        job is to simplify complexity and clarify ambiguity, not to extend, override or restate
        standards.
     2. **Govern only what we must.** The contract governs only what every binding must do the same,
        and only what a consumer can observe: what a binding offers, how it behaves, and its evidence
        of conformance. The rest is up to its maintainers. Consumers in every language get the same
        capabilities and behavior, in the idiom of their language. Dependencies run from a binding to
        the contract, never back. The contract keeps no binding state.
     3. **Smallest durable change.** Prefer the smallest change that is a durable solution.
     4. **Close gaps now.** When upstream has a defect or inconsistency, close the interoperability gap
        by the standard's intent, then report it upstream. Don't wait for upstream to respond or to
        update the standard.
     5. **Proof.** Security compliance is about proof. Prove what we can formally, and generate from
        the proven source. Ship only what a consumer can verify cryptographically. Where we can't prove
        something yet, build it so we can prove it later.

     The tenets are not ordered.
   ```

3. **The implementer edits `README.md` in the working tree and keeps the user's edit.** Only the
   lines of tenet 2 change. The implementer does not restore the file from git. Source: user
   decision, and the project rule to not clobber changes that we did not make.
4. **`HEADING` in `scripts/check-tenets.ts` becomes `"## Tenets"`.** The doc comment, item 1,
   names `## Tenets`. The self-test needs no other edit, because each fixture and each expected
   failure text uses `HEADING` (Context, item 3). The intro sentence needs no code change, because
   the check compares all words of the two sections. Alternative: accept both headings. Rejected,
   because [STO-088] names one heading.
5. **`AGENTS.md` links to `README.md#tenets`.** The link text "contract tenets" stays, because
   it names the tenets of the contract and not the heading. `tenets` is the github-slugger anchor
   of `## Tenets`. `README.md` has no other heading that gives the same anchor.
6. **The item "Tenets." in `DEVELOPING.md` names the section `## Tenets`.** The other words of the
   item stay.
7. **The sync edits the text of [STO-088] in place.** The requirement keeps its identifier and
   name, and its scenarios keep their identifiers and headings. `openspec/spec-ids.yaml` does not
   change, because the change adds and removes no identifier. Source: project rules in
   `openspec/config.yaml` (`rules.specs`, `operations.archive`).
8. **`VERSION` stays `0.13.0+oscal.1.2.3`.** The release archive holds no changed file (Context,
   item 5), so the change needs no increment and no pin-move issue. Source: [STO-001].

## Error handling and validation

The change adds no new failure. The failure texts of `scripts/check-tenets.ts` quote `HEADING`, so
they name `## Tenets` after decision 4. For example, a `README.md` without the section gives
`[tenets] README.md has no "## Tenets" section.` Each failure stays fatal for the check: the
script prints it to stderr and exits 1.

## Testability

1. `npm run tenets:self-test` runs the unit cases of `checkTenets` on in-memory text. The cases
   `STO-088.01` to `STO-088.03` cover the scenarios with the new heading.
2. `npm run tenets:check` on the repository shows that `README.md` and `openspec/config.yaml` agree
   with each other and that the heading is found (decisions 2 to 4). It does not check the words of
   tenet 2. Tasks 1.2 and 1.3 check them once against decision 1, with a word-level diff. A
   permanent test of the wording is out of scope: it would pin the wording in code.
3. `npm run spec-ids`, `npm run coverage:check` and `npm run validate` check the sync of decision 7.

## Risks / Trade-offs

1. [The user commits, changes or reverts the `README.md` edit before the implementation] → The
   implementer reads the working tree first. When the heading or intro sentence of `README.md`
   differs from decision 2, the implementer stops and asks the user.

[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[STO-088]: specs/contract-store/spec.md#requirement-sto-088-the-contract-store-publishes-its-tenets-in-the-readme-and-in-the-openspec-config
