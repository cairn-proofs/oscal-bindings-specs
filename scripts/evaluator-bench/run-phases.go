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

//go:build phases

// The phase timings of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator defines each internal step. A renamed step is a
// compile error here, and the runner names the step before it builds.
package main

import (
	"time"

	data "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Data"
	impl "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Impl"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

const phasesAvailable = true

func newBuf() *data.Buf {
	buf := data.New_Buf_()
	buf.Ctor__(spec.Companion_Failure_.Create_Failure_(spec.Companion_Option_.Create_None_(), _dafny.SeqOf()))
	return buf
}

// steps runs `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` or
// `Api.CheckMatches` step by step: the steps of Impl.CheckAllowedValues and Impl.CheckHasCardinality, uniqueSteps for
// is-unique, indexesSteps for index, expectSteps for expect and matchesSteps for matches. lap(name) is called after each step. It gives the number of failures.
func steps(d spec.Json, which string, lap func(string)) int {
	if which == "unique" {
		return uniqueSteps(d, lap)
	}
	if which == "indexes" {
		return indexesSteps(d, lap)
	}
	if which == "expect" {
		return expectSteps(d, lap)
	}
	if which == "matches" {
		return matchesSteps(d, lap)
	}
	if which == "check" {
		idx := impl.Companion_Default___.BuildQIndexI(entrySeq, d)
		lap("index")
		tg, total := impl.Companion_Default___.TargetsAllI(entrySeq, d, idx)
		lap("targets")
		app := impl.Companion_Default___.BuildTableI(tg, total)
		lap("table")
		ob := newBuf()
		for i := 0; i < int(entrySeq.Cardinality()); i++ {
			impl.Companion_Default___.EntryFailuresI(entrySeq, d, tg, app, _dafny.IntOfInt(i), ob)
		}
		n := int(ob.ToSeq().Cardinality())
		lap("failures")
		return n
	}
	mapped := make([]interface{}, int(cardSeq.Cardinality()))
	for i := range mapped {
		mapped[i] = spec.Companion_Default___.AsEntry(cardSeq.Select(uint32(i)).(spec.CardEntry))
	}
	idx := impl.Companion_Default___.BuildQIndexI(_dafny.SeqOf(mapped...), d)
	lap("card-index")
	ob := newBuf()
	for i := 0; i < int(cardSeq.Cardinality()); i++ {
		ob.AppendSeq(impl.Companion_Default___.CardEntryFailuresI(cardSeq.Select(uint32(i)).(spec.CardEntry), d, idx))
	}
	n := int(ob.ToSeq().Cardinality())
	lap("card-failures")
	return n
}

// phasesOf gives the phases of one entry point, timed once.
func phasesOf(d spec.Json, which string, expectedCount int) []phase {
	var phases []phase
	last := time.Now()
	n := steps(d, which, func(name string) {
		phases = append(phases, phase{Name: name, Ms: ms(time.Since(last))})
		last = time.Now()
	})
	if n != expectedCount {
		unstable("phases of "+which, n, expectedCount)
	}
	return phases
}
