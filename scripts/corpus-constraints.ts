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

/**
 * The constraint failures of a corpus input (openspec/specs/constraint-validation, STO-014). The failures come from the
 * reference evaluator (STO-012) and the entries of the committed constraint manifest. The failures of an element follow
 * CNS-018: the entries that have element context queries for its type, except the index kinds.
 */
import fs from "node:fs";
import { evaluate, evaluateWithRemote } from "./constraint-reference.js";
import { evaluateRemote } from "./constraints-manifest.js";
import type { ResolverTable } from "./reference-resolver.js";
import type { ConstraintManifest, ElementTarget, Entry } from "./constraints-lib.js";
import { Generator } from "./constraints-lib.js";
import type { Constraint } from "./metaschema.js";
import { loadDoc, loadElement, type JsonValue } from "./metapath.js";

export interface EntryFailure {
  /** The position of the entry in the manifest. */
  entry: number;
  id: string | null;
  /** The location of the failure: the target node, or the context node of a `has-cardinality` entry. */
  location: string;
}

/** CNS-028: the result of the operation of one evaluator: the failures, or the category of the error, and the requests of the resolver. */
export type RemoteRun = { failures: EntryFailure[]; requests: string[] } | { category: string; requests: string[] };

export class CorpusConstraints {
  readonly entries: Entry[];
  private readonly constraints: Constraint[];
  private readonly targets: Map<string, ElementTarget>;
  private constructor(
    private readonly gen: Generator,
    entries: Entry[],
  ) {
    this.entries = entries;
    this.constraints = gen.select().selected;
    this.targets = gen.targets();
    if (this.constraints.length !== entries.length) throw new Error("the constraint manifest does not match the vendored metaschema. Run npm run constraints:write.");
  }
  static load(release: string): CorpusConstraints {
    const manifest = JSON.parse(fs.readFileSync(`manifest/${release}/constraints.json`, "utf8")) as ConstraintManifest;
    return new CorpusConstraints(new Generator(release), manifest.entries);
  }
  /** The failures of a document that conforms to the schema. */
  ofDocument(json: unknown): EntryFailure[] {
    return this.collect(evaluate(this.constraints, loadDoc(json as JsonValue, this.gen.model.roots), this.gen.release).failures);
  }
  /**
   * CNS-028 to CNS-030: the result of the operation that reads the document links, for the manifest evaluator and for the
   * reference evaluator. The corpus checker compares the two.
   */
  ofDocumentRemote(json: unknown, baseUri: string | undefined, table: ResolverTable, strict: boolean, yaml: boolean): { manifest: RemoteRun; reference: RemoteRun } {
    const m = evaluateRemote(this.entries, json, baseUri, table, strict, yaml);
    const r = evaluateWithRemote(this.constraints, this.gen.model.roots, json as JsonValue, baseUri, table, strict, yaml, this.gen.release);
    return {
      manifest: m.kind === "error" ? { category: m.category, requests: m.requests } : { failures: m.failures.map((f) => ({ entry: f.entry, id: f.id, location: f.location })), requests: m.requests },
      reference: r.kind === "error" ? { category: r.category, requests: r.requests } : { failures: this.collect(r.failures), requests: r.requests },
    };
  }
  /**
   * The failures of an element of an element type. An element type that has no definition has no failure. An element of
   * a single-or-many type that is a list is checked item by item. The location of a failure in item k is `$[0][k]`
   * followed by the part of its location after `$[0]` in the tree of the item alone (CNS-023).
   */
  ofElement(type: string, json: unknown): EntryFailure[] {
    const target = this.targets.get(type);
    if (!target) return [];
    const applies = this.constraints.filter((c) => {
      const e = this.entries[this.constraints.indexOf(c)];
      return e.context.elements[type] !== undefined && e.kind !== "index" && e.kind !== "index-has-key";
    });
    const failuresOf = (item: unknown) => {
      const tree = target.def ? loadElement(item as JsonValue, target.def) : loadDoc(item as JsonValue, this.gen.model.roots, "$[0]");
      return this.collect(evaluate(applies, tree, this.gen.release).failures);
    };
    if (target.singleOrMany && Array.isArray(json))
      return json.flatMap((item, k) => failuresOf(item).map((f) => ({ ...f, location: `$[0][${k}]${f.location.slice("$[0]".length)}` })));
    return failuresOf(json);
  }
  private collect(failures: Array<{ constraint: Constraint; location: string }>): EntryFailure[] {
    return failures.map((f) => {
      const entry = this.constraints.indexOf(f.constraint);
      return { entry, id: this.entries[entry].id, location: f.location };
    });
  }
}
