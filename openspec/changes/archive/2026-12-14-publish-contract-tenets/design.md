# Design

## Context

See [proposal.md](proposal.md#why). The
[decision comment of issue #176](https://github.com/cairn-proofs/oscal-bindings-specs/issues/176#issuecomment-7719514160)
gives the text of the tenets and their two places. The
[scope comment](https://github.com/cairn-proofs/oscal-bindings-specs/issues/176#issuecomment-7720072694)
limits the change to their publication. The rule is
[STO-088](specs/contract-store/spec.md#requirement-sto-088-the-contract-store-publishes-its-tenets-in-the-readme-and-in-the-openspec-config).

1. `README.md` has the level-2 sections `Formally verified constraints`, `Why this exists`,
   `What is in this repo`, `Known implementations`, `Verify a release`, `Use the contract store`
   and `Contribute and develop`.
2. `openspec/config.yaml` holds `context` as a YAML literal block (`|`). Its continuation lines
   start with one space. The working tree holds an uncommitted edit of `context` by the user.
3. `scripts/check-binding-links.ts` is the pattern for a check that reads `README.md`: an exported
   pure function that returns failure strings with a `[name]` prefix, a `--self-test` mode with
   named cases, and a main block that prints the failures and exits 1 when there is one.
4. `scripts/coverage.ts` counts a self-test name that starts with a scenario identifier as the
   check of that scenario.
5. `check:serial` in `package.json` lists the steps of `npm run check`.
   `scripts/check-parallel.ts` reads that list, so a new step needs no other edit.
6. The release archive (`CONTENTS` in `scripts/build-archive.ts`) holds neither `README.md`, nor
   `openspec/config.yaml`, nor `openspec/specs/contract-store/`. It does hold
   `openspec/spec-ids.yaml`, and the sync of [STO-088] changes that file (`next` for `STO`).

## Goals / Non-Goals

**Goals:**

1. A reader of `README.md` and an authoring agent read the same five tenets.
2. `npm run check` fails when the two copies drift apart.

**Non-Goals:**

1. An audit of the specs against the tenets, and any rewrite of a requirement. Issue #238 holds
   this work. Source: the scope comment.
2. A document that tells how to apply the tenets to use cases. Source: the decision comment, item 3
   of "Where the tenets go".
3. A check of `AGENTS.md`. Source: the user decision for this change.
4. The knowledge base in `.agents/summary/`. Its own workflow regenerates it.

## Decisions

1. **The section text is the decision comment, from its first sentence to "The tenets are not
   ordered."** The section holds the heading `## Contract tenets`, the two sentences "The contract
   has five tenets. They state the purpose of the contract and act as tie-breakers and decision
   aids when a decision is unclear.", the numbered list of the five tenets with their bold names,
   and the sentence "The tenets are not ordered." It holds no text of "Not in this set", "Where the
   tenets go" or "Remaining scope", because those parts describe the decision, not the tenets.
   Source: the scope comment says "as the decision comment words them". The exact text, as the
   decision comment words it on 2026-12-15 (the comment is marked as edited), is:

   ```markdown
   ## Contract tenets

   The contract has five tenets. They state the purpose of the contract and act as tie-breakers and decision aids when a decision is unclear.

   1. **Same input, same result.** Interoperability is the purpose of this initiative. The contract's job is to simplify complexity and clarify ambiguity, not to extend, override or restate standards.
   2. **Govern only what we must.** The contract governs only what every binding must do the same. It states observable results and leaves the means to the binding. Dependencies run from a binding to the contract, never back. The contract keeps no binding state and forces no structure on a binding.
   3. **Smallest durable change.** Prefer the smallest change that is a durable solution.
   4. **Close gaps now.** When upstream has a defect or inconsistency, close the interoperability gap by the standard's intent, then report it upstream. Don't wait for upstream to respond or to update the standard.
   5. **Proof.** Security compliance is about proof. Prove what we can formally, and generate from the proven source. Ship only what a consumer can verify cryptographically. Where we can't prove something yet, build it so we can prove it later.

   The tenets are not ordered.
   ```

   The implementer copies this text, and does not re-read the issue. The check of [STO-088]
   compares the two files with each other, so this text is the only reference for the words.
2. **The README section goes after `## Why this exists` and before `## What is in this repo`.**
   Source: the tenets state the purpose of the contract, and `Why this exists` states the purpose
   of the repository. The place changes no behavior.
3. **The config section goes at the end of `context`.** Each other line of `context` stays,
   including the uncommitted edit of the user. The implementer edits the working tree file and does
   not restore it from git. Source: the project rule to not clobber changes that we did not make.
   In the literal block, the heading and the list lines have the indentation of the block (two
   spaces). Continuation lines of a list item have one more space, as the other lines of `context`
   do.
4. **A section is the lines after a line equal to `## Contract tenets`, up to the next line that
   starts with `# ` or `## `, or up to the end of the text.** The check compares lines after
   `trimEnd()`. For `openspec/config.yaml` the input text is the parsed `context` string, so the
   block indentation is gone. A level-3 heading inside the section does not end it. Source:
   [STO-088].
5. **The check compares the words of the two sections.** It splits each section text on runs of
   white space, drops empty items, and joins the words with one space. Two sections are the same
   when the two joined strings are equal. This erases line breaks and indentation, as [STO-088]
   states, and keeps each other character, including Markdown marks such as `**` and `1.`.
   Alternative: compare rendered Markdown. Rejected, because it needs a Markdown parser that the
   store does not have, for no gain over the word comparison.
6. **The new script is `scripts/check-tenets.ts`, with the npm scripts `tenets:check` and
   `tenets:self-test`.** It follows the pattern of Context item 3. It exports
   `checkTenets(readme: string | undefined, config: string | undefined): string[]`, which takes the
   raw text of the two files and returns failure lines with the prefix `[tenets]`. The main block
   reads both files from the current directory, which is the repository root for each npm script.
   It parses the config with the `yaml` package (`parse`), which is already a dependency.
7. **The two steps go in `check:serial` after `binding-links:check`.** That step also reads
   `README.md`. Context item 5 makes the step part of `npm run check` and of the CI group
   `contract-checks`.
8. **The `AGENTS.md` line goes at the top of `## Custom Instructions`.** The line is: "Read the
   [contract tenets](README.md#contract-tenets) when a rule leaves a decision unclear. They are the
   tie-breakers." Source: the user decision says `AGENTS.md` links to the tenets and does not copy
   them. The comment of that section says that the codebase-summary workflow keeps it as it is, so
   a later run of that workflow keeps the line. The anchor `contract-tenets` is the
   github-slugger anchor of the heading.
9. **`DEVELOPING.md` gets the item "Tenets." in its list of checks, after "Templates."** The item
   says that `tenets:check` fails when the section `## Contract tenets` of `README.md` and of the
   `context` of `openspec/config.yaml` differ. The items after it get the next numbers. No file
   cites these items by number.
10. **`VERSION` stays `0.13.0+oscal.1.2.3`.** The sync changes `openspec/spec-ids.yaml`, a file of
    the release archive, so the release that carries this change is a new release. `0.13.0` is not
    yet tagged and is one minor step above `v0.12.0`, so the change shares that increment
    ([STO-001], [STO-004]). The archived change `2026-12-14-binding-publishing-and-optional-status`
    did the same. If `v0.13.0+oscal.1.2.3` is tagged before this change merges, the reviewer sets
    the next `VERSION` under [STO-001]. The release that carries this change gets the normal
    pin-move issues. This change does not open them.
11. **No `openspec/scenario-checks.yaml` entry.** Each scenario of [STO-088] gets a self-test whose
    name starts with its identifier (Context item 4).

## Error handling and validation

`checkTenets` returns all failures of one run. It never throws for content. Each failure is
fatal for the check: the main block prints each line to stderr and exits 1. With no failure, it
prints `tenets: ok` and exits 0. The check logs nothing else.

1. `README.md` does not exist (`undefined`): `[tenets] README.md does not exist.`
2. The config does not exist: `[tenets] openspec/config.yaml does not exist.`
3. The config is not valid YAML: `[tenets] openspec/config.yaml is not valid YAML: <message>.` The
   function catches the parse error and gives this failure.
4. `context` is missing or is not a string: `[tenets] openspec/config.yaml has no string context.`
5. A file has no section line: `[tenets] <file> has no "## Contract tenets" section.`
6. A file has more than one section line: `[tenets] <file> has more than one "## Contract tenets"
   section.`
7. A section has no word: `[tenets] the "## Contract tenets" section of <file> is empty.`
8. Both sections exist, are not empty, and differ:
   `[tenets] the "## Contract tenets" sections of README.md and openspec/config.yaml differ at word
   <n>: "<README word>" and "<config word>".` The word number starts at 1. When one text is a prefix
   of the other, the missing word is `(end)`.

In failures 5 to 7, `<file>` is `README.md` or `openspec/config.yaml`. The comparison of failure 8
runs only when neither file has failure 1 to 7, so the failures of [STO-088.03] name the file that
is wrong and do not add a difference.

## Testability

All tests are unit tests of `checkTenets` on in-memory text, in the self-test. No test reads the
files of the repository. `npm run tenets:check` on the repository is the integration check.

1. `STO-088.01 same words with other line breaks pass`: the config breaks and indents the list
   lines in other places.
2. `STO-088.02 a changed word fails and names both files`: one word of one tenet differs in the
   config. The failure holds `README.md`, `openspec/config.yaml` and the word number.
3. `STO-088.03 a README without the section fails and names README.md`.
4. Cases without a scenario identifier: a missing config, invalid YAML, `context` that is not a
   string, two sections in one file, an empty section, a section that ends at a level-1 heading, a
   level-3 heading inside the section, and a config text that is longer than the README text.

## Risks / Trade-offs

1. [A person changes the tenets in one file only] → `npm run check` fails and names the word
   that differs.
2. [The word comparison accepts two Markdown texts that render differently because only their line
   breaks differ, for example a list item joined to the line before it] → Accepted. [STO-088]
   makes line breaks no part of the text. Both files are under code-owner review.

[STO-001]: ../../specs/contract-store/spec.md#requirement-sto-001-the-shared-spec-artifact-uses-semantic-versioning-for-its-own-compatibility
[STO-004]: ../../specs/contract-store/spec.md#requirement-sto-004-the-version-is-the-latest-release-or-one-step-above-it
[STO-088]: specs/contract-store/spec.md#requirement-sto-088-the-contract-store-publishes-its-tenets-in-the-readme-and-in-the-openspec-config
[STO-088.03]: specs/contract-store/spec.md#scenario-sto-08803-missing-section-fails
