# Design

## Context

See [the proposal](proposal.md#why).

## Goals / Non-Goals

**Goals:**

1. One pruning result for the params of a custom group.

**Non-Goals:**

1. A change to the pruning of other objects.

## Decisions

### D1. Keep each param of a custom group

A param that the group declares and a param that [PRR-032] copies get the same rule. A reference
that a kept param holds counts.

Alternative: prune a copied param that no reference names. Rejected, because the copy that NIST
requires then has no effect for that param.

## Risks / Trade-offs

1. The result can hold a param that no control uses.

[PRR-032]: ../../specs/profile-resolution/spec.md#requirement-prr-032-a-custom-group-with-an-included-group
