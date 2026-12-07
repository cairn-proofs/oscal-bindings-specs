//go:build matches

// The calls of Api.CheckMatches of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator has Api.CheckMatches. A renamed function is a
// compile error here. Without it the program is built with run-nomatches.go and runs with --matches off.
package main

import (
	api "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Api"
	parser "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Parser"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

const matchesAvailable = true

// buildMatches builds a matches entry. The result is an error for a pattern that the evaluator does not support.
func buildMatches(id spec.Option, e entryJSON) parser.Result {
	return parser.Companion_Default___.BuildMatchesEntry(id, strs(e.Context.Document), strs(e.Target), str(e.Pattern))
}

// checkMatches runs Api.CheckMatches.
func checkMatches(es _dafny.Sequence, d spec.Json) _dafny.Sequence {
	return api.Companion_Default___.CheckMatches(es, d)
}
