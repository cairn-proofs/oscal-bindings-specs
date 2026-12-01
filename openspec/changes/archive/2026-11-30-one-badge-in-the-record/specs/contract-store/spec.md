# Spec Delta

## MODIFIED Requirements

### Requirement: STO-016 The manifest records each canonical type with its name, kind, and kind data

The naming manifest SHALL be one JSON file, `names.json`, for each OSCAL release. It SHALL record these items:

1. The version of the manifest format.
2. The OSCAL release that it describes.
3. The file name and the SHA-256 hash of the complete schema that its pointers refer to.
4. One entry for each canonical type.

Each entry SHALL record the canonical name, the kind, and the pointers of the type.

#### Scenario: STO-016.03 Schema hash mismatch is detected

- **WHEN** the schema hash that `names.json` records differs from the hash of the complete schema of its release
- **THEN** the contract store checks fail

### Requirement: STO-020 Each manifest format holds its format version in the member `format`

Each manifest format SHALL be a JSON object that holds its format version in the top-level member `format`. The
contract store checks MUST fail for a manifest file that is not a JSON object, or that has no `format` member.

#### Scenario: STO-020.01 Manifest without a format version is invalid

- **WHEN** a manifest file of the contract store is not a JSON object, or has no `format` member
- **THEN** the contract store checks fail

### Requirement: STO-022 The JSON Schemas of the manifest files constrain every string

The JSON Schemas of [STO-021] SHALL constrain every string in the files, not only the names:

1. Names and type references match the name pattern of [GEN-004].
2. Pointers use a fixed set of characters.
3. Property names and body fields match the pattern of OSCAL property keys.
4. The schema file name is a bare file name, with no directory part.
5. No object holds a member that the JSON Schema does not define.

#### Scenario: STO-022.01 Schema file name with a path fails the contract store checks

- **WHEN** the schema file name in `names.json` holds a directory part, for example `../schema.json`
- **THEN** the contract store checks fail

#### Scenario: STO-022.02 Unknown member fails the contract store checks

- **WHEN** an entry of `names.json` holds a member that the JSON Schema does not define
- **THEN** the contract store checks fail

### Requirement: STO-026 The generation checks the manifest of the previous release before use

Before the generation of [STO-025] uses the manifest of the previous OSCAL release, it MUST check that manifest against
[GEN-004], [GEN-001], [STO-021], [STO-022], and the hash of the previous schema.

#### Scenario: STO-026.01 Previous manifest with a wrong schema hash

- **WHEN** the schema hash that the previous manifest records differs from the hash of the previous schema
- **THEN** the check of the previous manifest fails

### Requirement: STO-018 The manifest records no field names, enum values, or enum member names

An entry of [STO-017] SHALL NOT record field names, enum values, or enum member names. [GEN-005] states that a binding
takes them from the schema.

#### Scenario: STO-018.01 Enum entry holds no enum value

- **WHEN** the manifest records the `HashAlgorithm` enum
- **THEN** the entry holds no enum value and no enum member name

#### Scenario: STO-018.02 Object entry holds no field name

- **WHEN** the manifest records the `hash` definition
- **THEN** the entry holds no field name, for example no `algorithm`

### Requirement: STO-015 A type is identified by JSON pointers into the complete schema

The naming manifest SHALL identify each canonical type by the set of places in the schema that define it. Each place is
a site, and [GEN-005] states how a site is written. Each site is relative to the complete OSCAL schema of the release
that the manifest describes.

#### Scenario: STO-015.01 Definition identified by its definition pointer

- **WHEN** the manifest records the `hash` definition
- **THEN** its entry holds the pointer `#/definitions/oscal-complete-oscal-metadata:hash`

### Requirement: STO-017 Each kind of manifest entry adds fixed data

The kind of each entry, and the data that the kind adds, SHALL be one of these:

1. `object`: no added data.
2. `document`: the body field of the wrapper ([PRS-013]).
3. `document-union`: the canonical names of the document wrappers.
4. `union`: for each branch, its type name and its distinguishing property ([PRS-014]).
5. `enum`: open or closed ([PRS-009]).
6. `single-or-many`: the name of the item type ([GEN-006]).

A union branch is also an entry of kind `object`.

#### Scenario: STO-017.01 Document entry records its body field

- **WHEN** the manifest records the System Security Plan document wrapper
- **THEN** the entry has kind `document`, name `SystemSecurityPlanDocument`, and body field `system-security-plan`

#### Scenario: STO-017.02 Union entry records each branch

- **WHEN** the manifest records the `catalog:group` union
- **THEN** the entry has kind `union`, and it lists each branch name with the property that distinguishes the branch

