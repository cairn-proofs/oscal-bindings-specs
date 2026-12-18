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

//go:build expect

// The calls of Api.CheckExpect of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator has Api.CheckExpect. A renamed function is a
// compile error here. Without it the program is built with run-noexpect.go and runs with --expect off.
package main

import (
	api "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Api"
	parser "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Parser"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

const expectAvailable = true

// buildExpect builds an expect entry. The test is the `test` query of the manifest entry.
func buildExpect(id spec.Option, e entryJSON) parser.Result {
	return parser.Companion_Default___.BuildExpectEntry(id, strs(e.Context.Document), strs(e.Target), str(e.Test))
}

// checkExpect runs Api.CheckExpect.
func checkExpect(es _dafny.Sequence, d spec.Json) _dafny.Sequence {
	return api.Companion_Default___.CheckExpect(es, d)
}
