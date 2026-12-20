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

// Benchmark program of the Go evaluator. It is store tooling and is not in the archive.
// scripts/bench-evaluator.ts copies run.go to cmd/bench/main.go of a scratch module with the module path of the Go
// binding, and with it the files run-phases.go or run-nophases.go (the phase timings or a stub), run-unique.go or
// run-nounique.go (the calls of Api.CheckIsUnique or a stub), run-phases-unique.go or run-phases-nounique.go (the
// phases of is-unique or a stub), run-indexes.go or run-noindexes.go (the calls of Api.CheckIndexes or a stub) and
// run-phases-indexes.go or run-phases-noindexes.go (the phases of index or a stub), run-expect.go or run-noexpect.go
// (the calls of Api.CheckExpect or a stub), run-phases-expect.go or run-phases-noexpect.go (the phases of expect or a
// stub), run-matches.go or run-nomatches.go (the calls of Api.CheckMatches or a stub) and run-phases-matches.go or
// run-phases-nomatches.go (the phases of matches or a stub). Build tags select them. The scratch module requires the module of evaluator/go/ and replaces it with a copy of that directory (writeGoCheckModule of scripts/evaluator.ts). The runner builds it once and starts a few processes for each document. A
// process loads its input once.
// Usage: bench --mode MODE [--entry ENTRY] [--samples N] [--repeats N] [--phases require|optional|off] [--unique on|off] [--indexes on|off] [--expect on|off] [--matches on|off]
//
//	[--entries E,E] [--expected FILE] [--inputs FILE] [--out DIR] [--name NAME] MANIFEST DOC
//
//	MANIFEST  manifest/<release>/constraints.json
//	DOC       the path of a JSON document ("-" in mode corpus)
//	MODE      time | memory | corpus | profile-cpu | profile-alloc
//	--unique    `off` leaves out the is-unique entries and Api.CheckIsUnique, for an evaluator that lacks them. Default: on
//	--indexes   `off` leaves out the index and index-has-key entries and Api.CheckIndexes, for an evaluator that lacks them. Default: on
//	--expect    `off` leaves out the expect entries and Api.CheckExpect, for an evaluator that lacks them. Default: on
//	--matches   `off` leaves out the matches entries and Api.CheckMatches, for an evaluator that lacks them. Default: on
//	--entries   the entry points that mode time samples. Default: check,cardinality,unique,indexes,expect,matches,all (without the entry points that
//	            --unique off, --indexes off, --expect off or --matches off leave out, and without all when one of them is off)
//	--expected  JSON { check: [...], cardinality: [...], unique: [...], indexes: [...], expect: [...], matches: [...] }: the expected failures of DOC as "id TAB location", sorted
//	--inputs    JSON [{ id, input, expected: { check, cardinality, unique, indexes, expect, matches } }]: the documents of mode corpus
//
// A matches entry whose pattern Parser.BuildMatchesEntry rejects is left out. The expected failures hold no failure of such an entry.
//
// The JSON parsing, the manifest parsing, the entry construction and the conversion of the documents to Dafny values
// happen before any timed region. Each mode but `memory` first runs Api.Check, Api.CheckCardinality, Api.CheckIsUnique, Api.CheckIndexes,
// Api.CheckExpect and Api.CheckMatches once on each document and compares the failures with the expected ones. A wrong result prints { error: "wrong-result",
// details } and exits with 4, and no time is printed. The timed region holds the calls of `Api.Check`,
// `Api.CheckCardinality`, `Api.CheckIsUnique`, `Api.CheckIndexes`, `Api.CheckExpect` and `Api.CheckMatches` (modes time and corpus), or each internal step
// (phases of mode time). Mode corpus times the loop that runs all six calls on each document, `--repeats` times, and gives the time of the loop
// and of each document for each repeat.
// A renamed internal step is a compile error of run-phases.go. The runner reads the sources before it builds, names the
// step, and builds with run-nophases.go when the phases are optional. The profile modes write pprof files. The runner
// reads them with `go tool pprof`.
// It prints one JSON line.
package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"runtime/debug"
	"runtime/pprof"
	"sort"
	"strconv"
	"strings"
	"syscall"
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
	Partial    bool                        `json:"partial"`
	Test       string                      `json:"test"`
	Pattern    string                      `json:"pattern"`
	KeyFields  []struct {
		Target []string `json:"target"`
		Prefix *string  `json:"prefix"`
	} `json:"key-fields"`
}

