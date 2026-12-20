# Spec Delta

## MODIFIED Requirements

### Requirement: FAC-006 The assessment period of Assessment Results aggregates result dates

For Assessment Results, the accessor of [FAC-004] SHALL return the earliest start of the results.
It SHALL return the end by these rules:

1. When each result has an end, the end is the latest end of the results.
2. When one or more results have no end, the end is empty. The document then does not establish
   when the evidence collection ends.

Source: NIST sets no rule.

#### Scenario: FAC-006.01 Assessment Results period aggregates result dates

- **WHEN** the caller requests the assessment period of an Assessment Results document in which
  each result has an end
- **THEN** the accessor returns the earliest result start and the latest result end

#### Scenario: FAC-006.02 A result with no end gives an empty end

- **WHEN** Assessment Results has a first result with the start `2026-03-01T09:00:00Z` and no end,
  and a second result from `2026-03-01T10:00:00Z` to `2026-03-01T11:00:00Z`
- **THEN** the start is `2026-03-01T09:00:00Z` and the end is empty

#### Scenario: FAC-006.03 A result with no end gives an empty end wherever it is

- **WHEN** Assessment Results has a first result from `2026-03-01T09:00:00Z` to
  `2026-03-01T10:00:00Z`, and a second result with the start `2026-03-01T11:00:00Z` and no end
- **THEN** the start is `2026-03-01T09:00:00Z` and the end is empty
