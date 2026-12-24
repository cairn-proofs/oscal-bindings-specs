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
 * Generates and checks the constraint manifest of each OSCAL release in the contract store (openspec/specs/constraint-validation,
 * STO-009). The inputs of manifest/<release>/constraints.json are metaschema/<release>/, manifest/<release>/names.json,
 * schemas/<release>/oscal_complete_schema.json, the constraint items of openspec/oscal-departures.yaml and the list `cannot-fail`
 * of manifest/<release>/constraint-exclusions.json (`constraintExclusions` of scripts/departures.ts).
 *
 *   npm run constraints:write       regenerate each constraints.json
 *   npm run constraints:check       validate each file, regenerate in memory, and compare with the committed file
 *   npm run constraints:self-test   run the rule scenarios
 */
import fs from "node:fs";
import path from "node:path";
import { Ajv } from "ajv";
import { check } from "iregexp-check";
import { identify, identifyCorrected, rows, type Row } from "./check-constraint-exclusions.js";
import { checkFailures, checkQueries, unitsOf } from "./constraints-check.js";
import { corpusDocuments, elementsOf, generatedDocuments } from "./constraints-docs.js";
import { Generator, serializeManifest, type ConstraintManifest, type ElementTarget, type Entry } from "./constraints-lib.js";
import { evaluateRemote, evaluateManifest } from "./constraints-manifest.js";
import { evaluate, evaluateWithRemote } from "./constraint-reference.js";
import { exclusionsFrom, readLedger, type ConstraintItem, type ExclusionList, type Ledger } from "./departures.js";
import { documentLinkPatterns, type ResolverTable } from "./reference-resolver.js";
import { GenerationError, toIRegexp, datatypeIRegexp } from "./constraints-regex.js";
import { compile, run, runOnce } from "./jsonpath.js";
import { compareLocations, inLocationOrder } from "./location-order.js";
import { allNodes, loadDoc, selectNodes } from "./metapath.js";
import type { Constraint } from "./metaschema.js";
import { storeReleases } from "./names-lib.js";

const SCHEMA_FILE = "manifest/constraints.schema.json";
const readJson = (file: string): unknown => JSON.parse(fs.readFileSync(file, "utf8"));
const fileOf = (release: string) => `manifest/${release}/constraints.json`;

export function checkSchema(schema: object, data: unknown): string[] {
  const validate = new Ajv({ allErrors: true, strict: false }).compile(schema);
  return validate(data) ? [] : (validate.errors ?? []).map((e) => `[schema] ${e.instancePath || "/"} ${e.message}`);
}

/** The queries of an entry. */
export const queriesOf = (e: Entry): string[] => [
  ...e.context.document,
  ...Object.values(e.context.elements).flat(),
  ...e.target,
  ...(e["key-fields"] ?? []).flatMap((k) => k.target),
  ...(e.remote ? [...e.remote.link, ...e.remote.target] : []),
  ...(e.test ? [e.test] : []),
];

