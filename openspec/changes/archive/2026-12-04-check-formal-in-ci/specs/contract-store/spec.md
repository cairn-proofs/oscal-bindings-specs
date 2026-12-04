## ADDED Requirements

### Requirement: STO-070 The contract store checks the Dafny files and the checker on the corpus

The contract store checks SHALL run `dafny verify` on every Dafny file of `formal/dafny/`. They
SHALL run the compiled checker on each corpus `parse` case that lists constraint failures, and on
each JSON `round-trip` case. They SHALL fail when:

1. Dafny rejects a proof.
2. a Dafny file holds `assume`, `{:axiom}`, `{:verify false}` or an `{:extern` attribute.
3. the `allowed-values` failures of the checker for a case differ from the expected ones in
   identifier or location.

#### Scenario: STO-070.01 A Dafny file with an assume statement

- **WHEN** a Dafny file of `formal/dafny/` holds the statement `assume false;`
- **THEN** the contract store checks fail and name that file

#### Scenario: STO-070.02 A proof that Dafny rejects

- **WHEN** Dafny reports a verification error in a file that `Api.dfy` includes
- **THEN** the contract store checks fail

#### Scenario: STO-070.03 A failure at another location

- **WHEN** the checker gives the expected failure identifier of a case at a location other than
  the expected location
- **THEN** the contract store checks fail and name the case

### Requirement: STO-071 The Dafny checks fail in CI without the toolchain and skip elsewhere

The Dafny checks of [STO-070] SHALL fail in CI when the Dafny toolchain is missing. CI sets the
environment variable `CI`. On a machine without that variable, the checks SHALL skip the
proof run and the checker run. They SHALL report the skip and not fail for the missing toolchain.
The scan of item 2 of [STO-070] SHALL run on every machine.

#### Scenario: STO-071.01 CI without Dafny

- **WHEN** the environment holds the variable `CI` and the `dafny` command is not found
- **THEN** the contract store checks fail and name the missing tool

#### Scenario: STO-071.02 A developer machine without Dafny

- **WHEN** the environment holds no variable `CI`, the `dafny` command is not found, and no Dafny
  file holds an `assume` statement
- **THEN** the Dafny checks report that they skipped the verification and the checker run, and the
  contract store checks pass
