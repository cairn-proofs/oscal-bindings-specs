// Copyright 2026 Always August, LLC
// SPDX-License-Identifier: Apache-2.0
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

//go:build phases && indexes

// The phase timings of index and index-has-key of the Go benchmark program. It is store tooling and is not in the
// archive. scripts/bench-evaluator.ts builds with this file when the evaluator has Api.CheckIndexes and defines each
// internal step. A renamed step is a compile error here, and the runner names the step before it builds.
package main

import (
	impl "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Impl"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

// indexesSteps runs `Api.CheckIndexes` step by step: the index build on the entries that IndexAsEntry and HasKeyAsEntry
// map, then ProcessAllNamesI, which builds the index of each name and gives the failures of each entry. lap(name) is
// called after each step. It gives the number of failures.
func indexesSteps(d spec.Json, lap func(string)) int {
	nIx := int(indexSeq.Cardinality())
	nHk := int(hasKeySeq.Cardinality())
	mapped := make([]interface{}, nIx+nHk)
	for i := 0; i < nIx; i++ {
		mapped[i] = spec.Companion_Default___.IndexAsEntry(indexSeq.Select(uint32(i)).(spec.IndexEntry))
	}
	for i := 0; i < nHk; i++ {
		mapped[nIx+i] = spec.Companion_Default___.HasKeyAsEntry(hasKeySeq.Select(uint32(i)).(spec.HasKeyEntry))
	}
	idx := impl.Companion_Default___.BuildQIndexI(_dafny.SeqOf(mapped...), d)
	lap("indexes-index")
	ires, hres := impl.Companion_Default___.ProcessAllNamesI(indexSeq, hasKeySeq, d, idx)
	n := 0
	for i := 0; i < int(ires.Cardinality()); i++ {
		n += int(ires.Select(uint32(i)).(_dafny.Sequence).Cardinality())
	}
	for i := 0; i < int(hres.Cardinality()); i++ {
		n += int(hres.Select(uint32(i)).(_dafny.Sequence).Cardinality())
	}
	lap("indexes-names")
	return n
}
