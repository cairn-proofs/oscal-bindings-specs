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

//go:build unique

// The calls of Api.CheckIsUnique of the Go benchmark program. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts builds with this file when the evaluator has Api.CheckIsUnique. A renamed function is a
// compile error here. Without it the program is built with run-nounique.go and runs with --unique off.
package main

import (
	"fmt"

	api "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Api"
	parser "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Parser"
	spec "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-go/internal/evaluator/dafny"
)

const uniqueAvailable = true

// buildUniq builds an is-unique entry. The prefix of a key field is an Option<string>. The manifest omits a prefix that
// does not apply.
func buildUniq(id spec.Option, e entryJSON) parser.Result {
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
	return parser.Companion_Default___.BuildUniqEntry(id, strs(e.Context.Document), strs(e.Target), _dafny.SeqOf(keyFields...))
}

// checkUnique runs Api.CheckIsUnique.
func checkUnique(entries _dafny.Sequence, d spec.Json) _dafny.Sequence {
	return api.Companion_Default___.CheckIsUnique(entries, d)
}
