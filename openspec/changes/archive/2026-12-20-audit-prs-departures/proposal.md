# Proposal

## Why

The departure ledger `openspec/oscal-departures.yaml` is the only record of a place where the
contract gives a result that a tool that follows the NIST sources would not give. Nothing checks
that the ledger is complete (#284). Since #283, a parse error names the departure of its rule from
the ledger ([PRS-030]). A departure that the ledger lacks is reported as a rule of NIST. The
draft release notes list changed departures, so they never announce an unrecorded one.

#284 splits the audit into one change for each capability. This change is the PRS package: the 14
requirements of `document-parsing` on the list `missing-source` of
`openspec/oscal-classification.yaml`. No person recorded a review of them.

## What Changes

1. 13 of the 14 requirements get one `Source:` line, and leave the list `missing-source`. The list
   goes from 62 to 49 identifiers. [PRS-007] stays on the list (see Out of scope).
2. No rule and no scenario changes. Three requirements get shorter wording, so that each
   description with its `Source:` line stays at 500 characters or less ([design.md, D4]).
3. The ledger gets three entries:
   1. [PRS-016] and [PRS-018], kind `chooses-between-sources`. Three NIST sources name a format
      for an email address, and they disagree. The contract follows the pattern of the schema.
   2. [PRS-020], kind `fills-silence`. RFC 8259 leaves a duplicate key open, and NIST states no
      result.
   3. [PRS-023], kind `fills-silence`. RFC 8259 leaves a lone surrogate escape open, and NIST
      states no result.
4. The audit results for the 14 requirements are in [design.md](design.md).

No rule changes, so no binding result changes. A parse error carries the first departure of its
rule ([PRS-030]). The three new entries do not change that departure for any value:

1. D-013 stays the first departure of [PRS-018].
2. The email entry is about values that the contract accepts, so no parse error carries it.
3. The schema check does not see a duplicate key or a lone surrogate escape, so [PRS-030] does not
   apply to them. A parse error for either fault carries no departure before and after this
   change. The ledger entries record the departures for the release notes and for readers.

`VERSION` is `0.14.0+oscal.1.2.3`, one minor step above the latest release `v0.13.0+oscal.1.2.3`,
so `VERSION` does not change.

### Audit results

| Result | Requirements |
|---|---|
| Follows NIST | PRS-004, PRS-005, PRS-008, PRS-009, PRS-024, PRS-025 |
| Departs, already in the ledger | PRS-017 (D-008), PRS-018 (D-013), PRS-019 (D-012), PRS-026 (D-014) |
| Departs, new entry | PRS-016 and PRS-018 (`chooses-between-sources`), PRS-020 and PRS-023 (`fills-silence`) |
| Open decision | PRS-007: #290 |

The audit found three departures that the ledger did not record. [design.md](design.md) gives the
evidence for each requirement.

Out of scope:

1. The regex dialect of [PRS-007]. The JSON Schema points to ECMA-262, the XSD names other white
   space, and bindings give different results for the pattern of `StringDatatype`. #290 holds the
   decision. [PRS-007] stays on `missing-source` until #290 records its result.
2. The other changes of #249 to the 13 requirements. #249 rebases onto this change.
3. The upstream reports of the three new entries. The workflow follow-up holds them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

1. `document-parsing`: 13 requirements get a `Source:` line. No rule or scenario changes.

## Impact

1. Bindings: none. No result changes, so no binding needs a pin move for this change alone.
2. Hand-edited files: `openspec/oscal-departures.yaml` and `openspec/oscal-classification.yaml`.
3. Generated files: `openspec/requirements.json`, `docs/oscal-departures.json` and
   `docs/oscal-departures.md`.

[design.md, D4]: design.md#d4-shorter-text-in-three-requirements
[PRS-007]: ../../specs/document-parsing/spec.md#requirement-prs-007-regex-patterns-follow-a-defined-portability-rule
[PRS-016]: ../../specs/document-parsing/spec.md#requirement-prs-016-the-patterns-of-the-schema-decide-a-value-not-its-format-keyword
[PRS-018]: ../../specs/document-parsing/spec.md#requirement-prs-018-an-email-address-holds-no-control-character
[PRS-020]: ../../specs/document-parsing/spec.md#requirement-prs-020-a-json-object-has-no-two-members-with-the-same-key
[PRS-023]: ../../specs/document-parsing/spec.md#requirement-prs-023-a-json-string-has-no-lone-surrogate-escape
[PRS-030]: ../../specs/document-parsing/spec.md#requirement-prs-030-a-schema-fault-of-a-rule-that-departs-from-oscal-carries-its-departure
