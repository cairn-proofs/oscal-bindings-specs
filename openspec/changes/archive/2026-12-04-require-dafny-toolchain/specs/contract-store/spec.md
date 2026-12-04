## REMOVED Requirements

### Requirement: STO-071 The Dafny checks fail in CI without the toolchain and skip elsewhere

**Reason**: Each machine that runs the contract store checks needs the pinned tools.

**Migration**: Run `mise install` before `npm run check`.
