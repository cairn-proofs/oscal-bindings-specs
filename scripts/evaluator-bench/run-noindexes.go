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
