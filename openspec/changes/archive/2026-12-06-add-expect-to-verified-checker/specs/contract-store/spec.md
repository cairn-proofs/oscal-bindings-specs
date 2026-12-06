# Spec Delta

## MODIFIED Requirements

### Requirement: STO-070 The contract store checks the Dafny files and the checker on the corpus

The contract store checks SHALL run `dafny verify` on every Dafny file of `formal/dafny/`. They
SHALL run the compiled checker on each corpus `parse` case that lists constraint failures, and on
each JSON `round-trip` case. They SHALL fail when:

1. Dafny rejects a proof.
2. a Dafny file holds `assume`, `{:axiom}`, `{:verify false}` or an `{:extern` attribute.
3. the failures of a case for the kinds that `docs/evaluator.md` lists differ from the expected
   ones in identifier or location.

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

#### Scenario: STO-070.04 A has-cardinality failure at a target node

- **WHEN** a case expects a `has-cardinality` failure at a context node, and the checker gives it
  at a target node of that context node
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-070.05 An is-unique failure at the first node with a key

- **WHEN** two target nodes have the same key, a case expects an `is-unique` failure at the
  second, and the checker gives it at the first
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-070.06 An index failure at the first node with a key

- **WHEN** two target nodes have the same key, a case expects an `index` failure at the second,
  and the checker gives it at the first
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-070.07 An index-has-key failure that the checker does not give

- **WHEN** a case expects an `index-has-key` failure for a key that is not in the index, and the
  checker gives no failure for that entry
- **THEN** the contract store checks fail and name the case

#### Scenario: STO-070.08 An expect failure that the checker does not give

- **WHEN** a case expects an `expect` failure for a target node whose test selects no node, and
  the checker gives no failure for that entry
- **THEN** the contract store checks fail and name the case

### Requirement: STO-074 Each shipped evaluator gives the expected failures of the corpus

The contract store checks SHALL run each `evaluator/<language>/` on each `parse` case of the corpus
that has a JSON document and `expected-constraints`, and on each valid JSON document. The checks
cover the entries of the kinds that `docs/evaluator.md` lists. They MUST fail when the failures of
these entries for a case differ from the expected ones in identifier or location. They MUST fail on
any failure for a valid document. They MUST fail when a runner skips an input.

#### Scenario: STO-074.01 A failure at the wrong location

- **WHEN** an evaluator gives the right identifier of an entry for a case, at another location than
  the expected one
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.02 An evaluator that gives the expected failures

- **WHEN** an evaluator gives the expected failures for each input of the sets
- **THEN** the contract store checks report no failure for that language

#### Scenario: STO-074.03 A runner that skips a case

- **WHEN** the runner of a language runs one input fewer than the sets hold
- **THEN** the contract store checks fail and name the language

#### Scenario: STO-074.04 An evaluator that omits a has-cardinality failure

- **WHEN** an evaluator gives no failure for a `has-cardinality` entry that a case expects
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.05 An evaluator that gives an is-unique failure at the first node with a key

- **WHEN** two target nodes have the same key, a case expects an `is-unique` failure at the
  second, and an evaluator gives it at the first
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.06 An evaluator that gives an index failure at the first node with a key

- **WHEN** two target nodes have the same key, a case expects an `index` failure at the second,
  and an evaluator gives it at the first
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.07 An evaluator that omits an index-has-key failure

- **WHEN** a case expects an `index-has-key` failure for a key that is not in the index, and an
  evaluator gives no failure for that entry
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-074.08 An evaluator that omits an expect failure

- **WHEN** an evaluator gives no failure for an `expect` entry that a case expects
- **THEN** the contract store checks fail and name the case and the language