/** The I-Regexp patterns of an entry: its pattern, and the patterns of the function `match()` in its queries. */
export function patternsOf(e: Entry): string[] {
  const out: string[] = e.pattern === undefined ? [] : [e.pattern];
  const re = /match\((?:[^,'[]|\[[^\]]*\]|'(?:[^'\\]|\\.)*')*?, '((?:[^'\\]|\\.)*)'\)/g;
  for (const q of queriesOf(e)) for (const m of q.matchAll(re)) out.push(m[1].replace(/\\\\/g, "\\").replace(/\\'/g, "'"));
  return out;
}

/** The failures of a manifest: the JSON Schema, the RFC 9535 syntax of each query, and the I-Regexp of each pattern. */
export function checkManifest(schema: object, data: unknown): string[] {
  const failures = checkSchema(schema, data);
  if (failures.length) return failures;
  for (const [i, e] of (data as ConstraintManifest).entries.entries()) {
    const at = `entry ${i} (${e.id ?? "no id"}, ${e.kind} on ${e.definition})`;
    for (const q of queriesOf(e)) {
      try {
        compile(q);
      } catch (error) {
        failures.push(`${at}: the query ${q} is not accepted: ${(error as Error).message}`);
      }
    }
    // STO-068: a target query runs on an array that holds only the context node, and selects only the context node or
    // nodes in it. On an array, only a query with no segment (`$`) selects the array itself.
    for (const q of [...e.target, ...(e.remote?.target ?? [])]) {
      try {
        if (compile(q).segments.length === 0) failures.push(`${at}: the target query ${q} selects the array that holds the context node`);
      } catch {
        // The loop above reports a query that is not accepted.
      }
    }
    for (const p of patternsOf(e)) if (!check(p)) failures.push(`${at}: the pattern ${p} is not an I-Regexp`);
  }
  return failures;
}

/** STO-012 and STO-013: the queries and the failures of the manifest on the generated and the corpus documents. */
function checkAgainstReference(gen: Generator, entries: Entry[]): string[] {
  const schemaFile = `schemas/${gen.release}/oscal_complete_schema.json`;
  const docs = [
    ...generatedDocuments(gen.model, schemaFile, (d, n) => gen.schemaHoldsFlag(d, n)),
    ...corpusDocuments(gen.model, schemaFile, `corpus/${gen.release}/documents/valid`),
  ];
  const units = unitsOf(docs, elementsOf(docs, gen.targets().values(), gen.model));
  const { selected } = gen.select();
  return [...checkQueries(selected, entries, units), ...checkFailures(selected, entries, units)];
}

/** STO-009: the problems of a committed manifest file, given the text that the generation gives. */
export function checkCommitted(schema: object, file: string, committed: string | undefined, output: string): string[] {
  const problems = committed === undefined ? [`${file} does not exist`] : checkManifest(schema, JSON.parse(committed));
  if (committed !== undefined && committed !== output) problems.push(`${file} differs from the generator output. Run npm run constraints:write.`);
  return problems;
}

function main(mode: "write" | "check"): number {
  const schema = readJson(SCHEMA_FILE) as object;
  let failed = 0;
  for (const release of storeReleases()) {
    if (!fs.existsSync(`metaschema/${release}`)) continue;
    const file = fileOf(release);
    const generator = new Generator(release);
    const result = generator.generate();
    if (!result.manifest) {
      for (const f of result.failures) console.error(`${release}: ${f}`);
      console.error(`${release}: ${result.failures.length} failure(s); ${file} was not ${mode === "write" ? "written" : "checked"}`);
      failed++;
      continue;
    }
    const output = serializeManifest(result.manifest);
    const entries = result.manifest.entries;
    if (mode === "write") {
      fs.writeFileSync(file, output);
      console.log(`${release}: wrote ${file} (${entries.length} entries, ${entries.filter((e) => e.reportable).length} reportable)`);
      continue;
    }
    const committed = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined;
    const problems = checkCommitted(schema, file, committed, output);
    if (problems.length === 0) problems.push(...checkAgainstReference(generator, entries));
    for (const p of problems) console.error(`${release}: ${p}`);
    if (problems.length) failed++;
    else console.log(`${release}: ${file} matches the generator output`);
  }
  return failed ? 1 : 0;
}

// ---------------------------------------------------------------------------------------------------------------
// Self-test

function selfTest(): number {
  const schema = readJson(SCHEMA_FILE) as object;
  const gen = new Generator("1.2.3");
  const result = gen.generate();
  const manifest = result.manifest!;
  const entries = manifest.entries;
  const byId = (id: string, kind?: string) => entries.filter((e) => e.id === id && (kind === undefined || e.kind === kind));
  const one = (id: string, kind?: string) => {
    const found = byId(id, kind);
    if (found.length !== 1) throw new Error(`${found.length} entries with the id ${id}`);
    return found[0];
  };
  const { selected, cannotFail } = gen.select();
  const partial = new Set(["by-component-uuid"]);
  const inputs = {
    partial,
    cannotFail,
    elementTypesOf: gen.elementTypesOfAllowedValues(selected),
    elementTypesOfIndex: gen.elementTypesOfIndexes(selected, partial),
  };
  const model = gen.model;
  const base = (id: string) => model.constraints.find((c) => c.id === id)!;
  /** A constraint made for a test, declared on the definition of the constraint `like`. */
  const custom = (like: string, fields: Partial<Constraint>): Constraint => ({ ...base(like), id: "custom", target: ".", ...fields });
  const failsBuild = (c: Constraint, needle: string) => {
    try {
      gen.buildEntry(c, inputs);
      return "the build did not fail";
    } catch (error) {
      return (error instanceof GenerationError && error.message.includes(needle)) || `${error}`;
    }
  };
  const matchAll = (pattern: string, values: string[]) => run(`$[?match(@, '${pattern.replace(/\\/g, "\\\\")}')]`, values).map((h) => h.value);
  const edited = (fn: (m: ConstraintManifest) => void) => {
    const m = JSON.parse(JSON.stringify(manifest)) as ConstraintManifest;
    fn(m);
    return m;
  };
  const cases: Array<[string, () => boolean | string]> = [];
  const test = (name: string, fn: () => boolean | string) => cases.push([name, fn]);

  test("D5: the generation succeeds and gives 320 entries, of which 234 are reportable", () =>
    (result.failures.length === 0 && entries.length === 320 && entries.filter((e) => e.reportable).length === 234) || JSON.stringify([result.failures, entries.length]));
  test("STO-009.02: the manifest conforms to its JSON Schema", () => checkSchema(schema, manifest).length === 0 || JSON.stringify(checkSchema(schema, manifest).slice(0, 3)));
  test("STO-009.02: a manifest that does not conform fails the check", () =>
    checkManifest(schema, edited((m) => delete (m.entries[0] as Partial<Entry>).kind)).length > 0 &&
    checkManifest(schema, edited((m) => m.entries.push({ ...m.entries[0], bogus: 1 } as Entry))).length > 0 &&
    checkManifest(schema, edited((m) => (m.format = 2))).length > 0);
  const committedText = fs.readFileSync(fileOf("1.2.3"), "utf8");
  const generated1 = serializeManifest(manifest);
  test("STO-009.01: the committed manifest is the result of the generation, so the check passes", () =>
    checkCommitted(schema, fileOf("1.2.3"), committedText, generated1).length === 0 || JSON.stringify(checkCommitted(schema, fileOf("1.2.3"), committedText, generated1).slice(0, 3)));
  test("STO-009.01: a manifest that a person edits by hand differs from the generation and fails the check", () => {
    const edit = committedText.replace('"reportable": true', '"reportable": false');
    const problems = checkCommitted(schema, fileOf("1.2.3"), edit, generated1);
    return (edit !== committedText && problems.length === 1 && problems[0].includes("differs from the generator output")) || JSON.stringify(problems);
  });
  test("STO-009.01: an edit that changes only the layout of the file fails the check", () =>
    checkCommitted(schema, fileOf("1.2.3"), `${committedText}\n`, generated1).some((p) => p.includes("differs from the generator output")));
  test("STO-009.01: a manifest file that does not exist fails the check", () => checkCommitted(schema, fileOf("1.2.3"), undefined, generated1).some((p) => p.includes("does not exist")));
  test("STO-059.01: a pattern that is not an I-Regexp fails the check", () => checkManifest(schema, edited((m) => (m.entries.find((e) => e.id === "oscal-check-hash-length-SHA2-3-256")!.pattern = "\\d+"))).length > 0);
  test("STO-059.02: every query compiles and every pattern is an I-Regexp", () => checkManifest(schema, manifest).length === 0);
  test("STO-068.02: an entry without target queries fails the check", () =>
    checkManifest(schema, edited((m) => delete (m.entries[0] as Partial<Entry>).target)).length > 0);
  test("STO-010.01: the manifest holds no entry of the level WARNING", () => entries.every((e) => e.level === "ERROR" || e.level === "CRITICAL"));
  test("STO-010.02: the manifest holds no excluded constraint", () =>
    gen.exclusions.excluded.every((x) => !("id" in x) || byId(x.id!).length === 0) && byId("oscal-metadata-action-type-values").length === 0);
  test("STO-010: two entries can have the same id", () => byId("oscal-metadata-prop-name-values").length === 2);
  test("STO-009.03: a retired entry has no effect, so the manifest holds an entry for its constraint", () => {
    const id = "oscal-metadata-action-type-values";
    const retired = { id: "D-001", requirements: ["CNS-017"], kind: "corrects-defect", "oscal-release": "1.2.3", "nist-source": [{ constraint: id }], follows: [], difference: "d", reason: "r", upstream: "https://github.com/usnistgov/OSCAL/issues/2301", status: "retired", constraints: [{ effect: "excluded", id }] };
    const none = exclusionsFrom({ format: 1, entries: [retired] } as unknown as Ledger, { format: 2, "oscal-release": "1.2.3", "cannot-fail": [] }, "1.2.3");
    const model = gen.model.constraints.find((c) => c.id === id)!;
    return (none.excluded.length === 0 && model.level === "ERROR" && withExclusions(none.excluded, none.corrected, () => gen.select().selected.some((c) => c.id === id))) || JSON.stringify(none);
  });

  // STO-011
  test("STO-011.01: an open allowed-values entry is not reportable", () => !one("oscal-assessment-part-values").reportable);
  test("STO-011: an allowed-values entry that the JSON Schema enforces is not reportable", () => !one("oscal-timing-unit-values").reportable);
  test("STO-011: a closed allowed-values entry that the schema does not enforce is reportable", () => one("oscal-control-prop-name").reportable);
  test("STO-011.02: an entry that the list cannot-fail names is not reportable", () => !one("oscal-profile-req-merge-combine").reportable && !one("oscal-unique-resource-base64-filename").reportable);
  const URI_CONSTRAINT = "oscal-diagram-datatype-uri-reference";
  const exclusionFile = readJson("manifest/1.2.3/constraint-exclusions.json") as ExclusionList;
  const ledgerItems = (effect: string) => readLedger().entries.flatMap((e) => (e.constraints ?? []).filter((i) => i.effect === effect));
  test("STO-011.03: a pattern that a stricter requirement makes unable to fail is not reportable, and a ledger entry names it", () =>
    (!one(URI_CONSTRAINT).reportable && ledgerItems("cannot-fail").some((i) => i.id === URI_CONSTRAINT)) || JSON.stringify(ledgerItems("cannot-fail")));
  test("STO-097.01: a constraint that a stricter requirement makes unable to fail is in the ledger, and not in the exclusion list", () =>
    (ledgerItems("cannot-fail").some((i) => i.id === URI_CONSTRAINT) && !exclusionFile["cannot-fail"].some((i) => i.id === URI_CONSTRAINT)) || JSON.stringify([ledgerItems("cannot-fail"), exclusionFile]));
  test("STO-097.02: a constraint that the JSON Schema makes unable to fail is in the list cannot-fail with its reason, and not in the ledger", () => {
    const item = exclusionFile["cannot-fail"].find((i) => i.id === "oscal-unique-resource-base64-filename");
    return (item !== undefined && item.reason.includes("at most one `base64` member") && !ledgerItems("cannot-fail").some((i) => i.id === item.id)) || JSON.stringify(item);
  });
  test("STO-011: an index-has-key entry with a partial index is not reportable", () => !one("oscal-by-component-uuid-index").reportable);
  test("STO-011: the entries without an id are not reportable", () => entries.filter((e) => e.id === null).every((e) => !e.reportable) && entries.filter((e) => e.id === null).length === 9);
  test("STO-011: the generation fails for a reportable entry without an id", () => failsBuild(custom("oscal-parameter-depends-on-deprecated", { id: null }), "no id"));

  // D9, CNS-014, CNS-015
  test("STO-069.03: the index entry with a doc() branch states that its index is partial", () => one("oscal-ssp-by-component-uuid-index").partial === true && one("oscal-index-metadata-party-uuid", "index").partial === false);
  test("STO-068.03: the target queries of that entry select the nodes of the same document", () => !one("oscal-ssp-by-component-uuid-index").target.some((q) => q.includes("doc")));

  // STO-069, CNS-027
  const remoteEntry = () => one("oscal-ssp-by-component-uuid-index");
  test("STO-069.01: the manifest has remote on oscal-ssp-by-component-uuid-index only", () =>
    entries.filter((e) => e.remote !== undefined).map((e) => e.id).join() === "oscal-ssp-by-component-uuid-index" && remoteEntry().remote !== undefined);
  test("STO-069.02: a partial index entry without remote fails the manifest JSON Schema", () =>
    checkManifest(schema, edited((m) => delete m.entries.find((e) => e.id === "oscal-ssp-by-component-uuid-index")!.remote)).length > 0);
  test("STO-069: an index entry that is not partial with remote fails the manifest JSON Schema", () =>
    checkManifest(schema, edited((m) => (m.entries.find((e) => e.id === "oscal-index-metadata-party-uuid" && e.kind === "index")!.remote = { link: ["$[0]"], target: ["$[0]['x']"] }))).length > 0);
  test("STO-069: an entry of another kind with remote fails the manifest JSON Schema", () =>
    checkManifest(schema, edited((m) => (m.entries.find((e) => e.id === "oscal-by-component-uuid-index")!.remote = { link: ["$[0]"], target: ["$[0]['x']"] }))).length > 0);
  test("CNS-027.01: the link queries select the leveraged authorization link of the system security plan", () => {
    const link = { rel: "system-security-plan", href: "#a" };
    const ssp = { "system-implementation": { "leveraged-authorizations": [{ uuid: "u", title: "t", links: [{ rel: "other", href: "#b" }, link] }] } };
    const hits = remoteEntry().remote!.link.flatMap((q) => run(q, [ssp]));
    return (hits.length === 1 && hits[0].value === link) || JSON.stringify(hits);
  });
  test("CNS-027.02: the target queries select the by-component objects of the requirement and of its statement", () => {
    const inStatement = { "component-uuid": "c2", uuid: "u2" };
    const inRequirement = { "component-uuid": "c1", uuid: "u1" };
    const ssp = { "control-implementation": { "implemented-requirements": [{ "by-components": [inRequirement], statements: [{ "by-components": [inStatement] }] }] } };
    const hits = remoteEntry().remote!.target.flatMap((q) => run(q, [ssp])).map((h) => h.value);
    return (hits.length === 2 && hits.includes(inRequirement) && hits.includes(inStatement)) || JSON.stringify(hits);
  });
  test("STO-069: a doc() call with a shape that the generation cannot translate fails the generation and names the call", () =>
    failsBuild(custom("oscal-ssp-by-component-uuid-index", { target: "control-implementation//by-component|doc(system-implementation/leveraged-authorization)/system-security-plan//by-component" }), "doc() call"));
  test("STO-069: a path that starts with // after the root key fails the generation", () =>
    failsBuild(custom("oscal-ssp-by-component-uuid-index", { target: "control-implementation//by-component|doc(system-implementation/leveraged-authorization/link/@href)/system-security-plan//control-implementation//by-component" }), "starts with //"));
  test("STO-069: the link queries select the locations that the document link pattern of REF-015 selects", () => {
    const links = () => [{ rel: "other", href: "#a" }, { rel: "system-security-plan", href: "#b" }];
    const doc = {
      "system-security-plan": {
        metadata: { links: links() },
        "system-implementation": { links: links(), "leveraged-authorizations": [{ links: links() }, { links: links() }], components: [{ links: links() }] },
      },
    };
    const root = allNodes(loadDoc(doc, gen.model.roots)).find((n) => n.name === "system-security-plan")!;
    const want = documentLinkPatterns().flatMap((p) => selectNodes(p.argument, root).map((n) => n.path.replace(/\['href'\]$/, ""))).sort();
    const got = remoteEntry().remote!.link.flatMap((q) => run(q, [doc["system-security-plan"]]).map((h) => `$['system-security-plan']${h.path.slice(4)}`)).sort();
    return (want.length === 2 && JSON.stringify(got) === JSON.stringify(want)) || JSON.stringify([got, want]);
  });
  test("STO-059: a remote query that is not RFC 9535 fails the check", () =>
    checkManifest(schema, edited((m) => (m.entries.find((e) => e.id === "oscal-ssp-by-component-uuid-index")!.remote!.link = ["$[0][?"]))).some((f) => f.includes("is not accepted")) &&
    checkManifest(schema, edited((m) => (m.entries.find((e) => e.id === "oscal-ssp-by-component-uuid-index")!.remote!.target = ["$[0]['a'"]))).some((f) => f.includes("is not accepted")));
  test("STO-068: a remote target query that selects the array fails the check", () =>
    checkManifest(schema, edited((m) => (m.entries.find((e) => e.id === "oscal-ssp-by-component-uuid-index")!.remote!.target = ["$"]))).some((f) => f.includes("selects the array")));

  // CNS-028 to CNS-030, CNS-015.03: the two evaluators on a plan and its leveraged system security plan
  const baseSsp = readJson("corpus/1.2.3/documents/resolution/ssp-leveraged-links.json") as { "system-security-plan": any };
  const LEVERAGED_URI = "https://example.org/l/ssp.json";
  const KEY_ONLY_REMOTE = "00000000-0000-4000-8000-0000000000a1";
  const KEY_LOCAL = "00000000-0000-4000-8000-000000000059";
  const KEY_NOWHERE = "00000000-0000-4000-8000-0000000000a9";
  /** The `uuid` of the component that `l-component.json` adds to `l.json`. No component or `by-component` of a plan holds it. */
  const KEY_COMPONENT = "00000000-0000-4000-8000-0000000000b1";
  /** A plan with the document links `hrefs`, and a `provided-by` link that names `key`. */
  const plan = (hrefs: string[], key: string) => {
    const doc = JSON.parse(JSON.stringify(baseSsp));
    const ssp = doc["system-security-plan"];
    if (hrefs.length) ssp["system-implementation"]["leveraged-authorizations"][0].links = hrefs.map((href) => ({ href, rel: "system-security-plan" }));
    else delete ssp["system-implementation"]["leveraged-authorizations"];
    delete ssp["back-matter"];
    ssp["control-implementation"]["implemented-requirements"][0]["by-components"][0].links = [{ href: `#${key}`, rel: "provided-by" }];
    return doc;
  };
  /** A leveraged system security plan with the by-component objects `keys`. */
  const leveraged = (keys: string[], hrefs: string[] = []) => {
    const doc = plan(hrefs, KEY_NOWHERE);
    const ssp = doc["system-security-plan"];
    delete ssp["control-implementation"]["implemented-requirements"][0]["by-components"][0].links;
    ssp["control-implementation"]["implemented-requirements"][0]["by-components"] = keys.map((uuid) => ({ "component-uuid": "00000000-0000-4000-8000-000000000055", uuid, description: "d" }));
    return doc;
  };
  const catalog = { catalog: { uuid: "00000000-0000-4000-8000-0000000000c1", metadata: { title: "t", "last-modified": "2024-01-02T03:04:05Z", version: "1", "oscal-version": "1.2.3" } } };
  /** A leveraged system security plan with the by-component object `KEY_ONLY_REMOTE` and one more component, with the `uuid` `KEY_COMPONENT`. */
  const leveragedWithComponent = () => {
    const doc = leveraged([KEY_ONLY_REMOTE]);
    const components = doc["system-security-plan"]["system-implementation"].components;
    components.push({ ...components[0], uuid: KEY_COMPONENT });
    return doc;
  };
  const files: Record<string, unknown> = { "l.json": leveraged([KEY_ONLY_REMOTE]), "l-component.json": leveragedWithComponent(), "l-local.json": leveraged([KEY_LOCAL]), "l-chain.json": leveraged([KEY_ONLY_REMOTE], ["https://example.org/l2/ssp.json"]), "l-schema.json": { $schema: "https://example.org/oscal.json", ...leveraged([KEY_ONLY_REMOTE]) }, "c.json": catalog };
  const read = (input: string) => Buffer.from(JSON.stringify(files[input]));
  const found = (input = "l.json") => ({ input });
  type Outcome = { failures: string[] } | { category: string };
  /**
   * The result of the operation of CNS-028 for the manifest evaluator, which reads `withEntries`, and for the reference
   * evaluator, which reads `withConstraints`, and the requests of each.
   */
  const operate = (doc: unknown, baseUri: string | undefined, table: ResolverTable, strict: boolean, withEntries: Entry[] = entries, withConstraints: Constraint[] = selected) => {
    const m = evaluateRemote(withEntries, doc, baseUri, table, strict, false, read);
    const r = evaluateWithRemote(withConstraints, gen.model.roots, doc, baseUri, table, strict, false, "1.2.3", read);
    const outM: Outcome = m.kind === "error" ? { category: m.category } : { failures: m.failures.map((f) => `${f.id} ${f.location}`) };
    const outR: Outcome = r.kind === "error" ? { category: r.category } : { failures: r.failures.map((f) => `${f.id} ${f.location}`) };
    const agree = JSON.stringify([outM, m.requests]) === JSON.stringify([outR, r.requests]);
    return { out: outM, requests: m.requests, agree, detail: JSON.stringify([outM, m.requests, outR, r.requests]) };
  };
  const expectOutcome = (got: ReturnType<typeof operate>, out: Outcome, requests?: string[]) =>
    (got.agree && JSON.stringify(got.out) === JSON.stringify(out) && (requests === undefined || JSON.stringify(got.requests) === JSON.stringify(requests))) || got.detail;
  const LINK_LOCATION = "$['system-security-plan']['control-implementation']['implemented-requirements'][0]['by-components'][0]['links'][0]";
  const FAILS = { failures: [`oscal-by-component-uuid-index ${LINK_LOCATION}`] };
  const NONE = { failures: [] as string[] };
  test("CNS-028.01: a reference that the leveraged SSP satisfies gives no failure", () =>
    expectOutcome(operate(plan([LEVERAGED_URI], KEY_ONLY_REMOTE), undefined, { [LEVERAGED_URI]: found() }, false), NONE, [LEVERAGED_URI]));
  test("CNS-028.02: a reference that no document satisfies gives one failure at the link", () =>
    expectOutcome(operate(plan([LEVERAGED_URI], KEY_NOWHERE), undefined, { [LEVERAGED_URI]: found() }, false), FAILS, [LEVERAGED_URI]));
  test("CNS-028.03: a document with no document link gives a failure and does not call the resolver", () =>
    expectOutcome(operate(plan([], KEY_NOWHERE), undefined, {}, false), FAILS, []));
  test("CNS-015.03: a reference into a leveraged system with the remote keys gives no failure, and the plain evaluation gives none", () => {
    const doc = plan([LEVERAGED_URI], KEY_ONLY_REMOTE);
    const plain = evaluateManifest(entries, doc, { document: true }).filter((f) => f.id === "oscal-by-component-uuid-index");
    return (plain.length === 0 && expectOutcome(operate(doc, undefined, { [LEVERAGED_URI]: found() }, false), NONE) === true) || JSON.stringify(plain);
  });
  test("CNS-029.01: a local node with the key of a remote node gives no failure", () =>
    expectOutcome(operate(plan([LEVERAGED_URI], KEY_LOCAL), undefined, { [LEVERAGED_URI]: found("l-local.json") }, false), NONE));
  test("CNS-029.02: a leveraged SSP with a leveraged SSP does not give its href to the resolver", () =>
    expectOutcome(operate(plan([LEVERAGED_URI], KEY_ONLY_REMOTE), undefined, { [LEVERAGED_URI]: found("l-chain.json") }, false), NONE, [LEVERAGED_URI]));
  test("CNS-030.01: a target that the resolver does not find gives no failure", () =>
    expectOutcome(operate(plan([LEVERAGED_URI], KEY_NOWHERE), undefined, { [LEVERAGED_URI]: { category: "not-found" } }, false), NONE));
  test("CNS-030.02: a target that the resolver does not find, in strict mode, gives the not-found category", () =>
    expectOutcome(operate(plan([LEVERAGED_URI], KEY_NOWHERE), undefined, { [LEVERAGED_URI]: { category: "not-found" } }, true), { category: "not-found" }));
  test("CNS-030.03: a catalog as the leveraged SSP, in strict mode, gives the document-type mismatch category", () =>
    expectOutcome(operate(plan([LEVERAGED_URI], KEY_NOWHERE), undefined, { [LEVERAGED_URI]: found("c.json") }, true), { category: "document-type-mismatch" }));
  test("CNS-030.04: a relative base URI gives the reference-error category and does not call the resolver", () =>
    expectOutcome(operate(plan([LEVERAGED_URI], KEY_NOWHERE), "p/ssp.json", { [LEVERAGED_URI]: found() }, false), { category: "reference-error" }, []));
  test("CNS-030.05: one link that resolves and one that does not give no failure", () =>
    expectOutcome(operate(plan([LEVERAGED_URI, "https://example.org/m/ssp.json"], KEY_NOWHERE), undefined, { [LEVERAGED_URI]: found(), "https://example.org/m/ssp.json": { category: "not-found" } }, false), NONE));
  test("CNS-030.06: two links that do not resolve, in strict mode, give the error of the first", () =>
    expectOutcome(
      operate(plan([LEVERAGED_URI, "https://example.org/m/ssp.json"], KEY_NOWHERE), undefined, { [LEVERAGED_URI]: { category: "not-found" }, "https://example.org/m/ssp.json": { category: "read-error" } }, true),
      { category: "not-found" },
    ));
  test("CNS-027: the target queries run on the value of the root key of a target that has $schema first", () =>
    expectOutcome(operate(plan([LEVERAGED_URI], KEY_ONLY_REMOTE), undefined, { [LEVERAGED_URI]: found("l-schema.json") }, true), NONE));
  test("CNS-028: the operation returns no failure of an entry that is not an index-has-key entry of a remote index", () => {
    const doc = plan([], KEY_NOWHERE);
    const byComponents = doc["system-security-plan"]["control-implementation"]["implemented-requirements"][0]["by-components"];
    byComponents.push({ "component-uuid": byComponents[0]["component-uuid"], uuid: byComponents[0].uuid, description: "d" });
    const plain = evaluateManifest(entries, doc, { document: true });
    return (plain.some((f) => f.id === "oscal-ssp-by-component-uuid-index") && expectOutcome(operate(doc, undefined, {}, false), FAILS) === true) || JSON.stringify([plain, operate(doc, undefined, {}, false).detail]);
  });
  test("CNS-028: the manifest evaluator resolves a link that two remote entries select one time", () => {
    const twice = [...entries, { ...remoteEntry(), "index-name": "second" }];
    const got = evaluateRemote(twice, plan([LEVERAGED_URI], KEY_ONLY_REMOTE), undefined, { [LEVERAGED_URI]: found() }, false, false, read);
    return JSON.stringify(got.requests) === JSON.stringify([LEVERAGED_URI]) || JSON.stringify(got.requests);
  });

  // CNS-028.04: a second index entry with a remote member, and the index-has-key entry of its index. The target queries of
  // the second entry select components, which the shipped entry does not select. `gen.buildEntry` makes the manifest
  // entries from the same constraints that the reference evaluator reads.
  const SECOND_TARGET = "system-implementation/component|doc(system-implementation/leveraged-authorization/link[@rel='system-security-plan']/@href)/system-security-plan/system-implementation/component";
  const secondIndex = { ...base("oscal-ssp-by-component-uuid-index"), uid: "second-index", id: "second-index", indexName: "second", target: SECOND_TARGET };
  const secondHasKey = { ...base("oscal-by-component-uuid-index"), uid: "second-has-key", id: "second-has-key", indexName: "second" };
  const sameNameIndex = { ...secondIndex, uid: "same-name-index", id: "same-name-index", indexName: "by-component-uuid" };
  const withExtra = (extra: Constraint[]) => {
    const extraPartial = new Set(["by-component-uuid", "second"]);
    const extraInputs = { ...inputs, partial: extraPartial, elementTypesOfIndex: gen.elementTypesOfIndexes(selected, extraPartial) };
    return { entries: [...entries, ...extra.map((c) => gen.buildEntry(c, extraInputs))], constraints: [...selected, ...extra] };
  };
  test("CNS-028.04: a document link that two entries with different index names select gives a failure for the first index only", () => {
    const both = withExtra([secondIndex, secondHasKey]);
    return expectOutcome(operate(plan([LEVERAGED_URI], KEY_COMPONENT), undefined, { [LEVERAGED_URI]: found("l-component.json") }, false, both.entries, both.constraints), FAILS);
  });
  test("CNS-028: a document link that two entries with the same index name select adds the keys of each entry", () => {
    const same = withExtra([sameNameIndex]);
    const table = { [LEVERAGED_URI]: found("l-component.json") };
    const doc = plan([LEVERAGED_URI], KEY_COMPONENT);
    const withBoth = expectOutcome(operate(doc, undefined, table, false, same.entries, same.constraints), NONE);
    return withBoth === true ? expectOutcome(operate(doc, undefined, table, false), FAILS) : withBoth;
  });

  // The error paths of the case of CNS-028.04: the second index gives its own failure, and an index with no remote key
  // does not lose its failure. The names hold no scenario number, so coverage.json does not change.
  const SECOND_LINK_LOCATION = "$['system-security-plan']['control-implementation']['implemented-requirements'][0]['by-components'][1]['links'][0]";
  const EMPTY_REMOTE_TARGET = "system-implementation/component|doc(system-implementation/leveraged-authorization/link[@rel='system-security-plan']/@href)/system-security-plan/system-implementation/user";
  const emptySecondIndex = { ...secondIndex, uid: "empty-second-index", id: "empty-second-index", target: EMPTY_REMOTE_TARGET };
  test("CNS-028: a key that the target queries of the first entry alone select gives a failure of the second index", () => {
    const both = withExtra([secondIndex, secondHasKey]);
    const doc = plan([LEVERAGED_URI], KEY_COMPONENT);
    const byComponents = doc["system-security-plan"]["control-implementation"]["implemented-requirements"][0]["by-components"];
    byComponents.push({ ...byComponents[0], uuid: "00000000-0000-4000-8000-0000000000b2", links: [{ href: `#${KEY_ONLY_REMOTE}`, rel: "provided-by" }] });
    const expected = { failures: [`oscal-by-component-uuid-index ${LINK_LOCATION}`, `second-has-key ${SECOND_LINK_LOCATION}`] };
    return expectOutcome(operate(doc, undefined, { [LEVERAGED_URI]: found("l-component.json") }, false, both.entries, both.constraints), expected);
  });
  test("CNS-030: a document link that two entries select and the resolver does not find gives no failure", () => {
    const both = withExtra([secondIndex, secondHasKey]);
    return expectOutcome(operate(plan([LEVERAGED_URI], KEY_COMPONENT), undefined, { [LEVERAGED_URI]: { category: "not-found" } }, false, both.entries, both.constraints), NONE);
  });
  test("CNS-028: an index entry whose remote target queries select no node gives the failure of its index-has-key entry", () => {
    const empty = withExtra([emptySecondIndex, secondHasKey]);
    const expected = { failures: [`oscal-by-component-uuid-index ${LINK_LOCATION}`, `second-has-key ${LINK_LOCATION}`] };
    return expectOutcome(operate(plan([LEVERAGED_URI], KEY_COMPONENT), undefined, { [LEVERAGED_URI]: found("l-component.json") }, false, empty.entries, empty.constraints), expected);
  });

  // STO-091: the entries of the constraints that the list `corrected` names. Each test evaluates the generated entries
  // and, on `selected`, the corrected constraints of the reference evaluator. Both give the failures that the scenario states.
  type FragmentLinks = { "system-security-plan": { "system-implementation": { components: Array<{ uuid: string; links?: Array<{ href: string; rel: string }> }> } } };
  const fragmentDocument = (change: (doc: FragmentLinks) => void = () => {}): FragmentLinks => {
    const doc = readJson("corpus/1.2.3/documents/valid/system-security-plan-fragment-links.json") as FragmentLinks;
    change(doc);
    return doc;
  };
  const componentUuid = (n: number) => `22222222-0000-4000-a000-00000000000${n}`;
  const withoutComponent = (n: number) => (doc: FragmentLinks) => {
    const components = doc["system-security-plan"]["system-implementation"].components;
    components.splice(components.findIndex((c) => c.uuid === componentUuid(n)), 1);
  };
  const LINKS = "$['system-security-plan']['system-implementation']['components'][0]['links']";
  /** The locations of the failures of the entry and of the constraint, which must be equal, or the two lists. */
  const fragmentFailures = (doc: FragmentLinks, id: string): string[] | string => {
    const manifestLocations = evaluateManifest(entries, doc, { document: true }).filter((f) => f.id === id && entries[f.entry].kind === "index-has-key").map((f) => f.location);
    const referenceLocations = evaluate(selected, loadDoc(doc, gen.model.roots)).failures.filter((f) => f.constraint.id === id && f.constraint.kind === "index-has-key").map((f) => f.location);
    return JSON.stringify(manifestLocations) === JSON.stringify(referenceLocations) ? manifestLocations : JSON.stringify({ manifestLocations, referenceLocations });
  };
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b) || `${JSON.stringify(a)} is not ${JSON.stringify(b)}`;
  const DEPENDS_ON = "oscal-system-implementation-component-depends-on-link-index";
  const USES_SERVICE = "oscal-index-system-implementation-component-uuid-service";
  test("STO-091.01: a depends-on link to a component that exists gives no failure", () => same(fragmentFailures(fragmentDocument(), DEPENDS_ON), []));
  test("STO-091.02: a depends-on link to a component that does not exist gives one failure, at the link", () =>
    same(fragmentFailures(fragmentDocument(withoutComponent(2)), DEPENDS_ON), [`${LINKS}[0]`]));
  test("STO-091.03: a uses-service link to a service that exists gives no failure", () => same(fragmentFailures(fragmentDocument(), USES_SERVICE), []));
  test("STO-091.04: a uses-service link to a service that does not exist gives one failure, at the link", () =>
    same(fragmentFailures(fragmentDocument(withoutComponent(3)), USES_SERVICE), [`${LINKS}[1]`]));
  test("STO-091.05: a depends-on link without the fragment prefix has no key and gives no failure", () => {
    const doc = fragmentDocument((d) => {
      withoutComponent(2)(d);
      d["system-security-plan"]["system-implementation"].components[0].links![0].href = componentUuid(2);
    });
    return same(fragmentFailures(doc, DEPENDS_ON), []);
  });
  test("STO-091: the three corrected entries have the key field with the prefix #, and the manifest holds one entry for the validation index", () => {
    const keyField = JSON.stringify([{ target: ["$[0]['href']"], prefix: "#" }]);
    const corrected = [one(DEPENDS_ON, "index-has-key"), one(USES_SERVICE, "index-has-key"), one("oscal-system-implementation-validation-index")];
    return corrected.every((e) => JSON.stringify(e["key-fields"]) === keyField && e.reportable) || JSON.stringify(corrected.map((e) => e["key-fields"]));
  });
  test("STO-091: a validation link to a component of the type validation gives no failure, and one to a missing component gives one failure", () =>
    same(
      [fragmentFailures(fragmentDocument(), "oscal-system-implementation-validation-index"), fragmentFailures(fragmentDocument(withoutComponent(4)), "oscal-system-implementation-validation-index")],
      [[], [`${LINKS}[2]`]],
    ));

  // STO-107.03, STO-107.04 and STO-126.01 to STO-126.05: each test evaluates the generated entries and `selected`, as
  // the STO-091 tests do. A failure of the property is a failure at its object or at one of its members.
  type PropertyFailure = { id: string; kind: string; location: string };
  const failureRows = (doc: unknown) => {
    const manifestRows = evaluateManifest(entries, doc, { document: true }).map((f) => ({
      id: f.id ?? "(no id)",
      kind: entries[f.entry].kind,
      location: f.location,
    }));
    const referenceRows = evaluate(selected, loadDoc(doc, gen.model.roots)).failures.map((f) => ({
      id: f.constraint.id ?? "(no id)",
      kind: f.constraint.kind,
      location: f.location,
    }));
    return { manifestRows, referenceRows };
  };
  const byLocation = (rows: PropertyFailure[]) =>
    [...rows].sort((a, b) => `${a.id} ${a.kind} ${a.location}`.localeCompare(`${b.id} ${b.kind} ${b.location}`));
  /** The failures at `path` of the generated entries and of `selected`, which must be the same rows. */
  const failuresAt = (doc: unknown, path: string): PropertyFailure[] | string => {
    const { manifestRows, referenceRows } = failureRows(doc);
    const at = (rows: PropertyFailure[]) =>
      byLocation(rows.filter((f) => f.location === path || f.location.startsWith(`${path}[`)));
    const manifestAt = at(manifestRows);
    const referenceAt = at(referenceRows);
    return same(manifestAt, referenceAt) === true ? manifestAt : JSON.stringify({ manifestAt, referenceAt });
  };
  const componentWithProp = (prop: { name: string; value: string }) => {
    const doc = structuredClone(readJson("corpus/1.2.3/documents/valid/component-definition.json")) as {
      "component-definition": { components: Array<{ props?: unknown[] }> };
    };
    doc["component-definition"].components[0].props = [prop];
    return doc;
  };
  const componentProp = "$['component-definition']['components'][0]['props'][0]";
  const componentValue = `${componentProp}['value']`;

  test("STO-107.03: a release date with the offset -02:30", () =>
    same(failuresAt(componentWithProp({ name: "release-date", value: "2026-07-01-02:30" }), componentValue), []));
  test("STO-107.04: a published date with the offset +14:30", () => {
    const doc = structuredClone(readJson("corpus/1.2.3/documents/valid/minimal-catalog.json")) as {
      catalog: { "back-matter"?: unknown };
    };
    doc.catalog["back-matter"] = {
      resources: [
        {
          uuid: "00000000-0000-4000-8000-000000000001",
          props: [{ name: "published", value: "2026-07-01T00:00:00+14:30" }],
        },
      ],
    };
    const path = "$['catalog']['back-matter']['resources'][0]['props'][0]['value']";
    return same(failuresAt(doc, path), [
      { id: "oscal-back-matter-resource-prop-published-datatype", kind: "matches", location: path },
    ]);
  });

  test("STO-126.01: an implementation point with an allowed value", () =>
    same(failuresAt(componentWithProp({ name: "implementation-point", value: "internal" }), componentProp), []));
  test("STO-126.02: an implementation point with another value", () =>
    same(failuresAt(componentWithProp({ name: "implementation-point", value: "inside" }), componentProp), [
      { id: "oscal-component-implementation-point-value", kind: "allowed-values", location: componentValue },
    ]));
  test("STO-126.03: a physical location of a defined component that does not exist", () =>
    same(failuresAt(componentWithProp({ name: "physical-location", value: "22222222-0000-4000-a000-000000000002" }), componentProp), [
      { id: "oscal-index-metadata-location-uuid", kind: "index-has-key", location: componentProp },
    ]));
  test("STO-126.04: an inherited UUID of a defined component that is not a UUID", () =>
    same(failuresAt(componentWithProp({ name: "inherited-uuid", value: "x" }), componentProp), [
      { id: "oscal-component-inherited-uuid-value-datatype", kind: "matches", location: componentValue },
    ]));
  test("STO-126.05: a physical location of a system component that exists", () => {
    const location = "22222222-0000-4000-a000-000000000002";
    const doc = fragmentDocument((d) => {
      const ssp = d["system-security-plan"] as unknown as {
        metadata: { locations?: unknown[] };
        "system-implementation": { components: Array<{ props?: unknown[] }> };
      };
      ssp.metadata.locations = [{ uuid: location }];
      ssp["system-implementation"].components[0].props = [{ name: "physical-location", value: location }];
    });
    const path = "$['system-security-plan']['system-implementation']['components'][0]['props'][0]";
    return same(failuresAt(doc, path), []);
  });
  test("STO-126: the two closed prop-name entries hold the added values after the values of NIST", () => {
    const defined = one("oscal-component-prop-name", "allowed-values");
    const system = one("oscal-component-prop-name-values", "allowed-values");
    return (
      (defined.values?.length === 28 &&
        same(defined.values.slice(-3), ["implementation-point", "inherited-uuid", "physical-location"]) === true &&
        system.values?.length === 29 &&
        system.values[system.values.length - 1] === "physical-location") ||
      JSON.stringify({ defined: defined.values, system: system.values })
    );
  });
  test("STO-126: the correction changes only the enums of the copies and leaves the model unchanged", () => {
    const defined = model.constraints.find((c) => c.id === "oscal-component-prop-name" && c.kind === "allowed-values")!;
    const system = model.constraints.find((c) => c.id === "oscal-component-prop-name-values" && c.kind === "allowed-values")!;
    const definedWritten = [...(defined.enums ?? [])];
    const systemWritten = [...(system.enums ?? [])];
    const out = gen.select();
    const definedCopy = out.selected.find((c) => c.id === defined.id && c.def === defined.def && c.kind === "allowed-values")!;
    const systemCopy = out.selected.find((c) => c.id === system.id && c.def === system.def && c.kind === "allowed-values")!;
    return (
      (definedCopy !== defined &&
        systemCopy !== system &&
        same(definedCopy.enums, [...definedWritten, "implementation-point", "inherited-uuid", "physical-location"]) === true &&
        same(systemCopy.enums, [...systemWritten, "physical-location"]) === true &&
        same(defined.enums, definedWritten) === true &&
        same(system.enums, systemWritten) === true) ||
      JSON.stringify({ defined: definedCopy?.enums, system: systemCopy?.enums, model: [defined.enums, system.enums] })
    );
  });
  test("STO-126: generation fails when the NIST list already holds an added value", () => {
    const c = model.constraints.find((c) => c.id === "oscal-component-prop-name" && c.kind === "allowed-values")!;
    const written = c.enums;
    c.enums = [...(written ?? []), "physical-location"];
    try {
      gen.select();
      return "the generation did not fail";
    } catch (error) {
      return (
        (error instanceof GenerationError &&
          error.message ===
            "the allowed-values constraint oscal-component-prop-name already holds the added value physical-location") ||
        `${error}`
      );
    } finally {
      c.enums = written;
    }
  });
  test("STO-126: generation fails when a corrected item names an added-value constraint that is absent", () => {
    const index = model.constraints.findIndex((c) => c.id === "oscal-component-prop-name" && c.kind === "allowed-values");
    const [removed] = model.constraints.splice(index, 1);
    try {
      gen.select();
      return "the generation did not fail";
    } catch (error) {
      return (
        (error instanceof GenerationError &&
          error.message ===
            "the allowed-values constraint oscal-component-prop-name of assembly:defined-component is absent, so the values implementation-point, inherited-uuid, physical-location have no constraint") ||
        `${error}`
      );
    } finally {
      model.constraints.splice(index, 0, removed);
    }
  });

  type TestIdentity = { id?: string; module?: string; definition?: string; kind?: string; issue?: string };
  const withExclusions = <T,>(excluded: TestIdentity[], corrected: TestIdentity[], fn: () => T): T => {
    const oldExcluded = gen.exclusions.excluded;
    const oldCorrected = gen.exclusions.corrected;
    try {
      gen.exclusions.excluded = excluded;
      gen.exclusions.corrected = corrected;
      return fn();
    } finally {
      gen.exclusions.excluded = oldExcluded;
      gen.exclusions.corrected = oldCorrected;
    }
  };
  const generationFailure = (excluded: TestIdentity[], corrected: TestIdentity[], ...expected: string[]) =>
    withExclusions(excluded, corrected, () => {
      const out = gen.generate();
      return (out.manifest === undefined && same(out.failures, expected) === true) || JSON.stringify(out);
    });
  /** The items of the ledger without the one for `id`, so that a test can add its own item for `id`. */
  const correctedWithout = (id: string) => gen.exclusions.corrected.filter((i) => i.id !== id);
  test("STO-090: generation fails for a corrected item that identifies no constraint", () =>
    generationFailure(
      gen.exclusions.excluded,
      [...gen.exclusions.corrected, { id: "no-such-constraint", issue: "https://github.com/usnistgov/OSCAL/issues/2303" }],
      "[corrected] id no-such-constraint identifies no constraint",
    ));
  test("STO-090: generation fails for a corrected item whose key fields all have a pattern", () =>
    generationFailure(
      gen.exclusions.excluded,
      [...gen.exclusions.corrected, { id: "oscal-leveraged-authorization-index-back-matter-resource-ssp", issue: "https://github.com/usnistgov/OSCAL/issues/2303" }],
      "[corrected] id oscal-leveraged-authorization-index-back-matter-resource-ssp has no key field without a pattern",
    ));
  test("STO-090: generation fails for a corrected item that excluded also names", () => {
    const item = { id: DEPENDS_ON, issue: "https://github.com/usnistgov/OSCAL/issues/2303" };
    return generationFailure(
      [...gen.exclusions.excluded, item],
      [...correctedWithout(DEPENDS_ON), item],
      `[corrected] id ${DEPENDS_ON} is also in excluded`,
      `[duplicate] id ${DEPENDS_ON} is named by an item of excluded and an item of corrected`,
    );
  });
  test("STO-091: the correction changes only open key fields and leaves the model unchanged", () => {
    const template = model.constraints.find((c) => c.id === DEPENDS_ON && c.kind === "index-has-key")!;
    const written = [{ target: "@href" }, { target: "@uuid", pattern: "pre(.*)" }];
    const id = "test-corrected-mixed";
    const mixed: Constraint = { ...template, uid: id, id, keyFields: written.map((k) => ({ ...k })) };
    model.constraints.push(mixed);
    try {
      return withExclusions(gen.exclusions.excluded, [...gen.exclusions.corrected, { id, issue: "https://github.com/usnistgov/OSCAL/issues/2303" }], () => {
        const out = gen.select();
        const copy = out.selected.find((c) => c.id === mixed.id);
        const expected = [{ target: "@href", pattern: "#(.*)" }, { target: "@uuid", pattern: "pre(.*)" }];
        return (
          out.failures.length === 0 &&
          copy !== undefined &&
          copy !== mixed &&
          same(copy.keyFields, expected) === true &&
          same(mixed.keyFields, written) === true
        ) || JSON.stringify({ failures: out.failures, copied: copy?.keyFields, model: mixed.keyFields });
      });
    } finally {
      model.constraints.pop();
    }
  });
  test("STO-091: the cannot-fail set holds the corrected copy", () => {
    const item = { id: DEPENDS_ON, issue: "https://github.com/usnistgov/OSCAL/issues/2303" };
    return withExclusions(gen.exclusions.excluded, [...correctedWithout(DEPENDS_ON), item], () => {
      const oldCannotFail = gen.exclusions["cannot-fail"];
      const cannotFail = [{ id: DEPENDS_ON, reason: "test" }];
      try {
        gen.exclusions["cannot-fail"] = cannotFail;
        const out = gen.select();
        const selectedCopy = out.selected.find((c) => c.id === DEPENDS_ON && c.kind === "index-has-key");
        const cannotFailCopy = [...out.cannotFail].find((c) => c.id === DEPENDS_ON && c.kind === "index-has-key");
        const written = model.constraints.find((c) => c.id === DEPENDS_ON && c.kind === "index-has-key");
        return (
          same(out.failures, [`[duplicate] id ${DEPENDS_ON} is named by an item of corrected and an item of cannot-fail`]) === true &&
          selectedCopy !== undefined &&
          selectedCopy !== written &&
          cannotFailCopy === selectedCopy
        ) || JSON.stringify({ failures: out.failures, selected: selectedCopy?.keyFields, cannotFail: cannotFailCopy?.keyFields });
      } finally {
        gen.exclusions["cannot-fail"] = oldCannotFail;
      }
    });
  });

  // STO-111: the manifest entry of a constraint that an open ledger entry identifies holds the id of that entry. The tests
  // use synthetic ledger entries with ids from D-901, so that they prove the rule and not the ledger of the repository.
  type LedgerEntry = Ledger["entries"][number];
  const repositoryLedger = readLedger();
  const repositoryList = readJson("manifest/1.2.3/constraint-exclusions.json") as ExclusionList;
  /** A ledger entry for the generator, which reads only `id`, `status`, `oscal-release`, `reason`, `upstream` and `constraints`. */
  const ledgerEntry = (id: string, status: string, constraints: ConstraintItem[]) =>
    ({ id, status, "oscal-release": "1.2.3", reason: "r", upstream: "https://github.com/usnistgov/OSCAL/issues/2303", constraints }) as unknown as LedgerEntry;
  /**
   * The generation when the items for the constraint ids `strip` are removed from the ledger of the repository and the
   * entries `add` follow the others. The tests name no entry of the ledger of the repository.
   */
  const generateWithLedger = (strip: string[], add: LedgerEntry[]) => {
    const kept = repositoryLedger.entries.map((e) => ({ ...e, constraints: e.constraints?.filter((i) => i.id === undefined || !strip.includes(i.id)) }));
    const ledger: Ledger = { ...repositoryLedger, entries: [...kept, ...add] };
    const old = { excluded: gen.exclusions.excluded, corrected: gen.exclusions.corrected, "cannot-fail": gen.exclusions["cannot-fail"] };
    try {
      Object.assign(gen.exclusions, exclusionsFrom(ledger, repositoryList, "1.2.3"));
      return gen.generate();
    } finally {
      Object.assign(gen.exclusions, old);
    }
  };
  const RELEASE_DATE = "oscal-component-release-date-value-datatype";
  const departureEntries = (() => {
    let result: ReturnType<typeof generateWithLedger> | undefined;
    // D-901 and D-902 name the constraints of the tests in place of the items of the repository. D-903 is retired. D-904
    // adds an item for a constraint that no other item names.
    return () =>
      (result ??= generateWithLedger(
        [DEPENDS_ON, USES_SERVICE, RELEASE_DATE, "oscal-catalog-parts", "oscal-control-prop-name"],
        [
          ledgerEntry("D-901", "open", [{ effect: "corrected", id: DEPENDS_ON }, { effect: "corrected", id: USES_SERVICE, kind: "index-has-key" }]),
          ledgerEntry("D-902", "open", [{ effect: "corrected", id: RELEASE_DATE }]),
          ledgerEntry("D-903", "retired", [{ effect: "cannot-fail", id: "oscal-catalog-parts" }]),
          ledgerEntry("D-904", "open", [{ effect: "cannot-fail", id: "oscal-control-prop-name" }]),
        ],
      )).manifest?.entries ?? [];
  })();
  const departureOf = (id: string, kind?: string) => departureEntries().filter((e) => e.id === id && (kind === undefined || e.kind === kind)).map((e) => ("departure" in e ? e.departure : "none"));
  test("STO-111.01: a corrected constraint has the departure of the open entry that names it", () => same(departureOf(DEPENDS_ON, "index-has-key"), ["D-901"]));
  test("STO-111.02: an item with a kind gives the departure to the entry of that kind only", () =>
    same([departureOf(USES_SERVICE, "index-has-key"), departureOf(USES_SERVICE, "index")], [["D-901"], ["none"]]));
  test("STO-111.03: an item without a kind gives the departure to each entry that has its id", () => same(departureOf(RELEASE_DATE), ["D-902", "D-902"]));
  test("STO-111.04: a constraint that a retired entry names has no departure", () => same(departureOf("oscal-catalog-parts"), ["none"]));
  test("STO-111.05: a constraint that only the exclusion list names has no departure", () => {
    const id = "oscal-unique-resource-base64-filename";
    const inLedger = repositoryLedger.entries.some((e) => (e.constraints ?? []).some((i) => i.id === id));
    return (repositoryList["cannot-fail"].some((i) => i.id === id) && !inLedger && same(byId(id).map((e) => ("departure" in e ? e.departure : "none")), ["none"]) === true) || "the entry has a departure";
  });
  test("STO-111.06: an item that a later change adds gives its entry the departure", () => same(departureOf("oscal-control-prop-name"), ["D-904"]));
  test("STO-111.07: two corrected items for an id that two constraints share fail with [duplicate]", () => {
    const out = generateWithLedger([RELEASE_DATE], [ledgerEntry("D-902", "open", [{ effect: "corrected", id: RELEASE_DATE }]), ledgerEntry("D-905", "open", [{ effect: "corrected", id: RELEASE_DATE }])]);
    return (out.manifest === undefined && same(out.failures, [`[duplicate] id ${RELEASE_DATE} is named by an item of corrected and an item of corrected`]) === true) || JSON.stringify(out.failures);
  });
  test("STO-111: the manifest of the repository gives the departure of each open item, and only to the entry of its constraint", () => {
    // The expected entries follow from the ledger by the rule of STO-111, so a ledger edit and a regeneration keep this test passing.
    const all = rows(model.constraints, "1.2.3");
    const items = exclusionsFrom(repositoryLedger, repositoryList, "1.2.3");
    const inManifest = (c: Row) => c.level === "ERROR" || c.level === "CRITICAL";
    const key = (c: Pick<Entry, "id" | "kind" | "module" | "definition">, departure?: string) => `${c.id}:${c.kind}:${c.module}:${c.definition}:${departure}`;
    const expected = [
      ...items.corrected.flatMap((item) => identifyCorrected(item, all).filter(inManifest).map((c) => key(c, item.departure))),
      ...items["cannot-fail"].filter((item) => item.departure !== undefined).flatMap((item) => identify(item, all).filter(inManifest).map((c) => key(c, item.departure))),
    ].sort();
    const named = entries.filter((e) => "departure" in e).map((e) => key(e, e.departure)).sort();
    return (expected.length > 0 && same(named, expected)) || JSON.stringify({ named, expected });
  });
  test("STO-111: the manifest schema accepts a departure of the form D-nnn and rejects another value", () => {
    const failures = (value: unknown) =>
      checkManifest(schema, edited((m) => ((m.entries[0] as unknown as Record<string, unknown>).departure = value))).length;
    return (failures("D-123") === 0 && failures("D-12") > 0 && failures("x") > 0 && failures(7) > 0) || "the schema does not check the form of departure";
  });

  // D7, CNS-012, CNS-013
  test("CNS-012.02: a key field with the pattern #(.*) has the prefix #", () => JSON.stringify(one("oscal-by-component-uuid-index")["key-fields"]![0].prefix) === '"#"');
  test("D7.3: a key field can select several values in an index-has-key entry", () =>
    one("oscal-index-inventory-item-responsible-party-party-uuid")["key-fields"]![0].target.some((q) => q.includes("[*]")));
  test("STO-068.06: the generation fails for a key field of an is-unique entry that can select several values", () =>
    failsBuild(custom("oscal-metadata-responsible-party-index-metadata-role-id", { kind: "is-unique", target: ".", keyFields: [{ target: "party-uuid" }] }), "several values"));
  test("STO-068: the generation accepts a key field of an is-unique entry that selects at most one value", () => {
    const entry = gen.buildEntry(base("oscal-unique-metadata-responsible-party"), inputs);
    return (entry["key-fields"]?.length === 1 && entry["key-fields"][0].target.join() === "$[0]['role-id']") || JSON.stringify(entry);
  });
  test("D7.4: the generation fails for a key field of an index entry that can select several values", () =>
    failsBuild(custom("oscal-metadata-responsible-party-index-metadata-role-id", { kind: "index", target: ".", indexName: "x", keyFields: [{ target: "party-uuid" }] }), "several values"));
  test("the generation fails for a key-field pattern that is not a literal prefix and (.*)", () =>
    failsBuild(custom("oscal-by-component-uuid-index", { keyFields: [{ target: "@href", pattern: "#(.+)" }] }), "literal prefix") === true &&
    failsBuild(custom("oscal-by-component-uuid-index", { keyFields: [{ target: "@href", pattern: "(#|!)(.*)" }] }), "literal prefix") === true);

  // CNS-010, D11
  test("D11: the anchors are removed, and (?: is written as (", () => toIRegexp("^(?:ab|c)+$") === "(ab|c)+");
  test("D11: \\S is written as a character class", () => toIRegexp("\\S(.*\\S)?") === "[^ \\t\\n\\r](.*[^ \\t\\n\\r])?");
  test("D11: a comma moves out of a character class", () => toIRegexp("[a,b]") === "([ab]|,)" && matchAll(toIRegexp("[a,b]"), ["a", ",", "b", "c"]).length === 3);
  test("D11: a literal hyphen moves to the end of its character class", () => toIRegexp("[a-z-.]") === "[a-z.-]" && toIRegexp("[-ab]") === "[ab-]");
  test("D11: an escaped hyphen and a range stay", () => toIRegexp("[a-zA-Z0-9+\\-.]") === "[a-zA-Z0-9+\\-.]");
  test("STO-059: the generation fails for a pattern that is not an I-Regexp", () => failsBuild(custom("oscal-check-hash-length-SHA2-3-256", { regex: "\\d+" }), "not an I-Regexp"));
  test("STO-059: the generation fails for a datatype without a pattern", () => failsBuild(custom("oscal-check-hash-length-SHA2-3-256", { regex: undefined, datatype: "nothing" }), "has no pattern"));
  test("D11: the integer pattern rejects `high` and accepts a signed integer", () => {
    const p = datatypeIRegexp("1.2.3", "integer");
    return JSON.stringify(matchAll(p, ["high", "5", "-7", "+3", "", "1.5"])) === '["5","-7","+3"]';
  });
  test("D11: the vendored IPv4 pattern is used as written", () => matchAll(datatypeIRegexp("1.2.3", "ip-v4-address"), ["10.0.0.1", "10.0.0", "999.1.1.1"]).join() === "10.0.0.1");
  test("CNS-010: the hash entry matches the full value", () => {
    const e = one("oscal-check-hash-length-SHA2-3-256");
    return matchAll(e.pattern!, ["a".repeat(64), "a".repeat(63), "a".repeat(65), `${"a".repeat(63)}g`]).length === 1;
  });

  // STO-107: the entries of the date datatypes hold the pattern of the XSD with the correction of PRS-028
  /** The locations of the failures that the manifest entry and the reference evaluator give for `id` on `doc`. They must be equal, or the two lists. */
  const datatypeFailures = (doc: unknown, id: string): string[] | string => {
    const manifestLocations = evaluateManifest(entries, doc, { document: true }).filter((f) => f.id === id).map((f) => f.location);
    const referenceLocations = evaluate(selected, loadDoc(doc, gen.model.roots)).failures.filter((f) => f.constraint.id === id).map((f) => f.location);
    return JSON.stringify(manifestLocations) === JSON.stringify(referenceLocations) ? manifestLocations : JSON.stringify({ manifestLocations, referenceLocations });
  };
  test("STO-107.01: the entry of the property published gives no failure for 1996-02-29T00:00:00Z", () =>
    same(
      datatypeFailures({ catalog: { "back-matter": { resources: [{ uuid: "00000000-0000-4000-8000-0000000000b1", props: [{ name: "published", value: "1996-02-29T00:00:00Z" }] }] } } }, "oscal-back-matter-resource-prop-published-datatype"),
      [],
    ));
  test("STO-107.02: the entry of the property release-date gives one failure, at the value, for 1997-02-29", () =>
    same(
      datatypeFailures({ "system-security-plan": { "system-implementation": { components: [{ props: [{ name: "release-date", value: "1997-02-29" }] }] } } }, "oscal-component-release-date-value-datatype"),
      ["$['system-security-plan']['system-implementation']['components'][0]['props'][0]['value']"],
    ));
  test("STO-107: the entry of the property release-date of a system component gives no failure for 1996-02-29", () =>
    same(
      datatypeFailures({ "system-security-plan": { "system-implementation": { components: [{ props: [{ name: "release-date", value: "1996-02-29" }] }] } } }, "oscal-component-release-date-value-datatype"),
      [],
    ));
  test("STO-107: the entry of the property release-date of a component definition accepts 1996-02-29 and rejects 1997-02-29", () => {
    const doc = (value: string) => ({ "component-definition": { components: [{ props: [{ name: "release-date", value }] }] } });
    return same(
      [
        datatypeFailures(doc("1996-02-29"), "oscal-component-release-date-value-datatype"),
        datatypeFailures(doc("1997-02-29"), "oscal-component-release-date-value-datatype"),
      ],
      [[], ["$['component-definition']['components'][0]['props'][0]['value']"]],
    );
  });
  test("STO-107: the entry of the property isa-date accepts 1996-02-29T00:00:00Z and rejects 1997-02-29T00:00:00Z", () => {
    const doc = (value: string) => ({ "system-security-plan": { "system-implementation": { components: [{ props: [{ name: "isa-date", value }] }] } } });
    return same(
      [
        datatypeFailures(doc("1996-02-29T00:00:00Z"), "oscal-component-prop-isa-date-value-datatype"),
        datatypeFailures(doc("1997-02-29T00:00:00Z"), "oscal-component-prop-isa-date-value-datatype"),
      ],
      [[], ["$['system-security-plan']['system-implementation']['components'][0]['props'][0]['value']"]],
    );
  });
  test("STO-107: the entry of the property published gives one failure, at the value, for 1997-02-29T00:00:00Z", () =>
    same(
      datatypeFailures({ catalog: { "back-matter": { resources: [{ uuid: "00000000-0000-4000-8000-0000000000b1", props: [{ name: "published", value: "1997-02-29T00:00:00Z" }] }] } } }, "oscal-back-matter-resource-prop-published-datatype"),
      ["$['catalog']['back-matter']['resources'][0]['props'][0]['value']"],
    ));
  test("PRS-028: the date entries reject 19-02-29", () =>
    same(
      [
        datatypeFailures({ "system-security-plan": { "system-implementation": { components: [{ props: [{ name: "release-date", value: "19-02-29" }] }] } } }, "oscal-component-release-date-value-datatype"),
        datatypeFailures({ "system-security-plan": { "system-implementation": { components: [{ props: [{ name: "isa-date", value: "19-02-29T00:00:00Z" }] }] } } }, "oscal-component-prop-isa-date-value-datatype"),
        datatypeFailures({ catalog: { "back-matter": { resources: [{ uuid: "00000000-0000-4000-8000-0000000000b1", props: [{ name: "published", value: "19-02-29T00:00:00Z" }] }] } } }, "oscal-back-matter-resource-prop-published-datatype"),
      ],
      [
        ["$['system-security-plan']['system-implementation']['components'][0]['props'][0]['value']"],
        ["$['system-security-plan']['system-implementation']['components'][0]['props'][0]['value']"],
        ["$['catalog']['back-matter']['resources'][0]['props'][0]['value']"],
      ],
    ));

  // CNS-007, STO-068, D8
  test("CNS-007.02: an element of the type hash has context queries for the hash entries", () => {
    const e = one("oscal-check-hash-length-SHA2-3-256");
    const q = e.context.elements["hash"];
    return (q !== undefined && q.some((x) => run(x, [{ algorithm: "SHA-256", value: "x" }]).length === 1)) || JSON.stringify(q);
  });
  test("STO-068: the document context queries select the instances of the declaring definition", () => {
    const e = one("oscal-check-hash-length-SHA2-3-256");
    const doc = { catalog: { "back-matter": { resources: [{ rlinks: [{ hashes: [{ algorithm: "SHA-256", value: "x" }] }] }] } } };
    return e.context.document.flatMap((q) => run(q, doc)).length === 1;
  });
  test("STO-068.01: the property entry has no element context queries for the type property", () => {
    const e = byId("oscal-metadata-prop-name-values").find((x) => x.definition === "assembly:property")!;
    return e.context.elements["property"] === undefined && e.context.elements["control"] !== undefined;
  });
  test("STO-127.01: the component uuid entries have element context queries for system-implementation", () => {
    const index = one("oscal-system-implementation-component-uuid-index", "index");
    const hasKey = one("oscal-system-implementation-component-depends-on-link-index", "index-has-key");
    return index.context.elements["system-implementation"] !== undefined && hasKey.context.elements["system-implementation"] !== undefined;
  });
  test("STO-127.02: the role id reference has no element context queries for system-implementation", () => {
    const e = one("oscal-index-metadata-role-id", "index-has-key");
    return e.context.elements["system-implementation"] === undefined && e.context.elements["system-security-plan"] !== undefined;
  });
  test("STO-127.03: the entries of the partial index have no element context queries", () =>
    entries.filter((e) => e["index-name"] === "by-component-uuid").every((e) => Object.keys(e.context.elements).length === 0));
  test("STO-127: each index entry has element context queries for a type exactly when the full predicate holds", () => {
    // The check uses the units of the generated documents and of their elements, not the synthetic forms of the
    // generator. It finds a pair that the generator adds by mistake and a pair that it misses.
    const allUnits = unitsOf(generated, elementsOf(generated, gen.targets().values(), model));
    const unitsOfType = (t: ElementTarget) =>
      allUnits.filter((u) =>
        t.def
          ? "element" in u.form && u.form.element === t.key
          : "document" in u.form &&
            t.roots!.some((r) => r.rootName !== undefined && u.data !== null && typeof u.data === "object" && r.rootName in u.data),
      );
    const canHold = (t: ElementTarget, def: Constraint["def"]) => unitsOfType(t).some((u) => u.nodes.some((n) => n.def === def && n.kind !== "doc"));
    const indexes = selected.filter((c) => c.kind === "index");
    const wrong: string[] = [];
    for (const [i, e] of entries.entries()) {
      if (e.kind !== "index" && e.kind !== "index-has-key") continue;
      const c = selected[i];
      const sameName = indexes.filter((ic) => ic.indexName === c.indexName);
      for (const t of gen.targets().values()) {
        if (!t.def && !t.roots) continue;
        const expected = !e.partial && canHold(t, c.def) && sameName.every((ic) => canHold(t, ic.def));
        const actual = e.context.elements[t.key] !== undefined;
        if (actual !== expected) wrong.push(`${e.id} ${t.key}: ${actual} is not ${expected}`);
      }
    }
    return wrong.length === 0 || wrong.slice(0, 5).join("; ");
  });
  test("CNS-018: an element of system-implementation gives the index failure that a document gives", () => {
    const element = {
      components: [
        { uuid: "22222222-2222-4222-8222-222222222222", type: "this-system", title: "System", description: "The system.", status: { state: "operational" } },
        { uuid: "22222222-2222-4222-8222-222222222222", type: "this-system", title: "Copy", description: "A second component with the same uuid.", status: { state: "operational" } },
      ],
    };
    const failures = evaluateManifest(entries, [element], { element: "system-implementation" }).filter(
      (f) => f.id === "oscal-system-implementation-component-uuid-index",
    );
    return (failures.length === 1 && failures[0].location === "$[0]['components'][1]") || JSON.stringify(failures);
  });
  test("CNS-018: a system-implementation element with unique component keys and a resolving depends-on link gives no index failure", () => {
    const element = {
      users: [{ uuid: "11111111-1111-4111-8111-111111111111" }],
      components: [
        {
          uuid: "22222222-2222-4222-8222-222222222222",
          type: "this-system",
          title: "System",
          description: "The system.",
          status: { state: "operational" },
          links: [{ href: "#33333333-3333-4333-8333-333333333333", rel: "depends-on" }],
        },
        { uuid: "33333333-3333-4333-8333-333333333333", type: "this-system", title: "Other", description: "Another component.", status: { state: "operational" } },
      ],
    };
    const failures = evaluateManifest(entries, [element], { element: "system-implementation" }).filter(
      (f) => entries[f.entry].kind === "index" || entries[f.entry].kind === "index-has-key",
    );
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("CNS-018: an element of system-implementation gives the index-has-key failure for a dangling depends-on link", () => {
    const element = {
      users: [{ uuid: "11111111-1111-4111-8111-111111111111" }],
      components: [
        {
          uuid: "22222222-2222-4222-8222-222222222222",
          type: "this-system",
          title: "System",
          description: "The system.",
          status: { state: "operational" },
          links: [{ href: "#33333333-3333-4333-8333-333333333333", rel: "depends-on" }],
        },
      ],
    };
    const failures = evaluateManifest(entries, [element], { element: "system-implementation" }).filter(
      (f) => f.id === "oscal-system-implementation-component-depends-on-link-index",
    );
    return (failures.length === 1 && failures[0].location === "$[0]['components'][0]['links'][0]") || JSON.stringify(failures);
  });
  test("STO-127: the element types of one index name hold a context node of every index entry with that name", () => {
    const shared = "test-shared-index";
    const sameName = [
      { ...base("oscal-system-implementation-component-uuid-index"), indexName: shared },
      { ...base("oscal-index-metadata-role-id"), indexName: shared },
    ];
    const types = gen.elementTypesOfIndexes(sameName, new Set()).get(shared);
    const partial = gen.elementTypesOfIndexes(sameName, new Set([shared])).get(shared);
    return (
      types !== undefined &&
      partial !== undefined &&
      types.has("system-security-plan") &&
      !types.has("system-implementation") &&
      !types.has("metadata") &&
      partial.size === 0
    ) || JSON.stringify({ types: [...(types ?? [])], partial: [...(partial ?? [])] });
  });
  test("STO-068: an entry on a control has element context queries for the type control", () => one("oscal-control-prop-name").context.elements["control"] !== undefined);
  test("STO-068: a document context query of a root assembly selects the root", () => one("oscal-catalog-parts").context.document.join() === "$['catalog']");
  test("D8: the elements of the index entries are kept, and an element context query runs on an array", () =>
    Object.values(one("oscal-catalog-parts").context.elements).every((qs) => qs.every((q) => q.startsWith("$"))) );
  test("STO-068: the entries on a flag select the flag of each definition that has it", () => {
    const e = byId("oscal-assessment-part-values")[0];
    return e.definition === "flag:name" && e.context.document.length > 0 && e.context.document.every((q) => q.endsWith("['name']"));
  });
  test("STO-068.05: a target query that selects the array that holds the context node fails the check", () => {
    const withTarget = (q: string) => edited((m) => (m.entries[0].target = [q]));
    const bad = checkManifest(schema, withTarget("$"));
    return (bad.length === 1 && bad[0].includes("selects the array that holds the context node") && checkManifest(schema, withTarget("$[0]")).length === 0) || JSON.stringify(bad);
  });
  // runOnce is a speed-up of the constraint checks. It must give what run gives, for its own data only.
  test("runOnce gives the hits of run, and the same array for a repeated query", () => {
    const data = { a: [{ n: 1 }, { n: 2 }], b: { n: 3 } };
    const once = runOnce(data);
    return (
      JSON.stringify(once("$..n")) === JSON.stringify(run("$..n", data)) &&
      once("$..n") === once("$..n") &&
      JSON.stringify(once("$.a[0]")) === JSON.stringify(run("$.a[0]", data))
    );
  });
  test("runOnce keeps the results of different data apart", () => {
    const first = runOnce({ n: 1 });
    const second = runOnce({ n: 2 });
    return (first("$.n")[0]?.value === 1 && second("$.n")[0]?.value === 2) || JSON.stringify([first("$.n"), second("$.n")]);
  });
  // CNS-006.01: the nodes of several queries of one entry are one set, with each node once.
  const synthetic = (fields: Partial<Entry>): Entry => ({
    id: "synthetic",
    kind: "has-cardinality",
    level: "ERROR",
    reportable: true,
    module: "m",
    definition: "assembly:location",
    context: { document: ["$..['locations'][*]"], elements: {} },
    target: ["$[0]['title']"],
    ...fields,
  });
  const locations = (...items: object[]) => ({ catalog: { metadata: { locations: items } } });
  test("CNS-006.01: two target queries that select the same node count the node once", () => {
    const entry = synthetic({ "max-occurs": 1, target: ["$[0]['title']", "$[0]['title']", "$[0]['address']"] });
    const one = evaluateManifest([entry], locations({ uuid: "u", title: "t" }), { document: true });
    const two = evaluateManifest([entry], locations({ uuid: "u", title: "t", address: {} }), { document: true });
    return (one.length === 0 && two.length === 1) || JSON.stringify([one, two]);
  });
  test("CNS-006.01: two queries of a key field that select the same node give one value", () => {
    const entry = synthetic({ kind: "is-unique", target: ["$[0]"], "key-fields": [{ target: ["$[0]['uuid']", "$[0]['uuid']"] }] });
    const r = evaluateManifest([entry], locations({ uuid: "u" }), { document: true });
    return r.length === 0 || JSON.stringify(r);
  });

  // CNS-023.01: the element queries of mapping-collection-mappings are those of mapping, and a list is checked item by item.
  test("STO-068.04: the element context queries of mapping-collection-mappings are those of mapping", () => {
    const withQueries = entries.filter((e) => e.context.elements["mapping"] !== undefined || e.context.elements["mapping-collection-mappings"] !== undefined);
    return (
      (withQueries.length > 0 && withQueries.every((e) => JSON.stringify(e.context.elements["mapping"]) === JSON.stringify(e.context.elements["mapping-collection-mappings"]))) ||
      "an entry has other queries for the single-or-many type than for its item type"
    );
  });
  test("CNS-023.01: the queries apply to each of the two mappings of a list, on an array that holds only the mapping", () => {
    const list = [{ uuid: "a" }, { uuid: "b", props: [{ name: "bogus", value: "v" }] }];
    const form = { element: "mapping-collection-mappings" };
    const perItem = list.map((item) => evaluateManifest(entries, [item], form).map((f) => `${f.id} ${f.location}`));
    return (
      JSON.stringify(perItem) === JSON.stringify([[], ["oscal-metadata-prop-name-values $[0]['props'][0]['name']"]]) || JSON.stringify(perItem)
    );
  });
  // The three inputs of design D5. Their failures and locations are derived by hand from CNS-026, not from an evaluator.
  const orderCase = (file: string, expected: string[]) => () => {
    const json = readJson(`corpus/1.2.3/documents/invalid/${file}`);
    const got = evaluateManifest(entries, json, { document: true })
      .map((f) => `${f.id} ${f.location}`)
      .sort();
    return JSON.stringify(got) === JSON.stringify(expected) || JSON.stringify(got);
  };
  test(
    "CNS-014.04: a control inside the first control, with the id of the second control, gives the failure at the second control",
    orderCase("index-nested-control-id.json", ["oscal-catalog-controls $['catalog']['controls'][1]", "oscal-catalog-groups-controls-parts $['catalog']['controls'][1]"]),
  );
  test(
    "CNS-014.03: parts in the members `groups` and `controls`, with `groups` first in the document, give the failure at the part in `groups`",
    orderCase("index-parts-in-two-members.json", ["oscal-catalog-groups-controls-parts $['catalog']['groups'][0]['parts'][0]", "oscal-catalog-parts $['catalog']['groups'][0]['parts'][0]"]),
  );
  test(
    "CNS-026.01: two controls with the same id at the indexes 2 and 10 give the failure at the index 10",
    orderCase("index-control-ids-2-and-10.json", ["oscal-catalog-controls $['catalog']['controls'][10]", "oscal-catalog-groups-controls-parts $['catalog']['controls'][10]"]),
  );

  // CNS-026: the order of locations. No corpus input can hold the names of CNS-026.02 and CNS-026.03 (design Context 9).
  const before = (a: string, b: string) => compareLocations(a, b) < 0 && compareLocations(b, a) > 0;
  test("CNS-026.01: the index 2 comes before the index 10", () => before("$['a'][2]", "$['a'][10]") || "the order is the order of the text");
  test("CNS-026.02: the name `B` comes before the name `a`, because U+0042 is less than U+0061", () => before("$['B']", "$['a']") || "the order is the order of the text of the names");
  test("CNS-026.03: the name U+FF5E comes before the name U+1F600, by code point and not by UTF-16 code unit", () => {
    const bmp = "～";
    const astral = "\u{1F600}";
    return (before(`$['${bmp}']`, `$['${astral}']`) && astral < bmp) || "the order is the order of UTF-16 code units";
  });
  test("CNS-026.04: the location `$['a']` comes before the location `$['a']['b']`", () => before("$['a']", "$['a']['b']"));
  test("CNS-026: a name segment compares as the name that it gives, and not as its escaped text", () => {
    // The text of `a'` is `a\'`, and `\` (U+005C) is greater than `'` (U+0027) and less than `b`.
    return before("$['a']", "$['a\\'']") && before("$['a\\'']", "$['ab']") && before("$['\\u0041']", "$['B']") && compareLocations("$['\\u0041']", "$['A']") === 0;
  });
  test("CNS-026: the first segment that differs decides the order, and equal locations have no order", () =>
    before("$['a'][9]['z']", "$['b'][0]['a']") && compareLocations("$['a'][1]", "$['a'][1]") === 0 && before("$[0][1]", "$[0][1]['props']"));
  test("CNS-026: inLocationOrder sorts by location and is stable for equal locations", () => {
    const sorted = inLocationOrder(
      [
        { at: "$['a'][10]", n: 1 },
        { at: "$['a'][2]", n: 2 },
        { at: "$['a'][2]", n: 3 },
      ],
      (x) => x.at,
    );
    return JSON.stringify(sorted.map((x) => x.n)) === "[2,3,1]" || JSON.stringify(sorted);
  });
  test("CNS-023.02: a failure in the second item of a list has the location of the item in the list, then the rest of its location", () => {
    const list = [{ uuid: "a" }, { uuid: "b", props: [{ name: "bogus", value: "v" }] }];
    const got = evaluateManifest(entries, [list], { element: "mapping-collection-mappings" })
      .filter((f) => f.id === "oscal-metadata-prop-name-values")
      .map((f) => f.location);
    return JSON.stringify(got) === JSON.stringify(["$[0][1]['props'][0]['name']"]) || JSON.stringify(got);
  });
  test("STO-068: the element types of kind document hold context nodes",() => one("oscal-catalog-parts").context.elements["catalog-document"] !== undefined);

  // STO-012, STO-013: the checks against the reference evaluator
  const schemaFile = "schemas/1.2.3/oscal_complete_schema.json";
  const generated = generatedDocuments(model, schemaFile, (d, n) => gen.schemaHoldsFlag(d, n));
  const units = unitsOf(generated, []);
  const position = (e: Entry) => entries.indexOf(e);
  const alone = (e: Entry, edit: (copy: Entry) => void) => {
    const copy = JSON.parse(JSON.stringify(e)) as Entry;
    edit(copy);
    return { constraints: [selected[position(e)]], entries: [copy] };
  };
  const hash = one("oscal-check-hash-length-SHA2-3-256");
  const hashDoc = (value: string) => {
    const json = { catalog: { "back-matter": { resources: [{ rlinks: [{ hashes: [{ algorithm: "SHA-256", value }] }] }] } } };
    return unitsOf([{ name: "hash", json, tree: loadDoc(json, model.roots), nodes: allNodes(loadDoc(json, model.roots)) }], []);
  };
  test("STO-012: the generated documents conform to the schema and hold both forms of mappings", () =>
    generated.some((d) => JSON.stringify(d.json).includes('"mappings":{')) && generated.some((d) => JSON.stringify(d.json).includes('"mappings":[')));
  test("STO-012: the query check passes for the unchanged entry", () => {
    const { constraints, entries: es } = alone(hash, () => {});
    return checkQueries(constraints, es, units).length === 0;
  });
  test("STO-012.01: the query check fails for a context query that selects a node of another definition", () => {
    const { constraints, entries: es } = alone(hash, (c) => c.context.document.push("$..['rlinks'][*]"));
    return checkQueries(constraints, es, units).some((m) => m.includes("no context node")) || "the check passed";
  });
  test("STO-012: the query check fails for a flag query that misses the singleton form of mappings", () => {
    const flag = entries.find((e) => e.definition === "flag:status" && e.context.document.some((q) => q.includes("['mappings']['status']")))!;
    const both = alone(flag, () => {});
    const list = alone(flag, (c) => (c.context.document = c.context.document.filter((q) => q.includes("['mappings'][*]"))));
    return checkQueries(both.constraints, both.entries, units).length === 0 && checkQueries(list.constraints, list.entries, units).some((m) => m.includes("miss")) || "the check passed";
  });
  test("STO-013: the failure check passes for a valid hash and a wrong one", () => {
    const { constraints, entries: es } = alone(hash, () => {});
    return checkFailures(constraints, es, hashDoc("a".repeat(64))).length === 0 && checkFailures(constraints, es, hashDoc("a".repeat(63))).length === 0;
  });
  test("STO-013.01: the failure check fails for a pattern that rejects a valid value", () => {
    const { constraints, entries: es } = alone(hash, (c) => (c.pattern = "[0-9a-f]{63}"));
    return checkFailures(constraints, es, hashDoc("a".repeat(64))).length > 0 || "the check passed";
  });

  let failed = 0;
  for (const [name, fn] of cases) {
    let out: boolean | string;
    try {
      out = fn();
    } catch (error) {
      out = `threw ${(error as Error).stack}`;
    }
    const ok = out === true;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || out === false ? "" : `\n      ${out}`}`);
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "constraints.ts") {
  process.exit(process.argv.includes("--self-test") ? selfTest() : main(process.argv.includes("--write") ? "write" : "check"));
}
