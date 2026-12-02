# Design

## Context

See [the proposal](proposal.md#why). The reference oracle already obeys each rule.

## Goals / Non-Goals

**Goals:**

1. A corpus case that fails for each of the six defects.

**Non-Goals:**

1. A change to the reference oracle.

## Decisions

### D1. One scenario for each case

Each case cites a scenario that states what the case proves.

Alternative: cite the nearest present scenario. Rejected, because that scenario does not state the
behavior.

## Risks / Trade-offs

1. The case of PRR-033.04 uses identifiers that are not usual. It is the only case that separates
   code point order from UTF-16 code unit order.