#### Scenario: STO-017.03 Enum entry records whether it is open

- **WHEN** the manifest records the `HashAlgorithm` enum
- **THEN** the entry has kind `enum`, and it marks the enum as open

#### Scenario: STO-017.04 Single-or-many entry records its item type

- **WHEN** the manifest records the `MappingCollectionMappings` type
- **THEN** the entry has kind `single-or-many` and item type `Mapping`

### Requirement: STO-037 Document wrapper names derive from each wrapper's single body field

OSCAL defines one wrapper type for each document type. Each wrapper holds one body field ([PRS-013]), for example
`catalog` or `system-security-plan`, and the `$schema` directive field. The implementation SHALL name each wrapper
`<PascalCaseBodyField>Document`. It SHALL read the body field from the wrapper itself, with the `$schema` directive
field excluded.

#### Scenario: STO-037.01 Wrapper named from its body field

- **WHEN** a wrapper type holds a single body field `system-security-plan` plus the `$schema` directive field
- **THEN** the wrapper's canonical name is `SystemSecurityPlanDocument`

#### Scenario: STO-037.02 Schema directive field is excluded from derivation

- **WHEN** the derivation inspects a wrapper's fields to find its body field
- **THEN** the `$schema` directive field is not treated as the body field

#### Scenario: STO-037.03 The eight wrapper names

- **WHEN** the derivation names the document wrappers of the complete schema
- **THEN** the names are `CatalogDocument`, `ProfileDocument`, `ComponentDefinitionDocument`,
  `SystemSecurityPlanDocument`, `AssessmentPlanDocument`, `AssessmentResultsDocument`,
  `PlanOfActionAndMilestonesDocument`, and `MappingCollectionDocument`

### Requirement: STO-044 Each enum site is a named type, marked open or closed

Each enum site SHALL produce a canonical enum type, also for a closed enum. The kinds of enum are:

1. An enum in an `anyOf` with its base datatype is open, as [PRS-009] states.
2. An enum in an `allOf` with its base datatype is closed, as [PRS-009] states.

The naming manifest SHALL record whether each enum is open or closed. It does not record the enum values or member
names.

#### Scenario: STO-044.02 Closed enum gets a type

- **WHEN** the `parameter-selection` definition holds the values `one` and `one-or-more` in an `allOf` with a token
  datatype, in its `how-many` property
- **THEN** the derivation produces a closed enum type named `ParameterSelectionHowMany`

#### Scenario: STO-044.03 Open enum is marked open

- **WHEN** the `hash` definition holds the `algorithm` enum in an `anyOf` with a string datatype
- **THEN** the naming manifest marks `HashAlgorithm` as open

### Requirement: STO-048 Each pointer of an entry resolves and belongs to that entry only

The pointers of [STO-015] SHALL meet these constraints:

1. Each entry has one or more pointers. An entry has more than one pointer only when the derivation rules of this
   capability merge those places into one type.
2. A pointer occurs in no more than one entry.
3. Each pointer resolves to a subschema of the complete schema.
4. A scalar definition of [GEN-006] has no entry, unless it holds an enum directly, as [STO-045] defines.

#### Scenario: STO-048.01 Merged type holds every place

- **WHEN** one type comes from the two branches of the `parties` union
- **THEN** its entry holds the pointer of the place in each branch, and no other entry holds either pointer

#### Scenario: STO-048.02 Unresolvable pointer is invalid

- **WHEN** a manifest entry holds a pointer that does not resolve in the complete schema
- **THEN** the manifest is invalid

#### Scenario: STO-048.03 Scalar definition with an enum has an entry

- **WHEN** the `assessment-common:risk-status` definition holds an enum directly
- **THEN** the manifest has an entry of kind `enum` named `RiskStatus` for the definition

#### Scenario: STO-048.04 Scalar definition without an enum has no entry

- **WHEN** a definition wraps one constrained string value and holds no enum
- **THEN** no entry of the manifest holds the pointer of that definition

### Requirement: STO-053 The contract store publishes a requirement index

The contract store SHALL publish `openspec/requirements.json`, generated from the main specs. It holds a format version
and one entry for each requirement of each capability that the ledger gives `implemented-by` `binding` ([STO-061]), in
identifier order. Each entry holds the identifier, the capability, and the title. The contract store checks MUST fail
when the committed index differs from the generator output. The spec artifact SHALL hold the index.

#### Scenario: STO-053.01 Index entry of a requirement

- **WHEN** the main specs hold [PRS-001] in the document-parsing capability
- **THEN** the index has an entry with the identifier `PRS-001`, the capability `document-parsing`, and the title
  `Parse an OSCAL document from text or bytes`

