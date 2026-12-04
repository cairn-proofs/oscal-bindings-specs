# Proposal

## Why

[STO-071] lets `formal:check` skip the proof run on a machine that has no Dafny and no variable
`CI` (#143). The evaluator checks of #152 (PR #185) need Dafny on each machine. Thus `npm run check`
fails on a machine without Dafny, although [STO-071] says that the checks pass. The store pins each
tool in `mise.toml`, and `mise install` installs them. The checks need no special rule for a missing
tool.

## What Changes

1. The change removes [STO-071].
2. `npm run formal:check` fails on each machine that has no `dafny` command, and names the tool.
3. `README.md` and `AGENTS.md` no longer say that a machine without Dafny skips a check.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `contract-store`: the change removes one requirement.

## Impact

1. Each contributor who runs `npm run check` needs the tools of `mise.toml`. This includes a
   contributor who edits only specs.
2. CI does not change. It installs the tools and already fails without them.
3. Bindings do not change.

[STO-071]: ../../specs/contract-store/spec.md#requirement-sto-071-the-dafny-checks-fail-in-ci-without-the-toolchain-and-skip-elsewhere
