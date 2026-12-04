# Design

## Context

See [the proposal](proposal.md#why) for the motivation.

1. `formal/build.sh` verifies the Dafny files, translates the checker to JavaScript and Python, and
   installs `bignumber.js`. It expects Z3 in a Python virtual environment, and it writes to
   `formal/build/`, which Git ignores. It does not create that directory before its first write.
2. `formal/harness/run.js` loads the JavaScript output and compares the checker with the corpus. It
   exits with 1 when one run disagrees. `formal/harness/run.py` does the same in Python.
3. `npm run check` lists its steps in `package.json`. `npm run check:parallel` runs the same steps
   in CI ([the runner](../../../scripts/check-parallel.ts)). Each step is `npm run <script>`.
4. `mise.toml` pins Node and the OpenSpec CLI, and CI installs them from `mise.lock`. mise has no
   registry entry for Dafny or Z3. Its `github` backend can install a GitHub release and lock its
   checksum.
5. A Dafny release holds more than one Z3 build. Dafny runs one of them by default. Another build
   runs only when the command passes `--solver-path`.
6. A Dafny release holds its own .NET runtime, so it needs no separate .NET install.
7. The text of `SpecProps.dfy` holds the word `assume` in a comment, so a plain text search finds a
   false match.

## Goals / Non-Goals

**Goals:**

1. One pinned toolchain that CI and a developer install the same way, with checksums.
2. One owner for each fact: `mise.toml` and `mise.lock` own the Dafny version. The Dafny
   release owns the Z3 builds. `formal/build.sh` owns the Dafny command lines.

**Non-Goals:**

1. A Python run of the checker. `formal/harness/run.py` stays a manual check.
2. A check of the generated JavaScript and Python files for drift. They are build outputs.
3. A change to the Dafny code, the proofs, or the harness logic.

## Decisions

### D1. Install Dafny with mise, and take Z3 from the Dafny release

`mise.toml` gets the `github:dafny-lang/dafny` tool. `mise.lock` records its checksum. A Z3 build
inside the Dafny release needs no separate install, so one lock entry covers Dafny and Z3.

Alternative: `dotnet tool install` for Dafny and `pip install z3-solver`, as the pilot report
says. Rejected. The two installers have no checksum lock in this repository, and Python becomes a
second tool to pin.

### D2. Pin the newest stable version that passes the checks

The rule for each version:

1. Dafny: the newest stable release.
2. Z3: the newest build that the pinned Dafny release holds. Z3 versions that Dafny does not ship
   are out. Dafny does not actively check newer Z3 versions, and a brittle proof can fail with
   them ([dafny#5470](https://github.com/dafny-lang/dafny/issues/5470)).
3. A version passes when `npm run formal:check` verifies every file with 0 errors and the checker
   agrees with the corpus on every run.

The implementation tries the candidates from the newest to the oldest, and pins the first that
passes. `mise.toml` holds the Dafny version. The script holds the file name of the Z3
build. When Dafny or Z3 moves, the proofs run again.

### D3. `formal:check` calls `formal/build.sh`, and the script adds the scan and the harness

The script runs, in this order:

1. The scan of the Dafny files (D4). It needs no toolchain.
2. The tool check (D5).
3. `formal/build.sh`, with the environment variable `Z3` set to the Z3 build of D2.
4. `node formal/harness/run.js`.

The script finds the Z3 build in the Dafny install directory, as `z3/bin/<file name>`. It gets
that directory from `mise where github:dafny-lang/dafny`. When `mise` is not available, it uses
the directory of the real path of `dafny`. The path of a mise shim is not the install directory,
so the script does not use it. When the Z3 file does not exist, the script fails and names the
file.

`formal/build.sh` changes in five ways:

1. It creates `formal/build/` first.
2. It passes `--unicode-char=true` to every Dafny command
   (see the [#142 comment][c142]).
3. It passes `--solver-path` only when the variable `Z3` has a value.
4. It installs `bignumber.js` from `formal/package-lock.json` with install scripts off.
5. It cuts the last line of `build/js/formal.js` with `sed '$d'`. The command `head -n -1` fails
   on macOS.

Alternative: write the Dafny command lines again in the script. Rejected. Two copies of the
commands drift apart.

### D4. The scan removes comments and strings before it looks for the four constructs

The script strips `//` comments, `/* */` comments and string literals from each file of
`formal/dafny/`. Then it searches for the word `assume`, `{:axiom}`, `{:verify false}` and
an `{:extern` attribute, which includes `{:extern "name"}`. A match fails the check and names the
file and the line.

Alternative: search the raw text. Rejected, because of the comment in `SpecProps.dfy` (Context
item 7).

### D5. Missing toolchain: fail in CI, skip elsewhere

The script looks for `dafny` on the `PATH`. When it is missing, the script fails if the
environment variable `CI` is not empty, as GitHub Actions sets it. Otherwise it prints one line
that says what it skipped and how to install the tools, and it exits with 0. The scan of D4 runs
in both cases. No flag turns the failure off.

Alternative: fail on every machine. Rejected. A contributor who edits only specs would need a Dafny
install to run the checks.

### D6. Self-test with injected command runners

`scripts/formal-check.ts --self-test` needs no Dafny. The names of the cases start with the
scenario identifiers of [STO-070] and [STO-071], which is how `coverage:check` finds them. Each
case tests the behavior that its scenario states, and not only an exit code:

1. STO-070.01: the scan runs on sample texts, one with `assume` in code and one with `assume` in a
   comment.
2. STO-070.02: the case reads `formal/build.sh` and the `include` lines of the Dafny files. It
   fails when `build.sh` drops `--verify-included-files`, or when a file of `formal/dafny/` is not
   reachable from a file that `build.sh` verifies.
3. STO-070.03: the case runs `formal/harness/run.js` with `FORMAL_JS_LIB` set to a small stub. The
   stub returns the expected failure identifier at another location, and the harness must exit
   with 1.
4. STO-071.01 and STO-071.02: the tool test and the order of steps run with a fake runner and a
   fake environment.

A real run of the proofs is the job of `formal:check`, not of the self-test.

### D7. `formal:check` is a step of `check` and writes only ignored paths

`package.json` adds `formal:self-test` and `formal:check` to `check`. `formal/build/` and
`formal/node_modules/` are in `formal/.gitignore`. The comment of `scripts/check-parallel.ts` says
that no step writes to the repository. It changes to say that no step writes a tracked or an
unignored file.

## Risks / Trade-offs

1. [The `github` backend of mise picks the wrong archive on a platform] → The tasks test macOS
   arm64 on a developer machine. The CI run of the pull request tests Linux x64. When the default
   fails, set the asset pattern in `mise.toml`.
2. [A newer Z3 build verifies on one machine and times out on another] → The default time limit of
   Dafny stays. A proof that exceeds it fails the job. Fix the proof, and do not raise the limit
   without a recorded reason.
3. [The parallel runner starts `formal:check` beside heavy steps and the job gets slower] → The
   tasks record the job time. The limit of 15 minutes is far above the 8 s of verification and
   15 s of corpus runs that #143 reports.
4. [The scan misses a construct that Dafny accepts in another spelling] → The scan covers the four
   spellings that #143 lists. A new spelling needs a new self-test case and a new pattern.
5. [Developers skip the proofs for weeks because the local run skips] → CI is the gate. The skip
   message names the install command.

[c142]: https://github.com/cairn-proofs/oscal-bindings-specs/issues/142#issuecomment-7070458146
