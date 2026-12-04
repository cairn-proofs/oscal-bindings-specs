# Tasks

## 1. Toolchain and build script

- [x] 1.1 Add the `github:dafny-lang/dafny` tool (version 4.11.0) to `mise.toml`, with a comment
  that says what it is for. Run `mise lock` for the platforms that `mise.lock` already holds, with
  the mise version that `build.yml` pins. Verify that the diff keeps `lockfile_version` and the
  existing entries, and shows a checksum for Dafny on `linux-x64` and `macos-arm64`. Verify that
  `mise x -- dafny --version` prints 4.11.0. Note the path of each Z3 build in the Dafny install.
- [x] 1.2 Change `formal/build.sh`: create `formal/build/` first, pass `--unicode-char=true` to each
  Dafny command, pass `--solver-path` only when `Z3` has a value, install `bignumber.js` with
  `npm ci --ignore-scripts` in `formal/`, and replace `head -n -1` with `sed '$d'`. Verify that
  `rm -rf formal/build && formal/build.sh` prints 0 errors for both verify runs, and that
  `node formal/harness/run.js` exits with 0.

## 2. The `formal:check` script

- [x] 2.1 Write `scripts/formal-check.ts`: the scan of D4, the toolchain test of D5, and the run of
  `formal/build.sh` and `formal/harness/run.js`. Take the file name of the Z3 build from one
  constant, and find the file as D3 says. Verify `npm run formal:check` passes with the toolchain.
  Verify that it prints the skip line and exits with 0 when `dafny` is not on the `PATH` and `CI`
  has no value. Verify that it fails with a message that names `dafny` when `CI=1`.
- [x] 2.2 Add the self-test with an injected runner and environment. Write the cases of D6, named
  `STO-070.01` to `STO-070.03`, `STO-071.01` and `STO-071.02`. Add a case for a missing Z3 file.
  Verify that `npm run formal:self-test` and `npm run typecheck` pass.
- [x] 2.3 Add `formal:self-test` and `formal:check` to `package.json` and to the `check` script.
  Change the comment of `scripts/check-parallel.ts` (D7). Verify `npm run check:parallel:self-test`
  and `npm run check` pass.

## 3. Pins

- [x] 3.1 Apply D2. Run `npm run formal:check` with each Z3 build of the pinned Dafny release,
  newest first. Pin the first build that passes, in the constant of task 2.1. Verify with
  `npm run formal:check` on the final pin, and record in the pull request which builds failed and
  how.

## 4. Documents and main specs

- [x] 4.1 Update `README.md`, `AGENTS.md` and `formal/REPORT.md`. In `README.md`, change the
  `formal/` entry, the toolchain sentence and the list of steps of the Develop section. In
  `AGENTS.md`, change the `formal/` table row and item 13. The Python harness is the only part that
  stays manual. In `formal/REPORT.md`, add one line to the setup section: `mise.toml` and
  `mise install` replace the pilot setup. Verify that no sentence says that `npm run check` or CI
  does not run `formal/`: ``git grep -n -F 'npm run check`, CI' -- README.md AGENTS.md`` prints no
  line.
- [x] 4.2 Sync the delta into `openspec/specs/contract-store/spec.md`, set `next` of `STO` in
  `openspec/spec-ids.yaml` to 72, and run `npm run coverage:write`. Verify `npm run check`.

## Workflow follow-up

- Read the CI run of the pull request: it installs the toolchain on Linux x64 and passes
  `formal:check`, and note the job time.
