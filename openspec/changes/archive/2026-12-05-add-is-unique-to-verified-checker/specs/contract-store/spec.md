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

### Requirement: STO-072 The spec artifact holds the verified constraint evaluator for each language

The spec artifact SHALL hold `evaluator/<language>/` for each of `javascript`, `python` and `go`. A
directory SHALL hold the translation of the Dafny checker into that language, with the runtime that
it needs and no other dependency. The checker gives the failures of the entries of the kinds that
`docs/evaluator.md` lists, as [CNS-017] states. A copy of a directory SHALL work, with no edit, at
the path that `docs/evaluator.md` gives for the language.

#### Scenario: STO-072.01 Spec artifact holds one directory for each language

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `evaluator/javascript/`, `evaluator/python/` and `evaluator/go/`

#### Scenario: STO-072.02 A JavaScript copy at another path works

- **WHEN** a test copies `evaluator/javascript/` to another path, in a project with no other package
- **THEN** the copy loads and gives the failures of a corpus case

#### Scenario: STO-072.03 A Python copy at another path works

- **WHEN** a test copies `evaluator/python/` to another path, in an environment with no other
  package
- **THEN** the copy loads and gives the failures of a corpus case

#### Scenario: STO-072.04 A Go copy in a module builds

- **WHEN** a test copies `evaluator/go/` to the path that `docs/evaluator.md` gives, in a module
  with the module path that it gives
- **THEN** `go build` and `go vet` of the module succeed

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
