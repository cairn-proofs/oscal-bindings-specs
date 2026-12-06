//go:build phases && unique

// The phase timings of is-unique of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator has Api.CheckIsUnique and defines each internal
// step. A renamed step is a compile error here, and the runner names the step before it builds.
package main

import (
	impl "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Impl"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

// uniqueSteps runs `Api.CheckIsUnique` step by step: the index build on the entries that UniqAsEntry maps, then
// UniqEntryFailuresI. lap(name) is called after each step. It gives the number of failures.
func uniqueSteps(d spec.Json, lap func(string)) int {
	mapped := make([]interface{}, int(uniqSeq.Cardinality()))
	for i := range mapped {
		mapped[i] = spec.Companion_Default___.UniqAsEntry(uniqSeq.Select(uint32(i)).(spec.UniqEntry))
	}
	idx := impl.Companion_Default___.BuildQIndexI(_dafny.SeqOf(mapped...), d)
	lap("unique-index")
	ob := newBuf()
	for i := 0; i < int(uniqSeq.Cardinality()); i++ {
		ob.AppendSeq(impl.Companion_Default___.UniqEntryFailuresI(uniqSeq.Select(uint32(i)).(spec.UniqEntry), d, idx))
	}
	n := int(ob.ToSeq().Cardinality())
	lap("unique-failures")
	return n
}
