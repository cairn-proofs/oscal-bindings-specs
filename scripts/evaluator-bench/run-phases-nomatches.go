//go:build phases && !matches

// The stub of the matches phase timings of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator lacks Api.CheckMatches.
package main

import spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"

func matchesSteps(spec.Json, func(string)) int { panic("built without Api.CheckMatches") }
