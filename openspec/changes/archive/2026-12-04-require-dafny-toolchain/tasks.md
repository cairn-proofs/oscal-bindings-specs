# Tasks

## 1. Check, documents and main specs

- [x] 1.1 In `scripts/formal-check.ts`, fail on each machine that has no `dafny` command. Replace
  the self-test cases of STO-071 with one case for that failure. Verify with
  `npm run formal:self-test`.
- [x] 1.2 Update item 16 of the check list in `README.md` and item 13 in `AGENTS.md`. Verify that
  neither file says that a check skips without Dafny.
- [x] 1.3 Archive the change. Add the `retired` entry of STO-071 to `openspec/spec-ids.yaml`, and
  run `npm run coverage:write`. Verify `npm run check:parallel`.
