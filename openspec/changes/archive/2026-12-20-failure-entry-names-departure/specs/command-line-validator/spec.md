# Spec Delta

## MODIFIED Requirements

### Requirement: CLI-005 Each failure of the report holds one structured entry

Each failure object that the command-line validator writes under [CLI-004] SHALL describe one
structured entry of the parse error. The object has these members, those that a later requirement
adds, and no other:

1. `location`: the location of the entry, as [PRS-021] and [PRS-015] state it.
2. `message`: one non-empty string for a person. The contract does not define its text.
3. `id`: only for a constraint failure of [PRS-015], the `id` of its manifest entry.

#### Scenario: CLI-005.01 Schema failure

- **WHEN** the validator receives `--json` and the path of a catalog whose metadata has no `title`
- **THEN** the report holds a failure object with the `location` `$['catalog']['metadata']`, a
  `message`, and no `id`

#### Scenario: CLI-005.02 Constraint failure

- **WHEN** the validator receives `--json` and the path of a catalog that conforms to the schema.
  The first property of the first control in it has a name that the manifest entry
  `oscal-control-prop-name` rejects
- **THEN** the report holds a failure object with the `id` `oscal-control-prop-name` and the
  `location` `$['catalog']['controls'][0]['props'][0]['name']`

## ADDED Requirements

### Requirement: CLI-008 Each failure object of the report holds the departure of its entry

Each failure object that the command-line validator writes under [CLI-005] SHALL hold the member
`departure` when its structured entry carries a departure of [ERR-017]. The value is that
departure. Another failure object SHALL NOT hold `departure`.

#### Scenario: CLI-008.01 Schema failure with a departure

- **WHEN** the index entry of `PRS-017` in `openspec/requirements.json` holds `departures`, and the
  validator receives `--json` and the path of a catalog in which the `href` of the first rlink of
  the first resource is `a b`, and the catalog has no other fault
- **THEN** the report holds one failure object, with the `location`
  `$['catalog']['back-matter']['resources'][0]['rlinks'][0]['href']`, the `departure` that the
  entry carries, and no `id`

#### Scenario: CLI-008.02 Schema failure without a departure

- **WHEN** the validator receives `--json` and the path of a catalog whose metadata has no `title`
- **THEN** the failure object of the report has no `departure`