#### Scenario: STO-053.02 Stale index fails the contract store checks

- **WHEN** a pull request adds a requirement to the main specs and does not regenerate the index
- **THEN** the contract store checks fail

#### Scenario: STO-053.03 Retired requirement has no entry

- **WHEN** the ledger retires a requirement identifier
- **THEN** the index has no entry for that identifier

#### Scenario: STO-053.04 Spec artifact holds the index

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `openspec/requirements.json`

#### Scenario: STO-053.05 Requirement that a binding implements has an entry

- **WHEN** the ledger gives the document-parsing capability `implemented-by` `binding`
- **THEN** the index has an entry for [PRS-001]

#### Scenario: STO-053.06 Requirement that the contract store implements has no entry

- **WHEN** the ledger gives the contract-store capability `implemented-by` `contract-store`
- **THEN** the index has no entry for [STO-053]

### Requirement: STO-056 The binding checker applies the identifier rules to the specs of a binding

The binding checker SHALL apply each identifier check of the contract store to the main specs and the identifier ledger
of a binding. It reads the contract store from the spec artifact that the binding pins. It SHALL also fail when:

1. A prefix in the ledger of the binding is a prefix of the contract store, as [SRF-010] states.
2. A citation that uses a prefix of the contract store names no live or retired identifier of a capability that a
   binding implements ([STO-061]).

#### Scenario: STO-056.01 Contract contract store prefix in the ledger of a binding fails

- **WHEN** the ledger of a binding holds the prefix `PRS`
- **THEN** the binding checker fails and names the prefix

#### Scenario: STO-056.02 Citation of a contract store identifier resolves

- **WHEN** a binding spec cites [PRS-001] or `[PRS-001.01]`, and the pinned spec artifact holds that identifier
- **THEN** the binding checker reports no failure for the citation

#### Scenario: STO-056.03 Citation of an unknown contract store identifier fails

- **WHEN** a binding spec cites `[PRS-999]`, and the pinned spec artifact neither holds nor retires it
- **THEN** the binding checker fails and names the citation

#### Scenario: STO-056.04 Identifier rule of the contract store applies to a binding

- **WHEN** a requirement heading in a binding spec has a number at or above `next` for its prefix in the ledger of
  the binding
- **THEN** the binding checker fails, as the contract store check fails for the same heading in the contract store

#### Scenario: STO-056.05 Citation of a requirement that the contract store implements fails

- **WHEN** a binding spec cites `[STO-053]`
- **THEN** the binding checker fails and names the citation

### Requirement: STO-058 The template config follows the contract store config

The template config of [STO-055] SHALL hold each entry of the contract store `openspec/config.yaml` that the contract
store does not mark as its own, with each contract store command or file replaced for a binding. It SHALL also hold
the prefix rule of [SRF-010], the citation rule of [STO-056], and a `references` entry for the contract store. The
contract store checks MUST fail when:

1. The template differs from that config with these changes.
2. A replaced or marked text is not in that config.

#### Scenario: STO-058.01 Changed contract store rule fails the contract store checks until the template follows

- **WHEN** a pull request changes an entry of the contract store `openspec/config.yaml` and does not regenerate the
  template
- **THEN** the contract store checks fail

#### Scenario: STO-058.02 Stale replacement fails the contract store checks

- **WHEN** a pull request rewords a contract-store-specific sentence of the contract store `openspec/config.yaml`, and
  the template replaces the old sentence
- **THEN** the contract store checks fail and name the sentence

#### Scenario: STO-058.03 Template names the binding checker for a contract store command

- **WHEN** an entry of the contract store `openspec/config.yaml` names `npm run spec-ids`
- **THEN** the same entry in the template names the binding checker instead

#### Scenario: STO-058.04 Entry of the contract store stays out of the template

- **WHEN** the contract store marks an entry of its `openspec/config.yaml` as its own
- **THEN** the template does not hold that entry, and the contract store checks pass

#### Scenario: STO-058.05 Stale mark fails the contract store checks

- **WHEN** the contract store marks as its own an entry that its `openspec/config.yaml` does not hold
- **THEN** the contract store checks fail and name the entry

### Requirement: STO-060 Each entry of the constraint manifest holds three groups of queries

Each entry SHALL hold these queries of [CNS-007], in the syntax of [STO-059]: the document context queries, the
element context queries for each element type whose element can hold a context node, except as [STO-068] states, and
the target queries.

#### Scenario: STO-060.01 An entry without target queries fails the manifest JSON Schema

