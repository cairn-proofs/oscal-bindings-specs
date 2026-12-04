# Spec Delta

## ADDED Requirements

### Requirement: STO-070 The spec artifact holds the verified constraint evaluator for each language

The spec artifact SHALL hold `evaluator/<language>/` for each of `javascript`, `python` and `go`. A
directory SHALL hold the translation of the Dafny checker into that language, with the runtime that
it needs and no other dependency. The checker gives the failures of a document for the
`allowed-values` entries, as [CNS-008] and [CNS-017] state. A copy of a directory SHALL work, with
no edit, at the path that `docs/evaluator.md` gives for the language.

#### Scenario: STO-070.01 Spec artifact holds one directory for each language

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `evaluator/javascript/`, `evaluator/python/` and `evaluator/go/`

#### Scenario: STO-070.02 A JavaScript copy at another path works

- **WHEN** a test copies `evaluator/javascript/` to another path, in a project with no other package
- **THEN** the copy loads and gives the failures of a corpus case

#### Scenario: STO-070.03 A Python copy at another path works

- **WHEN** a test copies `evaluator/python/` to another path, in an environment with no other
  package
- **THEN** the copy loads and gives the failures of a corpus case

#### Scenario: STO-070.04 A Go copy in a module builds

- **WHEN** a test copies `evaluator/go/` to the path that `docs/evaluator.md` gives, in a module
  with the module path that it gives
- **THEN** `go build` and `go vet` of the module succeed

### Requirement: STO-071 The contract store generates the evaluator from the Dafny source with a pinned toolchain

The contract store SHALL generate each `evaluator/<language>/` from the Dafny source of the checker.
It SHALL use the Dafny and Z3 versions that it pins, and the versions of the tools that edit the
translation. It SHALL generate only from a source that Dafny proves. The contract store checks MUST
fail when Dafny does not prove the source. They MUST fail when a file of `evaluator/` differs from a
new generation, is missing from it, or is not in it.

#### Scenario: STO-071.01 A contributor edits a shipped file

- **WHEN** a contributor edits one file of `evaluator/python/` by hand
- **THEN** the contract store checks fail and name the file

#### Scenario: STO-071.02 The source changes and the evaluator does not

- **WHEN** a contributor changes the Dafny source of the checker and does not generate the evaluator
  again
- **THEN** the contract store checks fail

#### Scenario: STO-071.03 A contributor adds a file

- **WHEN** a contributor adds a file to `evaluator/go/`
- **THEN** the contract store checks fail and name the file

### Requirement: STO-072 Each shipped evaluator gives the expected failures of the corpus

The contract store checks SHALL run each `evaluator/<language>/` on each `parse` case of the corpus that has a JSON
document and `expected-constraints`, and on each valid JSON document. They MUST fail when, for a case, the failures of
the `allowed-values` entries differ from the expected ones in identifier or location. They MUST fail on any failure for
a valid document. They MUST fail when a runner skips an input.

#### Scenario: STO-072.01 A failure at the wrong location

- **WHEN** an evaluator gives the right identifier of an entry for a case, at another location than
  the expected one
- **THEN** the contract store checks fail and name the case and the language

#### Scenario: STO-072.02 An evaluator that gives the expected failures

- **WHEN** an evaluator gives the expected failures for each input of the sets
- **THEN** the contract store checks report no failure for that language

#### Scenario: STO-072.03 A runner that skips a case

- **WHEN** the runner of a language runs one input fewer than the sets hold
- **THEN** the contract store checks fail and name the language

### Requirement: STO-073 Each shipped evaluator checks a large document within a time limit

The contract store checks SHALL run each `evaluator/<language>/` on a generated document of at least
10 MB that holds known failures. They MUST fail when an evaluator takes more than 60 seconds, or
when its failures differ from the known ones.

#### Scenario: STO-073.01 An evaluator that is too slow

- **WHEN** an evaluator takes 9 minutes for the document
- **THEN** the contract store checks fail and name the language

#### Scenario: STO-073.02 An evaluator that misses a known failure

- **WHEN** an evaluator gives no failure for a part that the document makes invalid
- **THEN** the contract store checks fail and name the language

### Requirement: STO-074 The binding checker checks the copy of the evaluator of a binding

The binding checker SHALL check the member `evaluator` of the traceability record, as [SRF-020]
states. It SHALL fail when:

1. The directory that `path` names is outside the repository of the binding, or does not exist.
2. A file under the directory, at any depth, differs from the file of `evaluator/<language>/` in the
   pinned spec artifact.
3. The pinned directory has a file that the directory lacks.
4. The directory has a file that the pinned directory lacks.

#### Scenario: STO-074.01 An identical copy passes

- **WHEN** a record names `evaluator/go/` copied with no edit
- **THEN** the binding checker reports no failure for the member

#### Scenario: STO-074.02 An edited file fails

- **WHEN** a binding changes one file of its copy, in a subdirectory
- **THEN** the binding checker fails and names the file

#### Scenario: STO-074.03 An extra file fails

- **WHEN** the copy holds a file that the pinned directory does not hold
- **THEN** the binding checker fails and names the file

#### Scenario: STO-074.04 A record without the member

- **WHEN** a record has no `evaluator` member
- **THEN** the binding checker checks no copy

#### Scenario: STO-074.05 A path outside the repository fails

- **WHEN** `path` is `../evaluator`
- **THEN** the binding checker fails and names the path