// pairsOf gives the failures of a Dafny list as sorted "id TAB location" strings.
func pairsOf(list _dafny.Sequence) []string {
	out := []string{}
	for it := _dafny.Iterate(list); ; {
		f, ok := it()
		if !ok {
			sort.Strings(out)
			return out
		}
		fl := f.(spec.Failure)
		id := "<null-id>"
		if o := fl.Dtor_id(); o.Is_Some() {
			id = fromStr(o.Dtor_v().(_dafny.Sequence))
		}
		out = append(out, id+"\t"+normalizedPath(fl.Dtor_location()))
	}
}

var (
	entrySeq, cardSeq, uniqSeq, indexSeq, hasKeySeq, expectSeq, matchesSeq _dafny.Sequence
	entries                                                                = []string{"check", "cardinality", "unique", "indexes", "expect", "matches", "all"}
	// useUnique is false with `--unique off`: the is-unique entries and Api.CheckIsUnique are left out.
	useUnique = uniqueAvailable
	// useIndexes is false with `--indexes off`: the index and index-has-key entries and Api.CheckIndexes are left out.
	useIndexes = indexesAvailable
	// useExpect is false with `--expect off`: the expect entries and Api.CheckExpect are left out.
	useExpect = expectAvailable
	// useMatches is false with `--matches off`: the matches entries and Api.CheckMatches are left out.
	useMatches = matchesAvailable
)

// call runs the calls of one entry point, in the order Api.Check, Api.CheckCardinality, Api.CheckIsUnique,
// Api.CheckIndexes, Api.CheckExpect, Api.CheckMatches. The entry point `all` runs the six calls, or the calls that
// `--unique off`, `--indexes off`, `--expect off` and `--matches off` leave in.
func call(d spec.Json, which string) []_dafny.Sequence {
	var lists []_dafny.Sequence
	if which == "check" || which == "all" {
		lists = append(lists, api.Companion_Default___.Check(entrySeq, d))
	}
	if which == "cardinality" || which == "all" {
		lists = append(lists, api.Companion_Default___.CheckCardinality(cardSeq, d))
	}
	if which == "unique" || (which == "all" && useUnique) {
		lists = append(lists, checkUnique(uniqSeq, d))
	}
	if which == "indexes" || (which == "all" && useIndexes) {
		lists = append(lists, checkIndexes(indexSeq, hasKeySeq, d))
	}
	if which == "expect" || (which == "all" && useExpect) {
		lists = append(lists, checkExpect(expectSeq, d))
	}
	if which == "matches" || (which == "all" && useMatches) {
		lists = append(lists, checkMatches(matchesSeq, d))
	}
	return lists
}

func count(lists []_dafny.Sequence) int {
	n := 0
	for _, l := range lists {
		n += int(l.Cardinality())
	}
	return n
}

// ---- the verification -----------------------------------------------------------------------------------

type expected struct {
	Check       []string `json:"check"`
	Cardinality []string `json:"cardinality"`
	Unique      []string `json:"unique"`
	Indexes     []string `json:"indexes"`
	Expect      []string `json:"expect"`
	Matches     []string `json:"matches"`
}

type corpusInput struct {
	ID       string   `json:"id"`
	Input    string   `json:"input"`
	Expected expected `json:"expected"`
}

// differences gives the lines that say how the sorted failures got differ from the sorted failures want.
func differences(label string, got, want []string) []string {
	same := len(got) == len(want)
	for i := 0; same && i < len(got); i++ {
		same = got[i] == want[i]
	}
	if same {
		return nil
	}
	gotSet, wantSet := map[string]bool{}, map[string]bool{}
	for _, p := range got {
		gotSet[p] = true
	}
	for _, p := range want {
		wantSet[p] = true
	}
	var missing, extra []string
	for _, p := range want {
		if !gotSet[p] {
			missing = append(missing, p)
		}
	}
	for _, p := range got {
		if !wantSet[p] {
			extra = append(extra, p)
		}
	}
	show := func(list []string) string {
		if list == nil {
			return "[]"
		}
		if len(list) > 3 {
			text, _ := json.Marshal(list[:3])
			return fmt.Sprintf("%s and %d more", text, len(list)-3)
		}
		text, _ := json.Marshal(list)
		return string(text)
	}
	return []string{fmt.Sprintf("%s: expected %d failures, got %d; missing %s; unexpected %s", label, len(want), len(got), show(missing), show(extra))}
}

