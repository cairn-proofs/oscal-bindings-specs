# Design

## Context

The [proposal](proposal.md#why) states the problem.

## Decisions

### 1. A missing tool fails the check on each machine

`scripts/formal-check.ts` keeps its test for the `dafny` command. The test fails with the name of
the tool and the command that installs it. It no longer reads the variable `CI`. Without the test,
the script would report a missing Z3 file, which does not name the cause.

The change adds no requirement. [STO-070](../../specs/contract-store/spec.md#requirement-sto-070-the-contract-store-checks-the-dafny-files-and-the-checker-on-the-corpus)
requires that the checks run `dafny verify`. A check that cannot run it does not pass.

Alternative: skip each step that needs a missing tool, and print a warning. It needs a skip rule for
each tool and each step, and a local run that passes then proves less than a CI run.

## Risks / Trade-offs

1. [A contributor who edits only specs must install the tools] → `mise install` installs them from
   the pins.