- **WHEN** an entry of the manifest has no `target` member
- **THEN** the manifest does not conform to its JSON Schema, and the contract store checks fail

#### Scenario: STO-060.02 A target in another document

- **WHEN** the Metapath target of a constraint is a union of a path in the same document and a `doc()` path into
  another document
- **THEN** the target queries select only the nodes of that union in the same document

## REMOVED Requirements

### Requirement: STO-019 Canonical names are unique PascalCase identifiers

**Reason**: A consumer of the naming manifest applies these rules, so they are a rule for a binding. [GEN-004] replaces
this requirement. [STO-021] and [STO-022] keep the checks of the committed manifest.

**Migration**: A binding cites [GEN-004] where it cited this requirement.

### Requirement: STO-042 The naming manifest is the shared source of truth across languages

**Reason**: [STO-016] and [STO-017] state what the manifest records. The rule that a binding takes each name from the
manifest is a rule for a binding. [GEN-005] replaces this requirement.

**Migration**: A binding cites [GEN-005] where it cited this requirement.

### Requirement: STO-047 Scalar root wrappers collapse to plain aliased types

**Reason**: The form of a generated type is a rule for a binding. [GEN-006] replaces this requirement. [STO-048] keeps
the rule that a scalar definition has no manifest entry.

**Migration**: A binding cites [GEN-006] where it cited this requirement.

## ADDED Requirements

### Requirement: STO-061 The ledger says who implements the requirements of each capability

Each prefix entry of `openspec/spec-ids.yaml` SHALL hold `implemented-by`. The value is `binding` when a binding
implements the requirements of the capability, and `contract-store` when the contract store implements them. The
contract store checks MUST fail when a prefix entry has no `implemented-by`, or has another value.

#### Scenario: STO-061.01 Prefix entry without the flag fails

- **WHEN** a prefix entry of the ledger has no `implemented-by`
- **THEN** the contract store checks fail and name the prefix

#### Scenario: STO-061.02 New capability needs the flag

- **WHEN** a pull request adds a capability and its prefix entry has no `implemented-by`
- **THEN** the contract store checks fail

### Requirement: STO-062 The contract store publishes one README sticker for bindings

The contract store SHALL publish `docs/sticker.md`. The file holds the Markdown of one badge for the README of a
binding. The badge shows the `badge` member of the traceability record in the repository of the binding. The spec
artifact SHALL hold the file.

#### Scenario: STO-062.01 Spec artifact holds the sticker file

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `docs/sticker.md`

#### Scenario: STO-062.02 Sticker file holds one badge that reads the record

- **WHEN** a reader opens `docs/sticker.md`
- **THEN** the file holds the Markdown of one badge, and its URL reads `$.badge` from the record

### Requirement: STO-063 The binding checker writes the derived members of the record

The binding checker SHALL accept `--write`. It rewrites `badge` from the other members of the record. With `--results
<file>`, a JSON object with the arrays `failed` and `expected` of case identifiers, it also rewrites `corpus`, and it
sets `cases` to the number of cases in the pinned corpus. It changes no other member.

#### Scenario: STO-063.01 Write regenerates the badge

- **WHEN** a binding changes a status in its record and runs the checker with `--write`
- **THEN** `badge` holds the new shares, and the checker then reports no failure

#### Scenario: STO-063.02 Results set the corpus member

- **WHEN** a binding runs the checker with `--write --results` and a file with two failed and one expected case
- **THEN** `corpus.failed` has two identifiers, `corpus.expected` has one, and `corpus.cases` is the number of cases in
  the pinned corpus

#### Scenario: STO-063.03 Other members are unchanged

- **WHEN** a binding runs the checker with `--write`
- **THEN** `pin`, `operations` and `requirements` have the same value as before

### Requirement: STO-064 The binding checker checks the derived members of the record

The binding checker SHALL fail when:

1. `badge` differs from the text that [SRF-017] defines.
2. `corpus` breaks [SRF-019].
3. `requirements` breaks [SRF-016].

#### Scenario: STO-064.01 Stale badge fails

- **WHEN** a status changes and `badge` is not regenerated
- **THEN** the binding checker fails and names `badge`

#### Scenario: STO-064.02 Corpus count of another corpus fails

- **WHEN** `corpus.cases` is 360 and the pinned corpus has 370 cases
- **THEN** the binding checker fails and names `corpus.cases`

#### Scenario: STO-064.03 Identifier that is not a case fails

- **WHEN** `corpus.failed` holds an identifier that is not a case of the pinned corpus
- **THEN** the binding checker fails and names the identifier

#### Scenario: STO-064.04 Missing status fails