type counts map[string]int

// verify runs all calls on a converted document. It gives the failure counts and the lines of the differences.
func verify(label string, d spec.Json, want expected) (counts, []string) {
	lists := call(d, "all")
	lines := append(differences(label+": allowed-values", pairsOf(lists[0]), want.Check), differences(label+": has-cardinality", pairsOf(lists[1]), want.Cardinality)...)
	c := counts{"check": int(lists[0].Cardinality()), "cardinality": int(lists[1].Cardinality()), "unique": 0, "indexes": 0, "expect": 0, "matches": 0}
	next := 2
	if useUnique {
		lines = append(lines, differences(label+": is-unique", pairsOf(lists[next]), want.Unique)...)
		c["unique"] = int(lists[next].Cardinality())
		next++
	}
	if useIndexes {
		lines = append(lines, differences(label+": index and index-has-key", pairsOf(lists[next]), want.Indexes)...)
		c["indexes"] = int(lists[next].Cardinality())
		next++
	}
	if useExpect {
		lines = append(lines, differences(label+": expect", pairsOf(lists[next]), want.Expect)...)
		c["expect"] = int(lists[next].Cardinality())
		next++
	}
	if useMatches {
		lines = append(lines, differences(label+": matches", pairsOf(lists[next]), want.Matches)...)
		c["matches"] = int(lists[next].Cardinality())
	}
	c["all"] = c["check"] + c["cardinality"] + c["unique"] + c["indexes"] + c["expect"] + c["matches"]
	return c, lines
}

func wrongResult(details []string) {
	if len(details) > 20 {
		details = details[:20]
	}
	emit(map[string]interface{}{"error": "wrong-result", "details": details})
	os.Exit(4)
}

func unstable(label string, got, want int) {
	emit(map[string]interface{}{"error": "unstable-result", "details": []string{fmt.Sprintf("%s: a timed call gave %d failures and the verified call gave %d", label, got, want)}})
	os.Exit(5)
}

// ---- memory ---------------------------------------------------------------------------------------------

// peakRss is the high-water mark of the process, in bytes. Maxrss is in bytes on macOS and in kilobytes on Linux.
func peakRss() int64 {
	var ru syscall.Rusage
	if err := syscall.Getrusage(syscall.RUSAGE_SELF, &ru); err != nil {
		die(err)
	}
	if runtime.GOOS == "darwin" {
		return int64(ru.Maxrss)
	}
	return int64(ru.Maxrss) * 1024
}

// rssNow is the resident memory of the process, in bytes: /proc on Linux, `ps` elsewhere.
func rssNow() int64 {
	if text, err := os.ReadFile("/proc/self/statm"); err == nil {
		fields := strings.Fields(string(text))
		pages, err := strconv.ParseInt(fields[1], 10, 64)
		if err != nil {
			die(err)
		}
		return pages * int64(os.Getpagesize())
	}
	out, err := exec.Command("ps", "-o", "rss=", "-p", strconv.Itoa(os.Getpid())).Output()
	if err != nil {
		die(err)
	}
	kb, err := strconv.ParseInt(strings.TrimSpace(string(out)), 10, 64)
	if err != nil {
		die(err)
	}
	return kb * 1024
}

// settle collects the garbage of the parsing and returns the free memory to the system, so that the baseline is the
// memory that the evaluator inputs hold.
func settle() { debug.FreeOSMemory() }

// ---- the modes ------------------------------------------------------------------------------------------

type phase struct {
	Name string  `json:"name"`
	Ms   float64 `json:"ms"`
}

func ms(d time.Duration) float64 { return float64(d) / float64(time.Millisecond) }

func emit(o interface{}) {
	if err := json.NewEncoder(os.Stdout).Encode(o); err != nil {
		die(err)
	}
}

func die(err error) {
	fmt.Fprintln(os.Stderr, err)
	os.Exit(1)
}

func readJSON(file string, into interface{}) {
	text, err := os.ReadFile(file)
	if err == nil {
		err = json.Unmarshal(text, into)
	}
	if err != nil {
		die(fmt.Errorf("%s: %v", file, err))
	}
}

