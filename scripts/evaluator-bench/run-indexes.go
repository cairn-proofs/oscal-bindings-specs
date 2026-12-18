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

//go:build indexes

// The calls of Api.CheckIndexes of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator has Api.CheckIndexes. A renamed function is a
// compile error here. Without it the program is built with run-noindexes.go and runs with --indexes off.
package main

import (
	"fmt"

	api "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Api"
	parser "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Parser"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

const indexesAvailable = true

// keyFieldsOf builds the key fields of an entry. The prefix of a key field is an Option<string>. The manifest omits a
// prefix that does not apply.
func keyFieldsOf(e entryJSON) _dafny.Sequence {
	var keyFields []interface{}
	for _, kf := range e.KeyFields {
		prefix := spec.Companion_Option_.Create_None_()
		if kf.Prefix != nil {
			prefix = spec.Companion_Option_.Create_Some_(str(*kf.Prefix))
		}
		k := parser.Companion_Default___.BuildKeyField(strs(kf.Target), prefix)
		ok, isOk := k.Get_().(parser.Result_Ok)
		if !isOk {
			die(fmt.Errorf("entry: %s", fromStr(k.Get_().(parser.Result_Err).Msg)))
		}
		keyFields = append(keyFields, ok.Value)
	}
	return _dafny.SeqOf(keyFields...)
}

// buildIndex builds an index entry. The name is the `index-name` of the manifest entry. The checker reads the flag
// `partial` from the index entries only, because the flag of the index decides.
func buildIndex(id spec.Option, e entryJSON) parser.Result {
	return parser.Companion_Default___.BuildIndexEntry(id, str(e.IndexName), strs(e.Context.Document), strs(e.Target), keyFieldsOf(e), e.Partial)
}

// buildHasKey builds an index-has-key entry.
func buildHasKey(id spec.Option, e entryJSON) parser.Result {
	return parser.Companion_Default___.BuildHasKeyEntry(id, str(e.IndexName), strs(e.Context.Document), strs(e.Target), keyFieldsOf(e))
}

// checkIndexes runs Api.CheckIndexes.
func checkIndexes(ixs _dafny.Sequence, hks _dafny.Sequence, d spec.Json) _dafny.Sequence {
	return api.Companion_Default___.CheckIndexes(ixs, hks, d)
}