- **WHEN** the index of the pinned version holds [PRS-001], and `requirements` has no status for it
- **THEN** the binding checker fails and names `PRS-001`

### Requirement: STO-065 The hook and the install script read the pin from the record

The pre-commit hook and the install script SHALL read `pin.archive` and `pin.sha256` from the record. They SHALL need
no other setting of the pin. When the record does not exist, or has format 1, the install script SHALL take
`--archive` and `--sha256` and write that pin, and SHALL keep the `operations` of a record of format 1. It SHALL write
`pin.archive` relative to the repository root, and fail for an archive outside the repository. Then it SHALL run the
binding checker with `--write`.

#### Scenario: STO-065.01 Pin move edits one file

- **WHEN** a binding changes `pin` in its record and runs the install script from the new archive
- **THEN** the hook verifies the new archive, and no other file holds the old pin

#### Scenario: STO-065.02 First install writes the record

- **WHEN** a binding with no record runs the install script with `--archive` and `--sha256`
- **THEN** the script writes a record that holds that pin

#### Scenario: STO-065.03 Install script refreshes the badge

- **WHEN** a binding runs the install script after a pin move
- **THEN** `badge` holds the version in `VERSION` of the new archive

#### Scenario: STO-065.04 Install script moves a record of format 1

- **WHEN** a binding with a record of format 1 runs the install script with `--archive` and `--sha256`
- **THEN** the record has format 2, that pin, and the operations of the record of format 1

#### Scenario: STO-065.05 Install script keeps the archive path relative

- **WHEN** a binding runs the first install with an absolute path of an archive in the repository
- **THEN** `pin.archive` is the path of the archive relative to the root of the repository

### Requirement: STO-066 The spec artifact holds the specs of the capabilities that a binding implements

The spec artifact SHALL hold `openspec/specs/<capability>/spec.md` for each capability that the ledger gives
`implemented-by` `binding` ([STO-061]), and no other spec. The contract store checks MUST fail when the specs in the
archive differ from those capabilities.

#### Scenario: STO-066.01 Spec artifact holds the spec of a binding capability

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds `openspec/specs/document-parsing/spec.md`

#### Scenario: STO-066.02 Spec artifact holds no spec of a contract store capability

- **WHEN** the contract store builds the spec artifact
- **THEN** the archive holds no file in `openspec/specs/contract-store/`

#### Scenario: STO-066.03 Spec of a new binding capability must be in the archive

- **WHEN** the ledger gives a new capability `implemented-by` `binding`, and `CONTENTS` does not list its spec
- **THEN** the contract store checks fail and name the capability

### Requirement: STO-067 No file of the spec artifact cites a requirement that the contract store implements

A Markdown or JSON file of the spec artifact SHALL NOT cite a requirement or a scenario of a capability that the ledger
gives `implemented-by` `contract-store` ([STO-061]), and SHALL NOT link to or name the path of the spec of such a capability. A citation is
an identifier in square brackets, or an identifier in the `requirements` of a corpus case. The contract store checks
MUST fail for such a citation or link, and name the file.

#### Scenario: STO-067.01 Binding spec cites a requirement of the contract store

- **WHEN** a requirement of the document-parsing capability cites [STO-037]
- **THEN** the contract store checks fail and name `openspec/specs/document-parsing/spec.md`

#### Scenario: STO-067.02 Shipped document links to the contract store spec

- **WHEN** `corpus/1.2.3/README.md` links to `openspec/specs/contract-store/spec.md`
- **THEN** the contract store checks fail and name `corpus/1.2.3/README.md`

#### Scenario: STO-067.03 Corpus case names a scenario of the contract store

- **WHEN** a case in `corpus/1.2.3/cases.json` lists `STO-005.01` in its `requirements`
- **THEN** the contract store checks fail and name `corpus/1.2.3/cases.json`

#### Scenario: STO-067.04 Shipped file names the path of the contract store spec

- **WHEN** a JSON Schema of `manifest/` holds the text `See openspec/specs/contract-store`
- **THEN** the contract store checks fail and name that file

### Requirement: STO-068 An allowed-values entry has element context queries only where an element decides it

An `allowed-values` entry SHALL have the element context queries of [CNS-007] for an element type when, and only when,
the element holds the context node of each entry that can be in the applicable set of [CNS-008] of each target node of
the entry in an element of that type.

#### Scenario: STO-068.01 The property entry has no element context queries for the type property

- **WHEN** the entry on `property` lists only the name `marking`, and an entry declared on a control lists more names
  for the properties of the control
- **THEN** the entry on `property` has no element context queries for the type `property`
