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

//go:build phases && expect

// The phase timings of expect of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator has Api.CheckExpect and defines each internal
// step. A renamed step is a compile error here, and the runner names the step before it builds.
package main

import (
	impl "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Impl"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

// expectSteps runs `Api.CheckExpect` step by step: the index build on the entries that ExpectAsEntry maps, then
// ExpectEntryFailuresI. lap(name) is called after each step. It gives the number of failures.
func expectSteps(d spec.Json, lap func(string)) int {
	mapped := make([]interface{}, int(expectSeq.Cardinality()))
	for i := range mapped {
		mapped[i] = spec.Companion_Default___.ExpectAsEntry(expectSeq.Select(uint32(i)).(spec.ExpectEntry))
	}
	idx := impl.Companion_Default___.BuildQIndexI(_dafny.SeqOf(mapped...), d)
	lap("expect-index")
	ob := newBuf()
	for i := 0; i < int(expectSeq.Cardinality()); i++ {
		ob.AppendSeq(impl.Companion_Default___.ExpectEntryFailuresI(expectSeq.Select(uint32(i)).(spec.ExpectEntry), d, idx))
	}
	n := int(ob.ToSeq().Cardinality())
	lap("expect-failures")
	return n
}