// loadDocument reads a JSON document and converts it to Dafny values.
func loadDocument(file string) spec.Json {
	text, err := os.ReadFile(file)
	if err != nil {
		die(err)
	}
	dec := json.NewDecoder(bytes.NewReader(text))
	dec.UseNumber()
	d, err := value(dec)
	if err == nil {
		if _, extra := dec.Token(); extra != io.EOF {
			err = fmt.Errorf("data after the document")
		}
	}
	if err != nil {
		die(fmt.Errorf("%s: %v", file, err))
	}
	return d
}

type options struct {
	mode, entry, phases, expectedFile, inputsFile, outDir, outName string
	timed                                                          []string
	samples, repeats                                               int
}

func timeMode(o options, manifestDoc string) {
	d := loadDocument(manifestDoc)
	var want expected
	readJSON(o.expectedFile, &want)
	if o.phases == "require" && !phasesAvailable {
		die(fmt.Errorf("this program was built without the phase timings"))
	}
	// The first run of all calls is the verification. Its time is the cold time of a fresh process.
	settle()
	coldStart := time.Now()
	c, lines := verify("document", d, want)
	coldRunMs := ms(time.Since(coldStart))
	if len(lines) > 0 {
		wrongResult(lines)
	}
	samples := map[string][]float64{}
	for _, e := range o.timed {
		samples[e] = []float64{}
	}
	for n := 0; n < o.samples; n++ {
		for _, e := range o.timed {
			start := time.Now()
			lists := call(d, e)
			elapsed := ms(time.Since(start))
			if count(lists) != c[e] {
				unstable(e, count(lists), c[e])
			}
			samples[e] = append(samples[e], elapsed)
		}
	}
	reply := map[string]interface{}{"mode": o.mode, "counts": c, "coldRunMs": coldRunMs, "samples": samples}
	if o.phases != "off" {
		if phasesAvailable {
			phases := map[string][]phase{"check": phasesOf(d, "check", c["check"]), "cardinality": phasesOf(d, "cardinality", c["cardinality"])}
			if useUnique {
				phases["unique"] = phasesOf(d, "unique", c["unique"])
			}
			if useIndexes {
				phases["indexes"] = phasesOf(d, "indexes", c["indexes"])
			}
			if useExpect {
				phases["expect"] = phasesOf(d, "expect", c["expect"])
			}
			if useMatches {
				phases["matches"] = phasesOf(d, "matches", c["matches"])
			}
			reply["phases"] = phases
		} else {
			reply["phasesSkipped"] = "the program is built without the phase timings"
		}
	}
	emit(reply)
}

func memoryMode(o options, docFile string) {
	d := loadDocument(docFile)
	settle()
	rssBefore, peakBefore := rssNow(), peakRss()
	lists := call(d, o.entry)
	emit(map[string]interface{}{"mode": o.mode, "entry": o.entry, "failureCount": count(lists),
		"memory": map[string]int64{"rssBeforeBytes": rssBefore, "peakRssBeforeBytes": peakBefore, "peakRssBytes": peakRss()}})
}

func corpusMode(o options) {
	var inputs []corpusInput
	readJSON(o.inputsFile, &inputs)
	docs := make([]spec.Json, len(inputs))
	var lines []string
	total := counts{"check": 0, "cardinality": 0, "unique": 0, "indexes": 0, "expect": 0, "matches": 0, "all": 0}
	for i, in := range inputs {
		docs[i] = loadDocument(in.Input)
		c, more := verify(in.ID, docs[i], in.Expected)
		lines = append(lines, more...)
		for _, e := range entries {
			total[e] += c[e]
		}
	}
	if len(lines) > 0 {
		wrongResult(lines)
	}
	settle()
	// The loop runs all calls on each document. totals holds one time for each repeat, perDocument[document] one per repeat.
	totals := []float64{}
	perDocument := make([][]float64, len(docs))
	for r := 0; r < o.repeats; r++ {
		found := 0
		start := time.Now()
		for i, d := range docs {
			t := time.Now()
			found += count(call(d, "all"))
			perDocument[i] = append(perDocument[i], ms(time.Since(t)))
		}
		totals = append(totals, ms(time.Since(start)))
		if found != total["all"] {
			unstable("corpus", found, total["all"])
		}
	}
	emit(map[string]interface{}{"mode": o.mode, "documents": len(docs), "counts": total, "totals": totals, "perDocument": perDocument})
}

