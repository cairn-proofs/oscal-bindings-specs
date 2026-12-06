//go:build phases && !expect

// The stub of the expect phase timings of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator lacks Api.CheckExpect.
package main

import spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"

func expectSteps(spec.Json, func(string)) int { panic("built without Api.CheckExpect") }
