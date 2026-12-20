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

// Test program of the Go evaluator (STO-074). It is store tooling and is not in the archive.
// The checker copies this file to cmd/corpus/ of a scratch module that requires the module of evaluator/go/ and
// replaces it with a copy of that directory (writeGoCheckModule of scripts/evaluator.ts).
// Usage: corpus MANIFEST WORK
//
//	MANIFEST  manifest/<release>/constraints.json
//	WORK      a JSON list of { id, input }, where input is the path of a JSON document
//
// It prints one JSON line first, { rejected: [id] }: the identifiers of the `matches` entries that
// `Parser.BuildMatchesEntry` rejects. The program holds no list of these entries. It runs the other entries.
// For each work item it prints one JSON line, { id, failures: [{ id, location }], ms }. The failures are those of
// `Api.Check`, `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and
// `Api.CheckMatches`, in one list. ms is the time of the six calls together, in milliseconds.
// The location is an RFC 9535 Normalized Path. A failure of an entry without an identifier has the identifier "<null-id>".
package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"strings"
	"time"

	api "github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/Api"
	parser "github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/Parser"
	spec "github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/Spec"
	_dafny "github.com/cairn-proofs/oscal-bindings-specs/evaluator/go/dafny"
)

func str(s string) _dafny.Sequence { return _dafny.UnicodeSeqOfUtf8Bytes(s) }

func strs(list []string) _dafny.Sequence {
	items := make([]interface{}, len(list))
	for i, s := range list {
		items[i] = str(s)
	}
	return _dafny.SeqOf(items...)
}

// bound builds the Option<nat> of a bound. The manifest omits a bound that does not apply.
func bound(n *int64) spec.Option {
	if n == nil {
		return spec.Companion_Option_.Create_None_()
	}
	return spec.Companion_Option_.Create_Some_(_dafny.IntOfInt64(*n))
}

// prefix builds the Option<string> of the prefix of a key field. The manifest omits a prefix that does not apply.
func prefix(p *string) spec.Option {
	if p == nil {
		return spec.Companion_Option_.Create_None_()
	}
	return spec.Companion_Option_.Create_Some_(str(*p))
}
func fromStr(seq _dafny.Sequence) string { return _dafny.SequenceVerbatimString(seq, false) }

// value reads one JSON value and keeps the order of the members and the text of a number.
func value(dec *json.Decoder) (spec.Json, error) {
	tok, err := dec.Token()
	if err != nil {
		return spec.Json{}, err
	}
	switch t := tok.(type) {
	case nil:
		return spec.Companion_Json_.Create_JNull_(), nil
	case bool:
		return spec.Companion_Json_.Create_JBool_(t), nil
	case json.Number:
		return spec.Companion_Json_.Create_JNum_(str(t.String())), nil
	case string:
		return spec.Companion_Json_.Create_JStr_(str(t)), nil
	case json.Delim:
		var items []interface{}
		for dec.More() {
			if t == '{' {
				keyTok, err := dec.Token()
				if err != nil {
					return spec.Json{}, err
				}
				v, err := value(dec)
				if err != nil {
					return spec.Json{}, err
				}
				items = append(items, spec.Companion_Member_.Create_Member_(str(keyTok.(string)), v))
			} else {
				v, err := value(dec)
				if err != nil {
					return spec.Json{}, err
				}
				items = append(items, v)
			}
		}
		if _, err := dec.Token(); err != nil {
			return spec.Json{}, err
		}
		if t == '{' {
			return spec.Companion_Json_.Create_JObj_(_dafny.SeqOf(items...)), nil
		}
		return spec.Companion_Json_.Create_JArr_(_dafny.SeqOf(items...)), nil
	}
	return spec.Json{}, fmt.Errorf("unexpected token %v", tok)
}

func normalizedName(name string) string {
	var b strings.Builder
	for _, c := range name {
		switch {
		case c == '\b':
			b.WriteString(`\b`)
		case c == '\f':
			b.WriteString(`\f`)
		case c == '\n':
			b.WriteString(`\n`)
		case c == '\r':
			b.WriteString(`\r`)
		case c == '\t':
			b.WriteString(`\t`)
		case c == '\'':
			b.WriteString(`\'`)
		case c == '\\':
			b.WriteString(`\\`)
		case c < 0x20:
			fmt.Fprintf(&b, `\u%04x`, c)
		default:
			b.WriteRune(c)
		}
	}
	return b.String()
}

