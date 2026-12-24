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
 * The evaluation of a constraint manifest (openspec/specs/constraint-validation, CNS-008 to CNS-018 and CNS-027 to
 * CNS-030). It selects nodes with the RFC 9535 queries of the manifest only. It gives the failures of a document, or of
 * an element of an element type, as the rules of each kind of entry state them. `evaluateRemote` also resolves document
 * links with scripts/reference-resolver.ts, which reads the metaschema and the schema.
 */
import type { Entry } from "./constraints-lib.js";
import { run, runOnce, type Hit } from "./jsonpath.js";
import { inLocationOrder } from "./location-order.js";
import { isUri, resolveDocumentLink, type Category, type Resolution, type ResolverTable } from "./reference-resolver.js";

export interface ManifestFailure {
  /** The position of the entry in the manifest. */
  entry: number;
  id: string | null;
  /** The target node, or the context node of a `has-cardinality` entry. */
  location: string;
  key?: string;
}

/** A document, or an element of the element type `element`. */
export type Form = { document: true } | { element: string };

const dedupe = (hits: Hit[]): Hit[] => {
  const seen = new Set<string>();
  return hits.filter((h) => (seen.has(h.path) ? false : (seen.add(h.path), true)));
};

const quote = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

/** CNS-010: the value is a string that the pattern matches in full. */
const matches = (pattern: string, value: unknown): boolean => run(`$[?match(@, ${quote(pattern)})]`, [value]).length > 0;

/** CNS-012: the keys of a target node. A key field with several values gives a key for each combination. */
const keysOf = (e: Entry, t: Hit): string[] => {
  const lists = e["key-fields"]!.map((kf) => {
    const values = dedupe(kf.target.flatMap((q) => run(q, [t.value]))).map((h) => String(h.value));
    if (values.length === 0) return [null];
    if (kf.prefix === undefined) return values;
    const prefix = kf.prefix;
    return values.map((v) => (v.startsWith(prefix) ? v.slice(prefix.length) : null));
  });
  let keys: Array<Array<string | null>> = [[]];
  for (const l of lists) keys = keys.flatMap((k) => l.map((v) => [...k, v]));
  return keys.filter((k) => k.some((v) => v !== null)).map((k) => JSON.stringify(k.map((v) => (v === null ? "\u0000" : `=${v}`))));
};

/** CNS-028: the keys of the remote target nodes of each index name, and the names whose index a link left partial. */
export interface RemoteIndex {
  keys: Map<string, Set<string>>;
  incomplete: Set<string>;
}

/**
 * The failures of `entries` for `data`. `data` is the document, or an array that holds the element (CNS-007). An element
 * is checked with the entries that have element context queries for its type (CNS-018). For an element, the index holds
 * the keys of the target nodes in the element, because the queries run on the array that holds the element.
 */
export function evaluateManifest(entries: Entry[], data: unknown, form: Form, remote?: RemoteIndex): ManifestFailure[] {
  const failures: ManifestFailure[] = [];
  const reported = new Set<string>();
  const add = (i: number, location: string, key?: string) => {
    const id = `${i}|${location}|${key ?? ""}`;
    if (reported.has(id)) return; // CNS-017: at most one failure for one location, or for one location and one key
    reported.add(id);
    failures.push({ entry: i, id: entries[i].id, location, key });
  };
  const queriesOf = (e: Entry): string[] | undefined => ("document" in form ? e.context.document : e.context.elements[form.element]);
  // Many entries share their context queries, so each query runs once for the data.
  const runOnData = runOnce(data);
  const contexts = (e: Entry): Hit[] => dedupe((queriesOf(e) ?? []).flatMap((q) => runOnData(q)));
  /** The target nodes of a context node (CNS-007). The queries run on an array that holds the context node. */
  const targetsOf = (e: Entry, ctx: Hit): Hit[] =>
    dedupe(e.target.flatMap((q) => run(q, [ctx.value]).map((h) => ({ value: h.value, path: ctx.path + h.path.slice(4) }))));
  const applicable = new Map<string, { value: unknown; entries: number[] }>();
  const indexes = new Map<string, Map<string, Array<{ path: string; entry: number }>>>();
  const indexed = new Map<string, Set<string>>();
  for (const phase of ["index", "other"] as const) {
    for (const [i, e] of entries.entries()) {
      if ((e.kind === "index") !== (phase === "index")) continue;
      for (const ctx of contexts(e)) {
        const targets = targetsOf(e, ctx);
        switch (e.kind) {
          case "allowed-values":
            for (const t of targets) {
              const set = applicable.get(t.path) ?? { value: t.value, entries: [] };
              if (!set.entries.includes(i)) set.entries.push(i);
              applicable.set(t.path, set);
            }
            break;
          case "matches":
            for (const t of targets) if (!matches(e.pattern!, t.value)) add(i, t.path);
            break;
          case "has-cardinality":
            if ((e["min-occurs"] !== undefined && targets.length < e["min-occurs"]) || (e["max-occurs"] !== undefined && targets.length > e["max-occurs"])) add(i, ctx.path);
            break;
          case "is-unique": {
            const seen = new Set<string>();
            // CNS-013: the nodes with the same key are in the order of their locations (CNS-026).
            for (const t of inLocationOrder(targets, (x) => x.path))
              for (const key of keysOf(e, t)) {
                if (seen.has(key)) add(i, t.path, key);
                else seen.add(key);
              }
            break;
          }
          case "index": {
            const name = e["index-name"]!;
            const members = indexed.get(name) ?? new Set<string>();
            indexed.set(name, members);
            const index = indexes.get(name) ?? new Map();
            indexes.set(name, index);
            for (const t of targets) {
              if (members.has(t.path)) continue; // a node is in the index once
              members.add(t.path);
              for (const key of keysOf(e, t)) index.set(key, [...(index.get(key) ?? []), { path: t.path, entry: i }]);
            }
            break;
          }
          case "index-has-key": {
            // CNS-015: an entry whose index is partial gives no failure, unless the remote keys complete the index.
            if (e.partial && (!remote || remote.incomplete.has(e["index-name"]!))) break;
            const index = indexes.get(e["index-name"]!);
            const remoteKeys = remote?.keys.get(e["index-name"]!);
            for (const t of targets) for (const key of keysOf(e, t)) if (!index?.has(key) && !remoteKeys?.has(key)) add(i, t.path, key);
            break;
          }
          case "expect":
            for (const t of targets) if (run(e.test!, [t.value]).length === 0) add(i, t.path);
            break;
        }
      }
    }
  }
  // CNS-014: the target nodes with the same key in one index are in the order of their locations (CNS-026). The first
  // node gives no failure, and each other node gives one.
  for (const index of indexes.values())
    for (const [key, members] of index) for (const m of inLocationOrder(members, (x) => x.path).slice(1)) add(m.entry, m.path, key);
  // CNS-008: a node fails for each closed entry of its applicable set when no entry of the set lists the value.
  for (const [path, { value, entries: set }] of applicable) {
    if (set.some((i) => entries[i].values!.includes(String(value)))) continue;
    for (const i of set) if (!entries[i]["allow-other"]) add(i, path);
  }
  return failures;
}