func profileMode(o options, docFile string) {
	d := loadDocument(docFile)
	var want expected
	readJSON(o.expectedFile, &want)
	if _, lines := verify("document", d, want); len(lines) > 0 {
		wrongResult(lines)
	}
	settle()
	if o.mode == "profile-cpu" {
		file := filepath.Join(o.outDir, o.outName+".cpu.pprof")
		f, err := os.Create(file)
		if err != nil {
			die(err)
		}
		if err := pprof.StartCPUProfile(f); err != nil {
			die(err)
		}
		start := time.Now()
		lists := call(d, "all")
		elapsed := ms(time.Since(start))
		pprof.StopCPUProfile()
		f.Close()
		emit(map[string]interface{}{"mode": o.mode, "entry": "all", "ms": elapsed, "failureCount": count(lists), "files": []string{file}})
		return
	}
	var before, after runtime.MemStats
	// Sample about one allocation in each 4 KiB. The rate applies to the allocations after this line.
	runtime.MemProfileRate = 4096
	// A base profile before the call. The runner subtracts it, so the profile holds the call and no parsing.
	runtime.GC()
	baseFile := writeAllocs(filepath.Join(o.outDir, o.outName+".heap-base.pprof"))
	runtime.ReadMemStats(&before)
	start := time.Now()
	lists := call(d, "all")
	elapsed := ms(time.Since(start))
	// The heap profile holds the allocations up to the last completed collection, so one more runs.
	runtime.GC()
	runtime.ReadMemStats(&after)
	file := writeAllocs(filepath.Join(o.outDir, o.outName+".heap.pprof"))
	emit(map[string]interface{}{"mode": o.mode, "entry": "all", "ms": elapsed, "failureCount": count(lists), "files": []string{file, baseFile},
		"memStats": map[string]uint64{
			"totalAllocBytes": after.TotalAlloc - before.TotalAlloc, "mallocs": after.Mallocs - before.Mallocs, "gcCycles": uint64(after.NumGC - before.NumGC),
			"gcPauseTotalNs": after.PauseTotalNs - before.PauseTotalNs, "heapAllocBytesAfter": after.HeapAlloc, "heapSysBytesAfter": after.HeapSys,
		},
		"peakRssBytes": peakRss()})
}

// writeAllocs writes the allocs profile and gives the name of the file.
func writeAllocs(file string) string {
	f, err := os.Create(file)
	if err != nil {
		die(err)
	}
	if err := pprof.Lookup("allocs").WriteTo(f, 0); err != nil {
		die(err)
	}
	f.Close()
	return file
}

