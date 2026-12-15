# Tasks

## 1. Tenets

- [x] 1.1 Read the working tree of `README.md`. Verify that the tenets section has the heading
  `## Tenets` and the intro sentence of decision 2 of [design.md](design.md#decisions). If one of
  the two differs, stop and ask the user (design.md, Risks / Trade-offs, item 1).
- [x] 1.2 In `README.md`, replace tenet 2 with the text of decision 1. Keep each other line of the
  working tree, including the user's edit (decision 3). Verify that the tenet 2 lines
  equal decision 1 word for word (a word-level diff of the extracted item, for example
  `git diff --word-diff`), and that `git diff README.md` shows no change in the tenets section
  other than tenet 2 and the user's edit of the heading and intro sentence. The two other
  hunks of design.md, Context item 1, ship with the change.
- [x] 1.3 In the `context` of `openspec/config.yaml`, replace the tenets section with the text of
  decision 2. Keep each other line of `context`. Verify that `git diff openspec/config.yaml` changes
  the heading, the intro sentence and tenet 2 only, that no line is longer than 100 columns, and that the words of tenet 2 equal decision 1 (a
  word-level diff after removing the YAML indentation).

## 2. Check and references

- [x] 2.1 In `scripts/check-tenets.ts`, set `HEADING` to `"## Tenets"` and name `## Tenets` in the
  doc comment, item 1 (decision 4). Verify that `npm run tenets:self-test`, `npm run tenets:check`
  and `npm run typecheck` pass.
- [x] 2.2 In `AGENTS.md`, change the link `README.md#contract-tenets` to `README.md#tenets`
  (decision 5). In `DEVELOPING.md`, item "Tenets.", change `## Contract tenets` to `## Tenets`
  (decision 6). Verify that `git grep -n -i 'contract-tenets\|## contract tenets' -- .
  ':!openspec/changes'` finds only `openspec/specs/contract-store/spec.md`, and that
  `npm run binding-links:check` passes.

## 3. Specs

- [x] 3.1 Sync the delta into the main spec: in `openspec/specs/contract-store/spec.md`, replace
  [STO-088] with the block of [specs/contract-store/spec.md](specs/contract-store/spec.md)
  (decision 7). Do not change `openspec/spec-ids.yaml`. Verify that
  `git grep -n -i 'contract-tenets\|## contract tenets' -- . ':!openspec/changes'` finds nothing,
  and that `npm run spec-ids`, `npm run coverage:check` and `npm run validate` pass.
- [x] 3.2 Verify that `VERSION` is `0.13.0+oscal.1.2.3` (decision 8), and that
  `npm run archive:self-test` passes.
- [x] 3.3 Run `npm run check`. Verify that it exits 0.

## Workflow follow-up

1. Close issue #240 with the merge. Merge this change before the change for issue #238.
2. The release archive does not change, so no pin-move issue follows.

[STO-088]: specs/contract-store/spec.md#requirement-sto-088-the-contract-store-publishes-its-tenets-in-the-readme-and-in-the-openspec-config
