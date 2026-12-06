//go:build !unique

// The stub of the Api.CheckIsUnique calls of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator lacks Api.CheckIsUnique, and runs the program with
// --unique off.
package main

import (
	parser "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Parser"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

const uniqueAvailable = false

func buildUniq(spec.Option, entryJSON) parser.Result { panic("built without Api.CheckIsUnique") }

func checkUnique(_dafny.Sequence, spec.Json) _dafny.Sequence { panic("built without Api.CheckIsUnique") }