/** The result of the operation of CNS-028: the failures, or the error category of a base URI or a document link. */
export type RemoteOutcome =
  | { kind: "failures"; failures: ManifestFailure[]; requests: string[] }
  | { kind: "error"; category: Category; message: string; requests: string[] };

/**
 * CNS-028 to CNS-030: the failures of the `index-has-key` entries of each remote index for the document `data`, when the
 * `remote` queries of each partial `index` entry add the keys of the targets that the resolver table gives. A link that
 * does not resolve leaves its index partial, or gives its error when `strict` is true. The first error is the error of
 * the first link in the order of CNS-026. A link resolves once.
 */
export function evaluateRemote(entries: Entry[], data: unknown, baseUri: string | undefined, table: ResolverTable, strict: boolean, yaml = false, read?: (input: string) => Uint8Array): RemoteOutcome {
  const requests: string[] = [];
  if (baseUri !== undefined && !isUri(baseUri)) return { kind: "error", category: "reference-error", message: `the base URI ${JSON.stringify(baseUri)} is not a URI`, requests };
  const remote: RemoteIndex = { keys: new Map(), incomplete: new Set() };
  const links: Array<{ entry: Entry; location: string }> = [];
  for (const e of entries) {
    if (e.kind !== "index" || !e.remote) continue;
    remote.keys.set(e["index-name"]!, remote.keys.get(e["index-name"]!) ?? new Set());
    for (const ctx of dedupe(e.context.document.flatMap((q) => run(q, data))))
      for (const l of dedupe(e.remote.link.flatMap((q) => run(q, [ctx.value]).map((h) => ({ value: h.value, path: ctx.path + h.path.slice(4) })))))
        links.push({ entry: e, location: l.path });
  }
  let first: Extract<RemoteOutcome, { kind: "error" }> | undefined;
  const outcomes = new Map<string, Resolution>();
  for (const { entry, location } of inLocationOrder(links, (x) => x.location)) {
    const name = entry["index-name"]!;
    let outcome = outcomes.get(location);
    if (!outcome) {
      outcome = resolveDocumentLink(data, location, baseUri, table, yaml, read);
      outcomes.set(location, outcome);
      requests.push(...outcome.requests);
    }
    if (outcome.kind === "error") {
      first ??= { kind: "error", category: outcome.category, message: outcome.message, requests };
      remote.incomplete.add(name);
    } else if (outcome.kind === "import") {
      // The target queries run on an array that holds the value of the root key of the target (CNS-027). A target can
      // also have a `$schema` member, in any position.
      const [, root] = Object.entries(outcome.target as Record<string, unknown>).find(([key]) => key !== "$schema")!;
      for (const t of dedupe(entry.remote!.target.flatMap((q) => run(q, [root])))) for (const key of keysOf(entry, t)) remote.keys.get(name)!.add(key);
    }
  }
  if (strict && first) return first;
  // CNS-028: only the failures of the `index-has-key` entries of a remote index.
  const failures = evaluateManifest(entries, data, { document: true }, remote).filter((f) => entries[f.entry].kind === "index-has-key" && remote.keys.has(entries[f.entry]["index-name"]!));
  return { kind: "failures", failures, requests };
}
