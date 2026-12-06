//go:build !indexes

// The stub of the Api.CheckIndexes calls of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator lacks Api.CheckIndexes, and runs the program with
// --indexes off.
package main

import (
	parser "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Parser"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

const indexesAvailable = false

func buildIndex(spec.Option, entryJSON) parser.Result  { panic("built without Api.CheckIndexes") }
func buildHasKey(spec.Option, entryJSON) parser.Result { panic("built without Api.CheckIndexes") }
func checkIndexes(_dafny.Sequence, _dafny.Sequence, spec.Json) _dafny.Sequence {
	panic("built without Api.CheckIndexes")
}
