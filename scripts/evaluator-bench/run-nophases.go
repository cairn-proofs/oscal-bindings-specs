//go:build !phases

// The stub of the phase timings of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator lacks an internal step and the phases are optional.
package main

import spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"

const phasesAvailable = false

func phasesOf(spec.Json, string, int) []phase { return nil }