func normalizedPath(path _dafny.Sequence) string {
	out := "$"
	for it := _dafny.Iterate(path); ; {
		s, ok := it()
		if !ok {
			return out
		}
		seg := s.(spec.Seg)
		if seg.Is_SKey() {
			out += "['" + normalizedName(fromStr(seg.Dtor_k())) + "']"
		} else {
			out += "[" + seg.Dtor_i().String() + "]"
		}
	}
}

type entryJSON struct {
	ID         *string                     `json:"id"`
	Kind       string                      `json:"kind"`
	Context    struct{ Document []string } `json:"context"`
	Target     []string                    `json:"target"`
	Values     []string                    `json:"values"`
	AllowOther bool                        `json:"allow-other"`
	MinOccurs  *int64                      `json:"min-occurs"`
	MaxOccurs  *int64                      `json:"max-occurs"`
	IndexName  string                      `json:"index-name"`
	Test       string                      `json:"test"`
	Pattern    string                      `json:"pattern"`
	Partial    bool                        `json:"partial"`
	KeyFields  []struct {
		Target []string `json:"target"`
		Prefix *string  `json:"prefix"`
	} `json:"key-fields"`
}

type failure struct {
	ID       string `json:"id"`
	Location string `json:"location"`
}

type result struct {
	ID       string    `json:"id"`
	Failures []failure `json:"failures"`
	Ms       float64   `json:"ms"`
}