func main() {
	o := options{entry: "all", phases: "require", outName: "profile", samples: 3, repeats: 5}
	var positional []string
	args := os.Args[1:]
	number := func(i int) int {
		n, err := strconv.Atoi(args[i])
		if err != nil {
			die(err)
		}
		return n
	}
	for i := 0; i < len(args); i++ {
		switch args[i] {
		case "--mode":
			i++
			o.mode = args[i]
		case "--entry":
			i++
			o.entry = args[i]
		case "--samples":
			i++
			o.samples = number(i)
		case "--repeats":
			i++
			o.repeats = number(i)
		case "--phases":
			i++
			o.phases = args[i]
		case "--unique":
			i++
			useUnique = args[i] != "off"
		case "--indexes":
			i++
			useIndexes = args[i] != "off"
		case "--expect":
			i++
			useExpect = args[i] != "off"
		case "--matches":
			i++
			useMatches = args[i] != "off"
		case "--entries":
			i++
			o.timed = strings.Split(args[i], ",")
		case "--expected":
			i++
			o.expectedFile = args[i]
		case "--inputs":
			i++
			o.inputsFile = args[i]
		case "--out":
			i++
			o.outDir = args[i]
		case "--name":
			i++
			o.outName = args[i]
		case "--top":
			i++ // The runner reads the profile files, so the program needs no top.
		default:
			positional = append(positional, args[i])
		}
	}
	if len(positional) != 2 {
		fmt.Fprintln(os.Stderr, "usage: bench --mode MODE [--entry ENTRY] [--samples N] [--repeats N] [--phases P] [--unique on|off] [--indexes on|off] [--expect on|off] [--matches on|off] [--expected FILE] [--inputs FILE] [--out DIR] [--name NAME] MANIFEST DOC")
		os.Exit(2)
	}
	if useUnique && !uniqueAvailable {
		die(fmt.Errorf("this program was built without Api.CheckIsUnique; run it with --unique off"))
	}
	if useIndexes && !indexesAvailable {
		die(fmt.Errorf("this program was built without Api.CheckIndexes; run it with --indexes off"))
	}
	if useExpect && !expectAvailable {
		die(fmt.Errorf("this program was built without Api.CheckExpect; run it with --expect off"))
	}
	if useMatches && !matchesAvailable {
		die(fmt.Errorf("this program was built without Api.CheckMatches; run it with --matches off"))
	}
	if o.timed == nil {
		o.timed = []string{"check", "cardinality"}
		if useUnique {
			o.timed = append(o.timed, "unique")
		}
		if useIndexes {
			o.timed = append(o.timed, "indexes")
		}
		if useExpect {
			o.timed = append(o.timed, "expect")
		}
		if useMatches {
			o.timed = append(o.timed, "matches")
		}
		if useUnique && useIndexes && useExpect && useMatches {
			o.timed = append(o.timed, "all")
		}
	}
	var manifest struct{ Entries []entryJSON }
	readJSON(positional[0], &manifest)

	var allowed, cardinality, uniques, indexList, hasKeys, expects, matchesList []interface{}
	for _, e := range manifest.Entries {
		wanted := e.Kind == "allowed-values" || e.Kind == "has-cardinality" || (useUnique && e.Kind == "is-unique") || (useIndexes && (e.Kind == "index" || e.Kind == "index-has-key")) || (useExpect && e.Kind == "expect") || (useMatches && e.Kind == "matches")
		if !wanted {
			continue
		}
		id := spec.Companion_Option_.Create_None_()
		if e.ID != nil {
			id = spec.Companion_Option_.Create_Some_(str(*e.ID))
		}
		if e.Kind == "matches" {
			// The builder gives an error for a pattern outside the supported set. The entry is then left out.
			if m, isOk := buildMatches(id, e).Get_().(parser.Result_Ok); isOk {
				matchesList = append(matchesList, m.Value)
			}
			continue
		}
		var r parser.Result
		if e.Kind == "allowed-values" {
			r = parser.Companion_Default___.BuildEntry(id, strs(e.Context.Document), strs(e.Target), strs(e.Values), e.AllowOther)
		} else if e.Kind == "has-cardinality" {
			r = parser.Companion_Default___.BuildCardEntry(id, strs(e.Context.Document), strs(e.Target), bound(e.MinOccurs), bound(e.MaxOccurs))
		} else if e.Kind == "is-unique" {
			r = buildUniq(id, e)
		} else if e.Kind == "index" {
			r = buildIndex(id, e)
		} else if e.Kind == "expect" {
			r = buildExpect(id, e)
		} else {
			r = buildHasKey(id, e)
		}
		ok, isOk := r.Get_().(parser.Result_Ok)
		if !isOk {
			die(fmt.Errorf("entry: %s", fromStr(r.Get_().(parser.Result_Err).Msg)))
		}
		switch e.Kind {
		case "allowed-values":
			allowed = append(allowed, ok.Value)
		case "has-cardinality":
			cardinality = append(cardinality, ok.Value)
		case "index":
			indexList = append(indexList, ok.Value)
		case "index-has-key":
			hasKeys = append(hasKeys, ok.Value)
		case "expect":
			expects = append(expects, ok.Value)
		default:
			uniques = append(uniques, ok.Value)
		}
	}
	entrySeq = _dafny.SeqOf(allowed...)
	cardSeq = _dafny.SeqOf(cardinality...)
	uniqSeq = _dafny.SeqOf(uniques...)
	indexSeq = _dafny.SeqOf(indexList...)
	hasKeySeq = _dafny.SeqOf(hasKeys...)
	expectSeq = _dafny.SeqOf(expects...)
	matchesSeq = _dafny.SeqOf(matchesList...)

	switch o.mode {
	case "time":
		timeMode(o, positional[1])
	case "memory":
		memoryMode(o, positional[1])
	case "corpus":
		corpusMode(o)
	case "profile-cpu", "profile-alloc":
		profileMode(o, positional[1])
	default:
		die(fmt.Errorf("unknown mode: %s", o.mode))
	}
}
