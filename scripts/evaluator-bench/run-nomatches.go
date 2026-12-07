//go:build !matches

// The stub of the Api.CheckMatches calls of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator lacks Api.CheckMatches, and runs the program with
// --matches off.
package main

import (
	parser "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Parser"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

const matchesAvailable = false

func buildMatches(spec.Option, entryJSON) parser.Result { panic("built without Api.CheckMatches") }
func checkMatches(_dafny.Sequence, spec.Json) _dafny.Sequence {
	panic("built without Api.CheckMatches")
}