func main() {
	if len(os.Args) != 3 {
		fmt.Fprintln(os.Stderr, "usage: corpus MANIFEST WORK")
		os.Exit(2)
	}
	var manifest struct{ Entries []entryJSON }
	read(os.Args[1], &manifest)
	var work []struct{ ID, Input string }
	read(os.Args[2], &work)

	var entries, cardEntries, uniqEntries, indexEntries, hasKeyEntries, expectEntries, matchesEntries []interface{}
	rejected := []string{}
	for _, e := range manifest.Entries {
		if e.Kind != "allowed-values" && e.Kind != "has-cardinality" && e.Kind != "is-unique" && e.Kind != "index" && e.Kind != "index-has-key" && e.Kind != "expect" && e.Kind != "matches" {
			continue
		}
		id := spec.Companion_Option_.Create_None_()
		if e.ID != nil {
			id = spec.Companion_Option_.Create_Some_(str(*e.ID))
		}
		if e.Kind == "matches" {
			// The builder gives an error for a pattern outside the supported set. The entry is then reported, not run.
			m := parser.Companion_Default___.BuildMatchesEntry(id, strs(e.Context.Document), strs(e.Target), str(e.Pattern))
			if mOk, isOk := m.Get_().(parser.Result_Ok); isOk {
				matchesEntries = append(matchesEntries, mOk.Value)
			} else if e.ID != nil {
				rejected = append(rejected, *e.ID)
			} else {
				rejected = append(rejected, "<null-id>")
			}
			continue
		}
		var r parser.Result
		if e.Kind == "allowed-values" {
			r = parser.Companion_Default___.BuildEntry(id, strs(e.Context.Document), strs(e.Target), strs(e.Values), e.AllowOther)
		} else if e.Kind == "has-cardinality" {
			r = parser.Companion_Default___.BuildCardEntry(id, strs(e.Context.Document), strs(e.Target), bound(e.MinOccurs), bound(e.MaxOccurs))
		} else if e.Kind == "expect" {
			r = parser.Companion_Default___.BuildExpectEntry(id, strs(e.Context.Document), strs(e.Target), str(e.Test))
		} else {
			var keyFields []interface{}
			for _, kf := range e.KeyFields {
				k := parser.Companion_Default___.BuildKeyField(strs(kf.Target), prefix(kf.Prefix))
				kOk, isOk := k.Get_().(parser.Result_Ok)
				if !isOk {
					fmt.Fprintf(os.Stderr, "entry: %s\n", fromStr(k.Get_().(parser.Result_Err).Msg))
					os.Exit(1)
				}
				keyFields = append(keyFields, kOk.Value)
			}
			// The name of an `index` or `index-has-key` entry is its `index-name`. The checker reads the flag `partial`
			// from the `index` entries only, because the flag of the index decides (CNS-015).
			if e.Kind == "is-unique" {
				r = parser.Companion_Default___.BuildUniqEntry(id, strs(e.Context.Document), strs(e.Target), _dafny.SeqOf(keyFields...))
			} else if e.Kind == "index" {
				r = parser.Companion_Default___.BuildIndexEntry(id, str(e.IndexName), strs(e.Context.Document), strs(e.Target), _dafny.SeqOf(keyFields...), e.Partial)
			} else {
				r = parser.Companion_Default___.BuildHasKeyEntry(id, str(e.IndexName), strs(e.Context.Document), strs(e.Target), _dafny.SeqOf(keyFields...))
			}
		}
		ok, isOk := r.Get_().(parser.Result_Ok)
		if !isOk {
			fmt.Fprintf(os.Stderr, "entry: %s\n", fromStr(r.Get_().(parser.Result_Err).Msg))
			os.Exit(1)
		}
		switch e.Kind {
		case "allowed-values":
			entries = append(entries, ok.Value)
		case "has-cardinality":
			cardEntries = append(cardEntries, ok.Value)
		case "index":
			indexEntries = append(indexEntries, ok.Value)
		case "index-has-key":
			hasKeyEntries = append(hasKeyEntries, ok.Value)
		case "expect":
			expectEntries = append(expectEntries, ok.Value)
		default:
			uniqEntries = append(uniqEntries, ok.Value)
		}
	}
	entrySeq := _dafny.SeqOf(entries...)
	cardSeq := _dafny.SeqOf(cardEntries...)
	uniqSeq := _dafny.SeqOf(uniqEntries...)
	indexSeq := _dafny.SeqOf(indexEntries...)
	hasKeySeq := _dafny.SeqOf(hasKeyEntries...)
	expectSeq := _dafny.SeqOf(expectEntries...)
	matchesSeq := _dafny.SeqOf(matchesEntries...)

	out := json.NewEncoder(os.Stdout)
	if err := out.Encode(struct {
		Rejected []string `json:"rejected"`
	}{rejected}); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	for _, w := range work {
		text, err := os.ReadFile(w.Input)
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		dec := json.NewDecoder(bytes.NewReader(text))
		dec.UseNumber()
		doc, err := value(dec)
		if err == nil {
			if _, extra := dec.Token(); extra != io.EOF {
				err = fmt.Errorf("data after the document")
			}
		}
		if err != nil {
			fmt.Fprintf(os.Stderr, "%s: %v\n", w.Input, err)
			os.Exit(1)
		}
		res := result{ID: w.ID, Failures: []failure{}}
		start := time.Now()
		fails := []_dafny.Sequence{api.Companion_Default___.Check(entrySeq, doc), api.Companion_Default___.CheckCardinality(cardSeq, doc), api.Companion_Default___.CheckIsUnique(uniqSeq, doc), api.Companion_Default___.CheckIndexes(indexSeq, hasKeySeq, doc), api.Companion_Default___.CheckExpect(expectSeq, doc), api.Companion_Default___.CheckMatches(matchesSeq, doc)}
		res.Ms = float64(time.Since(start)) / float64(time.Millisecond)
		for _, list := range fails {
			for it := _dafny.Iterate(list); ; {
				f, ok := it()
				if !ok {
					break
				}
				fl := f.(spec.Failure)
				id := "<null-id>"
				if o := fl.Dtor_id(); o.Is_Some() {
					id = fromStr(o.Dtor_v().(_dafny.Sequence))
				}
				res.Failures = append(res.Failures, failure{ID: id, Location: normalizedPath(fl.Dtor_location())})
			}
		}
		if err := out.Encode(res); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
	}
}

func read(file string, into interface{}) {
	text, err := os.ReadFile(file)
	if err == nil {
		err = json.Unmarshal(text, into)
	}
	if err != nil {
		fmt.Fprintf(os.Stderr, "%s: %v\n", file, err)
		os.Exit(1)
	}
}
