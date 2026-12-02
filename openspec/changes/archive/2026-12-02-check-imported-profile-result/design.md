# Design

## Context

The reference oracle, `scripts/profile-resolver.ts`, checks only the catalog that the operation
returns. See [the proposal](proposal.md#why).

## Goals / Non-Goals

**Goals:**

1. A profile that does not resolve alone does not resolve as an import.

**Non-Goals:**

1. A change to the constraint rule. Each catalog can still fail the constraint manifest.

## Decisions

### D1. Check the catalog of each imported profile

The oracle checks the catalog of an imported profile before the import uses it. A typed model
builds a schema-valid object. A binding can thus call its own resolve steps for an imported
profile.

Alternative: check only the returned catalog. Rejected, because a binding then needs a form that
holds a schema-invalid catalog.

## Risks / Trade-offs

1. A profile whose import excludes the invalid object reports an error. The author corrects the
   imported profile.
