//go:build phases && !unique

// The stub of the is-unique phase timings of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator lacks Api.CheckIsUnique.
package main

import spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"

func uniqueSteps(spec.Json, func(string)) int { panic("built without Api.CheckIsUnique") }
