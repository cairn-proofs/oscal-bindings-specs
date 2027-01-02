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
 * The departure ledger of the contract store (openspec/specs/contract-store, STO-092 to STO-106).
 *
 * A departure is a place where the contract gives a result that a tool that follows the NIST sources of OSCAL would
 * not give. `openspec/oscal-departures.yaml` is the only file where a person records one. This script:
 *
 * 1. Reads the ledger, checks it against `openspec/oscal-departures.schema.json`, and checks the rules that need the
 *    repository: a unique `id`, a vendored `oscal-release`, and the sources that the store holds (STO-092 to STO-099).
 * 2. Gives the generator of the constraint manifest the constraint items of the ledger (`constraintExclusions`).
 * 3. Checks the classification file `openspec/oscal-classification.yaml`: a value for each requirement of the
 *    requirement index, a `Source:` line for each requirement that OSCAL defines, a list `missing-source` that does
 *    not get longer, and open ledger entries that name only such requirements (STO-100 to STO-103).
 * 4. Generates the report `docs/oscal-departures.json` and `docs/oscal-departures.md` (STO-104, STO-105, STO-121).
 * 5. Writes the section "Departures from OSCAL" of the draft release notes (STO-106).
 *
 *   npm run departures:check       run each check, and compare the report files with the generator output
 *   npm run departures:write       write the two report files, when each check passes
 *   npm run departures:notes -- --out <file>   write the release notes section
 *   npm run departures:self-test   run the scenarios on in-memory inputs
 *
 * Each failure is one line on standard error that starts with the file and, for a ledger entry, its `id`. The base
 * ref of the identifier and ratchet checks is `SPEC_IDS_BASE`, or `HEAD` when it is not set.
 */
import fs from "node:fs";
import path from "node:path";

import { Ajv } from "ajv";
import GithubSlugger from "github-slugger";
import YAML from "yaml";

import { checkItems, identify, rows, type Exclusions, type Identity, type Row } from "./check-constraint-exclusions.js";
import { realGit as realReleaseGit, type Git as ReleaseGit } from "./check-releases.js";
import { realGit as realCoverageGit, type Git as CoverageGit } from "./coverage.js";
import { loadModel } from "./metaschema.js";
import { type Json, parsePointer } from "./names-lib.js";
import { CONDITIONAL, DEPARTURE_LEDGER, buildIndex } from "./requirements.js";
import {
  type Files,
  headingText,
  ID,
  LEDGER as SPEC_IDS,
  parseSpec,
  proseLines,
  readRepository,
  render,
  REQUIREMENT_ID,
  REQUIREMENT_MARKER,
  SCENARIO_MARKER,
  SPEC_PATH,
} from "@cairn-proofs/spec-ids";
import { parseVersion, precedence, type Version } from "./version-lib.js";

/** The hand-edited ledger. */
export const LEDGER_FILE = DEPARTURE_LEDGER;
/** The JSON Schema of the ledger. */
export const SCHEMA_FILE = "openspec/oscal-departures.schema.json";
/** The hand-edited classification of the requirements. It is not in the spec artifact (STO-100). */
export const CLASSIFICATION_FILE = "openspec/oscal-classification.yaml";
/** The generated report as data. The spec artifact holds it (STO-104). */
export const REPORT_JSON = "docs/oscal-departures.json";
/** The generated report for a reader. The spec artifact holds it (STO-104). */
export const REPORT_MD = "docs/oscal-departures.md";
/** The hand-written JSON Schema of the JSON report. The spec artifact holds it (STO-128). */
export const REPORT_SCHEMA = "docs/oscal-departures.schema.json";
/** The fixed prose of the Markdown report. It is in `scripts/` because it is tooling, not report data. */
export const TEMPLATE_FILE = "scripts/oscal-departures.template.md";
/** The version of the ledger and of the report JSON file. */
export const FORMAT = 1;
/** The kinds of an entry in the order of STO-093. The report orders its table by kind in this order. */
export const KINDS = ["fills-silence", "corrects-defect", "chooses-between-sources", "restricts", "omits"] as const;
/** The statuses of an entry. */
export const STATUSES = ["open", "resolved-upstream", "retired"] as const;
/** The top-level `description` of the JSON report (STO-104). It is one string without line feeds. */
export const REPORT_DESCRIPTION =
  "Departures from OSCAL of the contract for OSCAL data bindings. A departure is a place where the contract gives a result that a tool that follows the NIST sources of OSCAL would not give. Each entry holds the members of one entry of the departure ledger openspec/oscal-departures.yaml, a file of the contract store repository, and the capabilities of its requirements. docs/oscal-departures.schema.json is the JSON Schema of this file. docs/oscal-departures.md explains each member.";

/** A constraint of the manifest, by `id`, by `id` and `kind`, or by module, declaring definition and kind. */
export type ConstraintRef = string | { id: string; kind: string } | { module: string; definition: string; kind: string };

/** A source of an entry. Exactly one member is set. */
export type Source =
  | { constraint: ConstraintRef }
  | { schema: string }
  | { metaschema: { module: string; definition: string } }
  | { "nist-requirement": string }
  | { url: string };

/**
 * One item of the `constraints` block of an entry (STO-097): the effect of the departure on each constraint that it
 * identifies.
 */
export interface ConstraintItem {
  effect: "excluded" | "corrected" | "cannot-fail";
  id?: string;
  module?: string;
  definition?: string;
  kind?: string;
}

/** One departure. The members are those of `openspec/oscal-departures.schema.json`. */
export interface Entry {
  id: string;
  requirements: string[];
  kind: (typeof KINDS)[number];
  "oscal-release": string;
  "nist-source": Source[];
  follows: Source[];
  difference: string;
  reason: string;
  /** The URL of an upstream issue or discussion, or `none`. */
  upstream: string;
  /** The reason for `upstream: none`. Set only then. */
  "upstream-reason"?: string;
  status: (typeof STATUSES)[number];
  constraints?: ConstraintItem[];
}

/** The ledger file. */
export interface Ledger {
  format: 1;
  entries: Entry[];
}

const readText = (root: string, file: string): string | undefined => {
  const full = path.join(root, file);
  return fs.existsSync(full) ? fs.readFileSync(full, "utf8") : undefined;
};

// ---------------------------------------------------------------------------------------------------------------
// The ledger: parse, schema, and the rules that need the repository

/**
 * The failures of `data` against the JSON Schema of the ledger. Each message starts with the ledger file, and names the
 * entry by its `id` (STO-092), or by `entries/<n>` when the entry has no valid `id`. A message about an unknown member
 * names it. Messages that repeat are given once.
 */
export function checkLedgerSchema(schema: object, data: unknown): string[] {
  const validate = new Ajv({ allErrors: true, strict: false }).compile(schema);
  if (validate(data)) return [];
  const entries = (data as { entries?: unknown } | null)?.entries;
  const out = new Set<string>();
  for (const error of validate.errors ?? []) {
    const unknown = error.keyword === "additionalProperties" ? ` (${String(error.params.additionalProperty)})` : "";
    const message = `${error.message}${unknown}`;
    const m = /^\/entries\/(\d+)(.*)$/.exec(error.instancePath);
    if (m === null) {
      out.add(`${LEDGER_FILE}: ${error.instancePath || "/"} ${message}`);
      continue;
    }
    const id = Array.isArray(entries) ? (entries[Number(m[1])] as { id?: unknown } | null)?.id : undefined;
    const name = typeof id === "string" && /^D-[0-9]{3}$/.test(id) ? id : `entries/${m[1]}`;
    out.add(`${LEDGER_FILE}: ${name}: ${m[2] ? `${m[2]} ` : ""}${message}`);
  }
  return [...out];
}

/**
 * The failures of the generated report against `docs/oscal-departures.schema.json` (STO-128). `schema` is the parsed
 * schema, and `report` the report that the generator would write. The report is serialized before validation, so a
 * member whose value is `undefined` is absent, as it is in the file. Each failure starts with the report file and
 * names the entry by its `id`, the top level by its instance path, and an unknown member in parentheses. Repeated
 * messages are given once. An Ajv compilation failure and a schema title that does not end with `format <n>` give a
 * failure that names the schema file, where `<n>` is the `format` of the report.
 */
export function checkReportSchema(schema: object, report: Report): string[] {
  let validate: ReturnType<Ajv["compile"]>;
  try {
    validate = new Ajv({ allErrors: true, strict: false }).compile(schema);
  } catch (error) {
    return [`${REPORT_SCHEMA}: ${(error as Error).message}`];
  }
  const data = JSON.parse(reportJson(report)) as Report;
  const out = new Set<string>();
  const errors = validate(data) ? [] : validate.errors ?? [];
  for (const error of errors) {
    const unknownMember = error.keyword === "additionalProperties" ? ` (${String(error.params.additionalProperty)})` : "";
    const message = `${error.message}${unknownMember}`;
    const m = /^\/entries\/(\d+)(.*)$/.exec(error.instancePath);
    if (m === null) {
      out.add(`${REPORT_JSON}: ${error.instancePath || "/"} ${message}`);
      continue;
    }
    const id = data.entries[Number(m[1])]?.id;
    const name = typeof id === "string" && /^D-[0-9]{3}$/.test(id) ? id : `entries/${m[1]}`;
    out.add(`${REPORT_JSON}: ${name}: ${m[2] ? `${m[2]} ` : ""}${message}`);
  }
  const title = (schema as { title?: unknown }).title;
  const suffix = `format ${report.format}`;
  if (typeof title !== "string" || !title.endsWith(suffix)) {
    out.add(`${REPORT_SCHEMA}: the title does not end with "${suffix}"`);
  }
  return [...out];
}

/** The parts of the report schema that the format ratchet compares. Other keywords stay free to change. */
interface ReportSchemaShape {
  properties?: Record<string, { const?: unknown } | undefined>;
  required?: string[];
  definitions?: Record<string, ReportSchemaShape | undefined>;
}

/**
 * The failures of an incompatible report schema change against the schema at the base ref (STO-128). When
 * `properties.format.const` differs, every difference is allowed and the result is empty. When it is unchanged, a
 * property of the top level or of a definition of `base` that `current` lacks gives one failure, and each member that
 * `current` adds to a `required` list of the top level or of a definition gives one failure. A property removal gives
 * a message that starts `<definition>.<member> is gone`, and a new required member gives `<definition>: required
 * gains <member>`. The top level is named `properties`. `format stays <n>` uses the shared `const`.
 */
export function incompatibleSchemaChange(base: object, current: object): string[] {
  const b = base as ReportSchemaShape;
  const c = current as ReportSchemaShape;
  const baseFormat = b.properties?.format?.const;
  if (baseFormat !== c.properties?.format?.const) return [];
  const suffix = `and format stays ${String(baseFormat)}`;
  const failures: string[] = [];
  const compare = (label: string, baseNode: ReportSchemaShape, currentNode: ReportSchemaShape | undefined) => {
    for (const member of Object.keys(baseNode.properties ?? {})) {
      if (currentNode?.properties?.[member] === undefined) failures.push(`${REPORT_SCHEMA}: ${label}.${member} is gone ${suffix}`);
    }
    const baseRequired = new Set(baseNode.required ?? []);
    for (const member of currentNode?.required ?? []) {
      if (!baseRequired.has(member)) failures.push(`${REPORT_SCHEMA}: ${label}: required gains ${member} ${suffix}`);
    }
  };
  compare("properties", b, c);
  for (const [name, definition] of Object.entries(b.definitions ?? {})) {
    if (definition !== undefined) compare(name, definition, c.definitions?.[name]);
  }
  return failures;
}

/**
 * Parses the ledger text and checks it against the JSON Schema. A missing file, a YAML error (also a repeated key)
 * or a schema failure gives failures and no ledger.
 */
export function parseLedger(text: string | undefined, schema: object): { ledger?: Ledger; failures: string[] } {
  if (text === undefined) return { failures: [`${LEDGER_FILE} is missing`] };
  let data: unknown;
  try {
    data = YAML.parse(text);
  } catch (error) {
    return { failures: [`${LEDGER_FILE}: ${(error as Error).message}`] };
  }
  const failures = checkLedgerSchema(schema, data);
  return failures.length ? { failures } : { ledger: data as Ledger, failures };
}

/** What the rules outside the JSON Schema read from the repository. */
export interface Resolver {
  /** Whether `metaschema/<release>/` exists (STO-094). */
  vendored(release: string): boolean;
  /** The constraints of the release, as rows of the identity check of `check-constraint-exclusions.ts`. */
  constraints(release: string): Row[];
  /** The JSON Schema `schemas/<release>/oscal_complete_schema.json`. */
  schema(release: string): Json;
  /** The top-level definitions of the release, as module and `<kind>:<name>`. */
  definitions(release: string): Array<{ module: string; definition: string }>;
}

/** The resolver of the repository at `root`. It loads the metaschema of a release once. */
export function storeResolver(root = "."): Resolver {
  const models = new Map<string, ReturnType<typeof loadModel>>();
  const model = (release: string) => {
    let m = models.get(release);
    if (m === undefined) {
      m = loadModel(release, `${root}/metaschema/${release}`);
      models.set(release, m);
    }
    return m;
  };
  const schemas = new Map<string, Json>();
  return {
    vendored: (release) => fs.existsSync(`${root}/metaschema/${release}`),
    constraints: (release) => rows(model(release).constraints, release),
    schema: (release) => {
      let s = schemas.get(release);
      if (s === undefined) {
        s = JSON.parse(fs.readFileSync(`${root}/schemas/${release}/oscal_complete_schema.json`, "utf8")) as Json;
        schemas.set(release, s);
      }
      return s;
    },
    definitions: (release) =>
      model(release)
        .defs.filter((d) => !d.inline)
        .map((d) => ({ module: d.module, definition: `${d.kind}:${d.name}` })),
  };
}

/** Whether the JSON pointer reaches a value of any type in `root`, through own properties and array indexes. */
function pointsAtValue(root: Json, pointer: string): boolean {
  const tokens = parsePointer(pointer);
  if (tokens === undefined) return false;
  let node: unknown = root;
  for (const token of tokens) {
    if (typeof node !== "object" || node === null || !Object.hasOwn(node, token)) return false;
    if (Array.isArray(node) && !/^(0|[1-9]\d*)$/.test(token)) return false;
    node = (node as Record<string, unknown>)[token];
  }
  return true;
}

/** The form and the value of a source, for a message. */
function describeSource(source: Source): string {
  const [form, value] = Object.entries(source)[0] as [string, unknown];
  return `${form} ${JSON.stringify(value)}`;
}

/**
 * The failure of one source of the forms that the store holds (STO-099), or undefined. A `constraint`, a `schema` and
 * a `metaschema` source must identify exactly one thing in the release. A `nist-requirement` and a `url` source are
 * not resolved, because the store does not vendor what they name.
 */
export function resolveSource(source: Source, release: string, resolver: Resolver): string | undefined {
  let count: number;
  if ("constraint" in source) {
    const ref = source.constraint;
    const all = resolver.constraints(release);
    if (typeof ref === "string") count = identify({ id: ref }, all).length;
    else if ("module" in ref) count = identify(ref, all).length;
    else count = identify({ id: ref.id }, all).filter((c) => c.kind === ref.kind).length;
  } else if ("schema" in source) {
    count = pointsAtValue(resolver.schema(release), source.schema) ? 1 : 0;
  } else if ("metaschema" in source) {
    const want = source.metaschema;
    count = resolver.definitions(release).filter((d) => d.module === want.module && d.definition === want.definition).length;
  } else {
    return undefined;
  }
  return count === 1 ? undefined : `${describeSource(source)} identifies ${count} things, not 1`;
}

/**
 * The failures of the rules that the JSON Schema cannot state: an `id` that two entries share (STO-094), an
 * `oscal-release` that `metaschema/` does not hold (STO-094), and a source that the store holds and that does not
 * resolve (STO-099). Each message starts with the file and the `id` of the entry.
 */
export function checkEntries(ledger: Ledger, resolver: Resolver): string[] {
  const failures: string[] = [];
  const seen = new Set<string>();
  for (const entry of ledger.entries) {
    const fail = (message: string) => failures.push(`${LEDGER_FILE}: ${entry.id}: ${message}`);
    if (seen.has(entry.id)) fail("the id is used by more than one entry");
    seen.add(entry.id);
    const release = entry["oscal-release"];
    if (!resolver.vendored(release)) {
      fail(`oscal-release ${release} has no directory in metaschema/`);
      continue;
    }
    for (const list of ["nist-source", "follows"] as const) {
      entry[list].forEach((source, i) => {
        const failure = resolveSource(source, release, resolver);
        if (failure !== undefined) fail(`${list}[${i}] ${failure}`);
      });
    }
  }
  return failures;
}

// ---------------------------------------------------------------------------------------------------------------
// The constraint items of the ledger, for the generator of the constraint manifest

/** `manifest/<release>/constraint-exclusions.json` in format 2 (STO-097): only the `cannot-fail` items. */
export interface ExclusionList {
  format: 2;
  "oscal-release": string;
  "cannot-fail": Array<Identity & { reason: string }>;
}

/** The identity members of a constraint item, without the `effect`. */
const identityOf = (item: ConstraintItem): Identity => {
  const { effect: _effect, ...identity } = item;
  return identity;
};

/**
 * The constraint items that the generator reads (STO-097), as the `Exclusions` value that `Generator.select()` uses.
 *
 * `excluded` and `corrected` hold the items of each `open` entry of `release`, in ledger order, and each item gets
 * the `upstream` of its entry as `issue`. `cannot-fail` holds the items of those entries, each with the `reason` of
 * its entry, and then the items of `list`. Each item of an entry gets the `id` of the entry as `departure` (STO-111),
 * and an item of `list` gets none. An entry with another status has no effect (STO-009.03).
 */
export function exclusionsFrom(ledger: Ledger, list: ExclusionList, release: string): Exclusions {
  const out: Exclusions = { excluded: [], corrected: [], "cannot-fail": [] };
  for (const entry of ledger.entries) {
    if (entry.status !== "open" || entry["oscal-release"] !== release) continue;
    for (const item of entry.constraints ?? []) {
      if (item.effect === "cannot-fail") out["cannot-fail"].push({ ...identityOf(item), reason: entry.reason, departure: entry.id });
      else out[item.effect].push({ ...identityOf(item), issue: entry.upstream, departure: entry.id });
    }
  }
  out["cannot-fail"].push(...list["cannot-fail"]);
  return out;
}

/**
 * The ledger of the repository at `root`. It throws an `Error` that holds each failure when the ledger is missing,
 * is not valid YAML, or does not conform to its JSON Schema.
 */
export function readLedger(root = "."): Ledger {
  const schema = JSON.parse(fs.readFileSync(path.join(root, SCHEMA_FILE), "utf8")) as object;
  const { ledger, failures } = parseLedger(readText(root, LEDGER_FILE), schema);
  if (ledger === undefined) throw new Error(failures.join("\n"));
  return ledger;
}

/**
 * The constraint items of `release` in the repository at `root`: the ledger and the exclusion list, merged by
 * `exclusionsFrom`. It throws an `Error` when `readLedger` does, or when the exclusion list is missing. It does not
 * resolve the items: `checkItems` does.
 */
export function constraintExclusions(release: string, root = "."): Exclusions {
  const list = JSON.parse(fs.readFileSync(`${root}/manifest/${release}/constraint-exclusions.json`, "utf8")) as ExclusionList;
  return exclusionsFrom(readLedger(root), list, release);
}

// ---------------------------------------------------------------------------------------------------------------
// The identifier check and the ratchet: the ledger and the classification against the base ref

/** The files that the base-ref checks read at the base ref. */
export interface BaseTexts {
  ref: string;
  /** Set when the ref does not resolve. */
  failure?: string;
  ledger?: string;
  classification?: string;
  reportSchema?: string;
}

/**
 * Reads the ledger, the classification file and the report schema at `ref` with `resolves` and `show` of the
 * `realGit` of `scripts/coverage.ts`. A ref that does not resolve is a failure. A ref without a file gives no text
 * for it.
 */
export function readBaseTexts(g: CoverageGit, ref: string): BaseTexts {
  if (!g.resolves(ref)) {
    return {
      ref,
      failure: `[base] SPEC_IDS_BASE "${ref}" does not name a commit, so the ledger and the list missing-source cannot be compared with it.`,
    };
  }
  return {
    ref,
    ledger: g.show(ref, LEDGER_FILE),
    classification: g.show(ref, CLASSIFICATION_FILE),
    reportSchema: g.show(ref, REPORT_SCHEMA),
  };
}

/** True for a non-null, non-array object. */
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

const ENTRY_ID = /^D-[0-9]{3}$/;

/**
 * The structural check of a base ledger that needs no JSON Schema. It checks the top-level members and the `id` of
 * each entry, which the identifier check needs. A base file that is not a ledger gets a failure instead of a crash.
 */
function checkBaseLedgerShape(data: unknown): string | undefined {
  if (!isRecord(data)) return "the ledger is not a mapping";
  if (data.format !== FORMAT) return `format is not ${FORMAT}`;
  if (!Array.isArray(data.entries)) return "entries is not a sequence";
  const seen = new Set<string>();
  for (const [i, entry] of data.entries.entries()) {
    if (!isRecord(entry)) return `entries[${i}] is not a mapping`;
    if (typeof entry.id !== "string" || !ENTRY_ID.test(entry.id)) return `entries[${i}] has no valid id`;
    if (seen.has(entry.id)) return `entries[${i}] repeats the id ${entry.id}`;
    seen.add(entry.id);
  }
  return undefined;
}

/** The members of a base entry that the release notes compare (STO-106). */
function checkNotesEntryFields(entries: unknown[]): string | undefined {
  for (const [i, value] of entries.entries()) {
    const entry = value as Record<string, unknown>;
    for (const member of ["status", "difference", "reason", "upstream"] as const) {
      if (typeof entry[member] !== "string") return `entries[${i}].${member} is not a string`;
    }
  }
  return undefined;
}

/**
 * Parses a base ledger and checks only what its reader needs: the shape and the `id` of each entry, and with `notes`
 * the members that the release notes compare. The current JSON Schema does not apply, because nobody can change the
 * ledger of an old commit to meet a new rule. Each failure names `file`.
 */
function parseBaseLedger(text: string, file: string, notes = false): { ledger?: Ledger; failures: string[] } {
  let data: unknown;
  try {
    data = YAML.parse(text);
  } catch (error) {
    return { failures: [`${file} is not valid YAML: ${(error as Error).message}`] };
  }
  const shapeFailure = checkBaseLedgerShape(data);
  if (shapeFailure !== undefined) return { failures: [`${file} is not a valid ledger: ${shapeFailure}`] };
  const entries = (data as { entries: unknown[] }).entries;
  const notesFailure = notes ? checkNotesEntryFields(entries) : undefined;
  if (notesFailure !== undefined) return { failures: [`${file} is not a valid ledger: ${notesFailure}`] };
  return { ledger: data as Ledger, failures: [] };
}

/**
 * The failures of the identifier check (STO-096): an `id` that the ledger at the base ref holds and the ledger does
 * not hold. A base ref without a ledger passes. A change of status passes. A malformed base ledger fails.
 */
export function checkIdentifiers(baseText: string | undefined, ledger: Ledger): string[] {
  if (baseText === undefined) return [];
  const base = parseBaseLedger(baseText, `${LEDGER_FILE} at the base ref`);
  if (base.ledger === undefined) return base.failures;
  const now = new Set(ledger.entries.map((e) => e.id));
  return base.ledger.entries
    .map((e) => e.id)
    .filter((id) => !now.has(id))
    .map((id) => `${LEDGER_FILE}: ${id} is in the ledger at the base ref and is not in the ledger`);
}

// ---------------------------------------------------------------------------------------------------------------
// The classification of the requirements

/** The content of `openspec/oscal-classification.yaml` (STO-100, STO-101). */
export interface Classification {
  /** Each requirement identifier with `true` (OSCAL defines the behavior) or `false`. */
  classification: Record<string, boolean>;
  /** The requirements that have no Source line yet, in identifier order. */
  "missing-source": string[];
}

/** Prefix in code-point order, then number, as `scripts/requirements.ts` orders the index. */
function compareIds(a: string, b: string): number {
  const [, pa, na] = ID.exec(a)!;
  const [, pb, nb] = ID.exec(b)!;
  if (pa !== pb) return pa < pb ? -1 : 1;
  return Number(na) - Number(nb);
}

/** Entries in identifier order. */
const compareEntryIds = (a: { id: string }, b: { id: string }): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * Parses the classification file. A missing file, a YAML error (also a repeated key), a member of another type, an
 * identifier that is not well formed, a value that is not a boolean, or a list that is not unique and in identifier
 * order gives failures and no value.
 */
export function parseClassification(text: string | undefined): { value?: Classification; failures: string[] } {
  if (text === undefined) return { failures: [`${CLASSIFICATION_FILE} is missing`] };
  let data: unknown;
  try {
    data = YAML.parse(text);
  } catch (error) {
    return { failures: [`${CLASSIFICATION_FILE}: ${(error as Error).message}`] };
  }
  const failures: string[] = [];
  const fail = (message: string) => failures.push(`${CLASSIFICATION_FILE}: ${message}`);
  const record = data as { classification?: unknown; "missing-source"?: unknown } | null;
  const map = record?.classification;
  const list = record?.["missing-source"];
  if (typeof map !== "object" || map === null || Array.isArray(map)) fail("classification is not a mapping");
  if (!Array.isArray(list)) fail("missing-source is not a sequence");
  if (failures.length) return { failures };
  for (const [id, value] of Object.entries(map as Record<string, unknown>)) {
    if (!ID.test(id) || id.includes(".")) fail(`${id} is not a requirement identifier`);
    else if (typeof value !== "boolean") fail(`${id} has a value that is not true or false`);
  }
  const ids = list as unknown[];
  ids.forEach((id, i) => {
    const previous = ids[i - 1];
    if (typeof id !== "string" || !ID.test(id)) fail(`missing-source[${i}] is not a requirement identifier`);
    else if (typeof previous === "string" && ID.test(previous) && compareIds(previous, id) >= 0) {
      fail(`missing-source: ${id} is not above ${previous}, so the list is not unique and in identifier order`);
    }
  });
  return failures.length ? { failures } : { value: data as Classification, failures };
}

/**
 * The requirements of the main specs in `files` that have a Source line (STO-101): a line that matches `^Source: \S`
 * after the heading of the requirement and before its first scenario. The set holds rendered identifiers, such as
 * `PRS-017`.
 */
export function sourcedRequirements(files: Files): Set<string> {
  const sourced = new Set<string>();
  for (const file of Object.keys(files).filter((f) => SPEC_PATH.test(f))) {
    let current: string | undefined;
    for (const [, line] of proseLines(files[file])) {
      const req = headingText(line, REQUIREMENT_MARKER);
      if (req !== undefined) {
        const m = REQUIREMENT_ID.exec(req);
        current = m ? render(`${m[1] ?? m[3]}-${Number(m[2] ?? m[4])}`) : undefined;
      } else if (line.startsWith(SCENARIO_MARKER)) {
        current = undefined;
      } else if (current !== undefined && /^Source: \S/.test(line)) {
        sourced.add(current);
      }
    }
  }
  return sourced;
}

/** What the classification checks compare. */
export interface ClassificationInputs {
  /** The identifiers of the requirement index. */
  requirements: string[];
  /** The requirements with a Source line. */
  sourced: Set<string>;
  value: Classification;
  /** The list `missing-source` at the base ref, or undefined when the base ref has no classification file. */
  baseMissing?: string[];
}

/**
 * The failures of STO-100 (a value for each requirement of the index, and no other identifier), STO-101 (a Source
 * line or a place on `missing-source` for each `true` requirement, and no other name on the list) and STO-102 (no
 * name on `missing-source` that the base list lacks).
 */
export function checkClassification(inputs: ClassificationInputs): string[] {
  const failures: string[] = [];
  const fail = (message: string) => failures.push(`${CLASSIFICATION_FILE}: ${message}`);
  const index = new Set(inputs.requirements);
  const { classification } = inputs.value;
  const missing = new Set(inputs.value["missing-source"]);
  for (const id of inputs.requirements) if (!Object.hasOwn(classification, id)) fail(`${id} has no value in classification`);
  for (const id of Object.keys(classification)) if (!index.has(id)) fail(`${id} is in classification and is not in the requirement index`);
  for (const id of inputs.requirements) {
    if (classification[id] === true && !inputs.sourced.has(id) && !missing.has(id)) {
      fail(`${id} has the value true and no Source line, and is not on missing-source`);
    }
  }
  for (const id of missing) {
    if (!index.has(id)) fail(`missing-source: ${id} is not in the requirement index`);
    else if (classification[id] === false) fail(`missing-source: ${id} has the value false`);
    else if (inputs.sourced.has(id)) fail(`missing-source: ${id} has a Source line`);
  }
  if (inputs.baseMissing !== undefined) {
    const base = new Set(inputs.baseMissing);
    for (const id of missing) if (!base.has(id)) fail(`missing-source: ${id} is not on the list at the base ref`);
  }
  return failures;
}

/**
 * The failures of STO-103: an `open` entry names a requirement that the index does not hold, or one with the value
 * `false`. An entry with another status can name a removed requirement. A requirement with no value fails the check of STO-100 instead.
 */
export function checkEntryRequirements(ledger: Ledger, requirements: string[], classification: Classification): string[] {
  const index = new Set(requirements);
  const failures: string[] = [];
  for (const entry of ledger.entries.filter((e) => e.status === "open")) {
    for (const id of entry.requirements) {
      if (!index.has(id)) failures.push(`${LEDGER_FILE}: ${entry.id}: ${id} is not in the requirement index`);
      else if (classification.classification[id] === false) failures.push(`${LEDGER_FILE}: ${entry.id}: ${id} has the value false in the classification`);
    }
  }
  return failures;
}

// ---------------------------------------------------------------------------------------------------------------
// The report

/** Where a requirement is: its capability and the link to it, relative to `docs/`. */
export interface RequirementInfo {
  capability: string;
  /** The path of the spec file from `docs/`, and the anchor of the requirement heading. */
  link: string;
}

/** An entry of `docs/oscal-departures.json`: the members of the ledger entry, and the capabilities of its requirements. */
export type ReportEntry = Entry & { capabilities: string[] };

/** `docs/oscal-departures.json`. */
export interface Report {
  format: 1;
  /** What the file holds, and the Markdown report that explains each member (STO-104). */
  description: string;
  entries: ReportEntry[];
}

/**
 * The link of each requirement heading of each main spec (STO-105, STO-121), relative to `docs/`. The anchor is the
 * `github-slugger` anchor of the heading `Requirement: <identifier> <title>` in the main spec of the capability. A
 * requirement of a capability that the contract store runs is in the map, unlike in `requirementInfo`.
 */
export function requirementLinks(files: Files): Map<string, string> {
  const links = new Map<string, string>();
  for (const file of Object.keys(files).filter((f) => SPEC_PATH.test(f))) {
    const slugger = new GithubSlugger();
    for (const heading of parseSpec(file, files[file]).headings) {
      const slug = slugger.slug(`Requirement: ${heading.text}`.replace(/`/g, ""));
      if (heading.kind === "requirement" && heading.id !== undefined) links.set(render(heading.id), `../${file}#${slug}`);
    }
  }
  return links;
}

/**
 * The requirements of the index with their capability and link (STO-105). The link comes from `requirementLinks`. The
 * requirements are those of the requirement index, so a requirement of a capability that the contract store runs is
 * not in the map.
 */
export function requirementInfo(files: Files): Map<string, RequirementInfo> {
  const built = buildIndex(files);
  const out = new Map<string, RequirementInfo>();
  if (built.output === undefined) return out;
  const index = JSON.parse(built.output) as { requirements: Array<{ id: string; capability: string }> };
  const links = requirementLinks(files);
  for (const { id, capability } of index.requirements) {
    out.set(id, { capability, link: links.get(id) ?? `../openspec/specs/${capability}/spec.md` });
  }
  return out;
}

/** One item of the list of a definition requirement: a name and its text. */
export interface Definition {
  name: string;
  text: string;
}

/** The definitions of the kinds and the statuses that the lists of STO-093 and STO-096 hold. */
export interface Definitions {
  kinds: Definition[];
  statuses: Definition[];
}

const CONTRACT_STORE_SPEC = "openspec/specs/contract-store/spec.md";

/**
 * The list of one requirement of `openspec/specs/contract-store/spec.md`, from its heading to its first scenario.
 * Each item starts with `N. \`<name>\`: <text>`, and a line indented by three spaces continues the text of the item
 * above it. Returns `undefined` when the requirement heading is absent.
 */
function definitionList(text: string, id: string): Definition[] | undefined {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`### Requirement: ${id} `));
  if (start < 0) return undefined;
  let end = lines.findIndex((line, i) => i > start && line.startsWith("#### Scenario"));
  if (end < 0) end = lines.length;
  const items: Definition[] = [];
  for (const line of lines.slice(start + 1, end)) {
    const item = /^\d+\. `([^`]+)`: (.*)$/.exec(line);
    if (item !== null) items.push({ name: item[1], text: item[2] });
    else if (items.length > 0 && line.startsWith("   ")) items[items.length - 1].text += ` ${line.slice(3)}`;
  }
  return items;
}

/**
 * The definitions of the kinds and statuses from the lists of STO-093 and STO-096 in the main spec. When `schema` is
 * given, the names must equal the `kind` and `status` enums of the ledger schema in the same order, because the
 * introduction, the summary tables and the schema then agree. A missing spec file or requirement block fails. The
 * value is present only when both lists exist.
 */
export function readDefinitions(files: Files, schema?: object): { value?: Definitions; failures: string[] } {
  const text = files[CONTRACT_STORE_SPEC];
  if (text === undefined) {
    return { failures: [`${CONTRACT_STORE_SPEC}: STO-093 is missing.`, `${CONTRACT_STORE_SPEC}: STO-096 is missing.`] };
  }
  const kinds = definitionList(text, "STO-093");
  const statuses = definitionList(text, "STO-096");
  const failures: string[] = [];
  if (kinds === undefined) failures.push(`${CONTRACT_STORE_SPEC}: STO-093 is missing.`);
  if (statuses === undefined) failures.push(`${CONTRACT_STORE_SPEC}: STO-096 is missing.`);
  if (kinds === undefined || statuses === undefined) return { failures };
  if (schema !== undefined) {
    const properties = (schema as { definitions?: { entry?: { properties?: Record<string, { enum?: unknown }> } } }).definitions?.entry?.properties;
    const enumOf = (key: string): string[] => {
      const value = properties?.[key]?.enum;
      return Array.isArray(value) && value.every((item) => typeof item === "string") ? value : [];
    };
    const kindEnum = enumOf("kind");
    const statusEnum = enumOf("status");
    const kindNames = kinds.map((item) => item.name);
    const statusNames = statuses.map((item) => item.name);
    if (JSON.stringify(kindNames) !== JSON.stringify(kindEnum)) {
      failures.push(`${CONTRACT_STORE_SPEC}: STO-093 lists ${kindNames.join(", ")}, and the ledger schema has the kinds ${kindEnum.join(", ")}.`);
    }
    if (JSON.stringify(statusNames) !== JSON.stringify(statusEnum)) {
      failures.push(`${CONTRACT_STORE_SPEC}: STO-096 lists ${statusNames.join(", ")}, and the ledger schema has the statuses ${statusEnum.join(", ")}.`);
    }
  }
  return { value: { kinds, statuses }, failures };
}

/** The `ReportEntry` of an entry: the members of the ledger in the order of the table of the design, and the capabilities. */
function reportEntry(entry: Entry, info: Map<string, RequirementInfo>): ReportEntry {
  const requirements = [...entry.requirements].sort(compareIds);
  const capabilities = [...new Set(requirements.map((id) => info.get(id)?.capability).filter((c) => c !== undefined))];
  return {
    id: entry.id,
    requirements: entry.requirements,
    kind: entry.kind,
    "oscal-release": entry["oscal-release"],
    "nist-source": entry["nist-source"],
    follows: entry.follows,
    difference: entry.difference,
    reason: entry.reason,
    upstream: entry.upstream,
    ...(entry["upstream-reason"] === undefined ? {} : { "upstream-reason": entry["upstream-reason"] }),
    status: entry.status,
    ...(entry.constraints === undefined ? {} : { constraints: entry.constraints }),
    capabilities,
  };
}

/** The report of the ledger: each entry in `id` order, and no other entry (STO-104). */
export function buildReport(ledger: Ledger, info: Map<string, RequirementInfo>): Report {
  const entries = [...ledger.entries].sort(compareEntryIds).map((e) => reportEntry(e, info));
  return { format: FORMAT, description: REPORT_DESCRIPTION, entries };
}

/** The text of the JSON report file: two-space indentation and a final line feed, as `requirements.ts` writes the index. */
export const reportJson = (report: Report): string => `${JSON.stringify(report, null, 2)}\n`;

/** The anchor of the section `### <id>`. */
const entryLink = (id: string) => `[${id}](#${id.toLowerCase()})`;

/** A source for a report line. */
function sourceText(source: Source): string {
  if ("constraint" in source) {
    const ref = source.constraint;
    if (typeof ref === "string") return `constraint \`${ref}\``;
    if ("module" in ref) return `constraint \`${ref.definition}\` of \`${ref.module}\`, kind \`${ref.kind}\``;
    return `constraint \`${ref.id}\`, kind \`${ref.kind}\``;
  }
  if ("schema" in source) return `JSON Schema pointer \`${source.schema}\``;
  if ("metaschema" in source) return `Metaschema definition \`${source.metaschema.definition}\` of \`${source.metaschema.module}\``;
  if ("nist-requirement" in source) return `NIST requirement \`${source["nist-requirement"]}\``;
  return `<${source.url}>`;
}

/** The identity of a constraint item for a report line. An item with an `id` and a `kind` names both (STO-090). */
function itemText(item: ConstraintItem): string {
  const what =
    item.id === undefined ? `\`${item.definition}\` of \`${item.module}\`, kind \`${item.kind}\`` : `\`${item.id}\`${item.kind === undefined ? "" : `, kind \`${item.kind}\``}`;
  return `${item.effect}: ${what}`;
}

/** The sources of a list, joined for one line. */
const sourcesText = (sources: Source[]) => sources.map(sourceText).join("; ");

/** The block placeholders of the Markdown template (D2). Each occurs exactly once. */
const BLOCK_NAMES = ["kinds", "statuses", "kind-counts", "status-counts", "by-kind", "by-requirement", "by-capability", "open-entries", "other-entries"] as const;
type BlockName = (typeof BLOCK_NAMES)[number];
const isBlockName = (name: string): name is BlockName => (BLOCK_NAMES as readonly string[]).includes(name);

/** A placeholder of the template. The inserted text is never scanned again. */
const PLACEHOLDER = /\{\{([^{}]+)\}\}/g;
/** A line that holds only a placeholder, with its indentation. */
const BLOCK_LINE = /^( *)\{\{([^{}]+)\}\} *$/;
/** The form of a requirement identifier placeholder, such as `STO-092`. */
const REQUIREMENT_PLACEHOLDER = /^[A-Z]{2,5}-\d{3}$/;

/** The data that the template fill needs: the template text, the definitions of STO-093 and STO-096, and the links. */
export interface MarkdownInputs {
  /** The template, or `undefined` when `TEMPLATE_FILE` does not exist. */
  template: string | undefined;
  definitions: Definitions;
  /** The link of each requirement heading of the main specs, relative to `docs/`. */
  links: Map<string, string>;
}

/** The result of the template fill: the Markdown, or one failure for each template error. */
export interface MarkdownResult {
  markdown?: string;
  failures: string[];
}

/**
 * The Markdown report from the entries of the JSON report (STO-105, STO-121). The fixed prose comes from the template
 * `inputs.template`, and the generator fills its block and inline placeholders. A block placeholder stands alone on
 * its line, after zero or more spaces; the generator puts those spaces before each nonempty line of the block. An
 * empty block removes its line and the blank line after it. An inline placeholder is `upstream-none` or a requirement
 * identifier, which becomes a link from `inputs.links`. The fill is one pass: text inserted from the ledger is not
 * scanned for placeholders, and a `$` in it stays literal.
 *
 * A missing template, an unknown placeholder, a block that occurs zero or more than once, a block with other text on
 * its line, and a requirement identifier that no main spec holds each give a failure that starts with `TEMPLATE_FILE`.
 * A failure leaves `markdown` unset.
 */
export function reportMarkdown(report: Report, info: Map<string, RequirementInfo>, inputs: MarkdownInputs): MarkdownResult {
  if (inputs.template === undefined) return { failures: [`${TEMPLATE_FILE} is missing`] };
  const lines = inputs.template.split(/\r?\n/);
  const failures: string[] = [];
  const occurrences = new Map<BlockName, number>();

  lines.forEach((line, index) => {
    const alone = BLOCK_LINE.exec(line);
    for (const match of line.matchAll(PLACEHOLDER)) {
      const name = match[1];
      if (isBlockName(name)) {
        occurrences.set(name, (occurrences.get(name) ?? 0) + 1);
        if (alone === null || alone[2] !== name) {
          failures.push(`${TEMPLATE_FILE}:${index + 1}: the block placeholder \`${name}\` has other text on its line.`);
        }
        continue;
      }
      if (name === "upstream-none") continue;
      if (REQUIREMENT_PLACEHOLDER.test(name)) {
        if (!inputs.links.has(name)) {
          failures.push(`${TEMPLATE_FILE}:${index + 1}: the requirement \`${name}\` has no main spec.`);
        }
        continue;
      }
      failures.push(`${TEMPLATE_FILE}:${index + 1}: unknown placeholder \`${name}\`.`);
    }
  });
  for (const name of BLOCK_NAMES) {
    const count = occurrences.get(name) ?? 0;
    if (count !== 1) failures.push(`${TEMPLATE_FILE}: the block \`${name}\` occurs ${count} times.`);
  }
  if (failures.length > 0) return { failures };

  const entries = report.entries;
  const reqLink = (id: string) => {
    const target = info.get(id);
    return target === undefined ? id : `[${id}](${target.link})`;
  };
  const sectionLinks = (list: ReportEntry[]) => list.map((e) => entryLink(e.id)).join(", ");
  const definitionText = (list: Definition[], name: string) => list.find((item) => item.name === name)?.text ?? "";
  const body = (e: ReportEntry): string[] => {
    const items: string[] = [
      `Kind: \`${e.kind}\`.`,
      `Status: \`${e.status}\`.`,
      `OSCAL release: ${e["oscal-release"]}.`,
      `Requirements: ${e.requirements.map(reqLink).join(", ")}.`,
    ];
    if (e.kind === "chooses-between-sources") {
      items.push(`The contract follows ${sourcesText(e.follows)}. A tool that follows ${sourcesText(e["nist-source"])} gets another result.`);
    } else {
      items.push(`NIST sources: ${sourcesText(e["nist-source"])}.`);
      if (e.follows.length) items.push(`The contract follows: ${sourcesText(e.follows)}.`);
    }
    items.push(e.upstream === "none" ? `Upstream: none. ${e["upstream-reason"]}` : `Upstream: <${e.upstream}>.`);
    if (e.constraints !== undefined) items.push(`Constraint items: ${e.constraints.map(itemText).join("; ")}.`);
    items.push(`Difference: ${e.difference}`, `Reason: ${e.reason}`);
    return [`### ${e.id}`, "", ...items.map((text, i) => `${i + 1}. ${text}`)];
  };
  const bodies = (list: ReportEntry[]) => list.flatMap((e, i) => (i === 0 ? body(e) : ["", ...body(e)]));

  const groupBy = (keys: (entry: ReportEntry) => string[]): Map<string, ReportEntry[]> => {
    const groups = new Map<string, ReportEntry[]>();
    for (const entry of entries) {
      for (const key of keys(entry)) {
        const list = groups.get(key) ?? [];
        list.push(entry);
        groups.set(key, list);
      }
    }
    return groups;
  };
  const byRequirement = groupBy((entry) => entry.requirements);
  const byCapability = groupBy((entry) => entry.capabilities);

  // The blocks hold the data of the report. Each has no blank line at its start or at its end.
  const blocks: Record<BlockName, string[]> = {
    kinds: KINDS.map((kind, i) => `${i + 1}. \`${kind}\`: ${definitionText(inputs.definitions.kinds, kind)}`),
    statuses: STATUSES.map((status, i) => `${i + 1}. \`${status}\`: ${definitionText(inputs.definitions.statuses, status)}`),
    "kind-counts": [
      "| Kind | Entries |",
      "|---|---|",
      ...KINDS.map((kind) => `| \`${kind}\` | ${entries.filter((e) => e.kind === kind).length} |`),
    ],
    "status-counts": [
      "| Status | Entries |",
      "|---|---|",
      ...STATUSES.map((status) => `| \`${status}\` | ${entries.filter((e) => e.status === status).length} |`),
    ],
    "by-kind": [
      "| Kind | Entry | Status | Requirements |",
      "|---|---|---|---|",
      ...KINDS.flatMap((kind) => entries.filter((e) => e.kind === kind).map((e) => `| \`${kind}\` | ${entryLink(e.id)} | \`${e.status}\` | ${e.requirements.map(reqLink).join(", ")} |`)),
    ],
    "by-requirement": [
      "| Requirement | Entries |",
      "|---|---|",
      ...[...byRequirement.keys()].sort(compareIds).map((id) => `| ${reqLink(id)} | ${sectionLinks(byRequirement.get(id)!)} |`),
    ],
    "by-capability": [
      "| Capability | Entries |",
      "|---|---|",
      ...[...byCapability.keys()].sort().map((c) => `| \`${c}\` | ${sectionLinks(byCapability.get(c)!)} |`),
    ],
    "open-entries": bodies(entries.filter((e) => e.status === "open")),
    "other-entries": bodies(entries.filter((e) => e.status !== "open")),
  };

  const upstreamNone = entries.filter((e) => e.upstream === "none").length;
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const block = BLOCK_LINE.exec(line);
    if (block !== null && isBlockName(block[2])) {
      const content = blocks[block[2]];
      if (content.length === 0) {
        // Remove the placeholder line and the blank line after it, so the section heading keeps one blank line.
        if (i + 1 < lines.length && lines[i + 1].trim() === "") i++;
        continue;
      }
      for (const blockLine of content) out.push(blockLine === "" ? "" : `${block[1]}${blockLine}`);
      continue;
    }
    out.push(
      line.replace(PLACEHOLDER, (_match, name: string) =>
        name === "upstream-none" ? String(upstreamNone) : `[${name}](${inputs.links.get(name)})`,
      ),
    );
  }
  return { markdown: `${out.join("\n").replace(/\n+$/, "")}\n`, failures: [] };
}

/**
 * The failures of the comparison of the committed report files with the generator output (STO-104). A missing or
 * different file fails, names the file, and says to run `npm run departures:write`.
 */
export function compareReport(committed: Record<string, string | undefined>, generated: Record<string, string>): string[] {
  const failures: string[] = [];
  for (const file of Object.keys(generated)) {
    if (committed[file] === undefined) failures.push(`${file} does not exist. Run \`npm run departures:write\`.`);
    else if (committed[file] !== generated[file]) failures.push(`${file} differs from the generator output. Run \`npm run departures:write\` and commit it.`);
  }
  return failures;
}

// ---------------------------------------------------------------------------------------------------------------
// The release notes section

/**
 * The base tag of the release notes (STO-106): the release tag on the main branch with the highest precedence below
 * `version`. It throws an `Error` when the clone is shallow, because a shallow clone can lack the tags.
 */
export function baseTag(git: ReleaseGit, version: Version): Version | undefined {
  if (git.isShallow()) throw new Error("the clone is shallow, so the release tags cannot be read");
  return git
    .tags()
    .map((tag) => (tag.startsWith("v") ? parseVersion(tag.slice(1)) : undefined))
    .filter((v): v is Version => v !== undefined && precedence(v, version) < 0 && git.onMain(`v${v.text}`))
    .sort((a, b) => precedence(b, a))[0];
}

/**
 * The text of the section "Departures from OSCAL" (STO-106): each entry of `ledger` that is new against `base`, has
 * another `status`, or has another `difference`, `reason` or `upstream`. `tag` is the base tag, or undefined when
 * there is none. `base` is undefined when the tag has no ledger, so each entry is new.
 */
export function releaseNotes(ledger: Ledger, base: Ledger | undefined, tag: string | undefined): string {
  const lines = ["## Departures from OSCAL", ""];
  if (tag === undefined) lines.push("No earlier release exists.", "");
  else if (base === undefined) lines.push(`The release \`${tag}\` has no ledger, so each departure is new.`, "");
  else lines.push(`Compared with the ledger at the release \`${tag}\`.`, "");
  const before = new Map((base?.entries ?? []).map((e) => [e.id, e]));
  const items: string[] = [];
  for (const entry of [...ledger.entries].sort(compareEntryIds)) {
    const old = before.get(entry.id);
    if (old === undefined) {
      items.push(`\`${entry.id}\` is new (${entry.kind}, ${entry.requirements.join(", ")}).`);
      continue;
    }
    const changes: string[] = [];
    if (old.status !== entry.status) changes.push(`The status changed from \`${old.status}\` to \`${entry.status}\`.`);
    if (old.difference !== entry.difference) changes.push("The difference changed.");
    if (old.reason !== entry.reason) changes.push("The reason changed.");
    if (old.upstream !== entry.upstream) changes.push("The upstream changed.");
    if (changes.length) items.push(`\`${entry.id}\`:\n${changes.map((c, i) => `${i + 1}. ${c}`).join("\n")}`);
  }
  if (items.length === 0) lines.push("No departure changed.");
  else {
    // A nested line starts at the content column of its item, which moves right from the 10th item on.
    lines.push(
      ...items.map((item, i) => {
        const marker = `${i + 1}. `;
        return `${marker}${item.replace(/\n/g, `\n${" ".repeat(marker.length)}`)}`;
      }),
    );
  }
  return `${lines.join("\n")}\n`;
}

/**
 * The notes section of the repository at `root` against the tags of `git`. It reads `VERSION`, and the ledger at the
 * base tag. It throws an `Error` when `VERSION` is not a version, the clone is shallow, git fails, or the ledger at the
 * tag is not valid.
 */
export function notesFor(git: ReleaseGit, versionText: string, ledger: Ledger): string {
  const version = parseVersion(versionText);
  if (version === undefined) throw new Error(`VERSION "${versionText.trim()}" is not a version`);
  const tag = baseTag(git, version);
  if (tag === undefined) return releaseNotes(ledger, undefined, undefined);
  const tagName = `v${tag.text}`;
  const text = git.show(tagName, LEDGER_FILE)?.toString("utf8");
  if (text === undefined) return releaseNotes(ledger, undefined, tagName);
  const base = parseBaseLedger(text, `${LEDGER_FILE} at ${tagName}`, true);
  if (base.ledger === undefined) throw new Error(base.failures.join("\n"));
  return releaseNotes(ledger, base.ledger, tagName);
}

// ---------------------------------------------------------------------------------------------------------------
// The command

/** The inputs that the checks read from the repository at `root`. */
interface Repository {
  /** The ledger schema, which also holds the names of the kinds and the statuses. */
  schema: object;
  ledger?: Ledger;
  failures: string[];
  files: Files;
}

/** Reads the ledger schema, the ledger and the main specs. A ledger failure leaves `ledger` unset. */
function readRepositoryInputs(root: string): Repository {
  const schema = JSON.parse(fs.readFileSync(path.join(root, SCHEMA_FILE), "utf8")) as object;
  const { ledger, failures } = parseLedger(readText(root, LEDGER_FILE), schema);
  return { schema, ledger, failures, files: readRepository(root, [SPEC_IDS, CONDITIONAL, LEDGER_FILE]) };
}

/** The output of each check and the report files that the checks give. */
interface Checked {
  failures: string[];
  ledger?: Ledger;
  report?: { json: string; markdown: string };
}

/** Runs each check of the script against the repository at `root`, with the base ref `ref`. */
function runChecks(root: string, ref: string): Checked {
  const input = readRepositoryInputs(root);
  const failures = [...input.failures];
  const reportSchemaText = readText(root, REPORT_SCHEMA);
  let reportSchema: object | undefined;
  if (reportSchemaText === undefined) failures.push(`${REPORT_SCHEMA} is missing`);
  else {
    try {
      reportSchema = JSON.parse(reportSchemaText) as object;
    } catch (error) {
      failures.push(`${REPORT_SCHEMA} is not valid JSON: ${(error as Error).message}`);
    }
  }
  if (input.ledger === undefined) return { failures };
  failures.push(...checkEntries(input.ledger, storeResolver(root)));
  const base = readBaseTexts(realCoverageGit, ref);
  if (base.failure !== undefined) failures.push(base.failure);
  else {
    failures.push(...checkIdentifiers(base.ledger, input.ledger));
    if (reportSchema !== undefined && base.reportSchema !== undefined) {
      try {
        failures.push(...incompatibleSchemaChange(JSON.parse(base.reportSchema) as object, reportSchema));
      } catch (error) {
        failures.push(`at the base ref: ${REPORT_SCHEMA}: ${(error as Error).message}`);
      }
    }
  }
  const built = buildIndex(input.files);
  if (built.output === undefined) return { failures: [...failures, ...built.failures], ledger: input.ledger };
  const requirements = (JSON.parse(built.output) as { requirements: Array<{ id: string }> }).requirements.map((r) => r.id);
  const parsed = parseClassification(readText(root, CLASSIFICATION_FILE));
  if (parsed.value === undefined) return { failures: [...failures, ...parsed.failures], ledger: input.ledger };
  let baseMissing: string[] | undefined;
  if (base.failure === undefined && base.classification !== undefined) {
    const baseParsed = parseClassification(base.classification);
    if (baseParsed.value === undefined) failures.push(...baseParsed.failures.map((f) => `at the base ref: ${f}`));
    else baseMissing = baseParsed.value["missing-source"];
  }
  failures.push(...checkClassification({ requirements, sourced: sourcedRequirements(input.files), value: parsed.value, baseMissing }));
  failures.push(...checkEntryRequirements(input.ledger, requirements, parsed.value));
  if (failures.length) return { failures, ledger: input.ledger };
  const info = requirementInfo(input.files);
  const report = buildReport(input.ledger, info);
  if (reportSchema !== undefined) failures.push(...checkReportSchema(reportSchema, report));
  const definitions = readDefinitions(input.files, input.schema);
  const rendered = reportMarkdown(report, info, {
    template: readText(root, TEMPLATE_FILE),
    definitions: definitions.value ?? { kinds: [], statuses: [] },
    links: requirementLinks(input.files),
  });
  failures.push(...definitions.failures, ...rendered.failures);
  if (failures.length > 0) return { failures, ledger: input.ledger };
  return { failures, ledger: input.ledger, report: { json: reportJson(report), markdown: rendered.markdown! } };
}

/** Prints the failures and a count. Returns the exit code. */
function finish(failures: string[], ok: string): number {
  for (const failure of failures) console.error(failure);
  console.log(failures.length ? `\n${failures.length} departure failure(s)` : ok);
  return failures.length ? 1 : 0;
}

/** `npm run departures:check`. */
function check(): number {
  const root = process.cwd();
  const { failures, ledger, report } = runChecks(root, process.env.SPEC_IDS_BASE || "HEAD");
  if (report !== undefined) {
    failures.push(...compareReport({ [REPORT_JSON]: readText(root, REPORT_JSON), [REPORT_MD]: readText(root, REPORT_MD) }, { [REPORT_JSON]: report.json, [REPORT_MD]: report.markdown }));
  }
  return finish(failures, `departures: ok (${ledger?.entries.length ?? 0} entries)`);
}

/** `npm run departures:write`. Writes nothing when a check fails. */
function write(): number {
  const root = process.cwd();
  const { failures, report } = runChecks(root, process.env.SPEC_IDS_BASE || "HEAD");
  if (report === undefined) return finish(failures, "");
  fs.writeFileSync(path.join(root, REPORT_JSON), report.json);
  fs.writeFileSync(path.join(root, REPORT_MD), report.markdown);
  console.log(`wrote ${REPORT_JSON} and ${REPORT_MD}`);
  return 0;
}

/** `npm run departures:notes -- --out <file>`. */
function notes(out: string | undefined): number {
  if (out === undefined) {
    console.error("usage: departures.ts --notes --out <file>");
    return 1;
  }
  const root = process.cwd();
  const input = readRepositoryInputs(root);
  if (input.ledger === undefined) return finish(input.failures, "");
  try {
    const text = notesFor(realReleaseGit, fs.readFileSync(path.join(root, "VERSION"), "utf8"), input.ledger);
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, text);
  } catch (error) {
    console.error(`departures notes: ${(error as Error).message}`);
    return 1;
  }
  console.log(`wrote ${out}`);
  return 0;
}

// ---------------------------------------------------------------------------------------------------------------
// Self-tests

function selfTest(): number {
  const root = ".";
  const schema = JSON.parse(fs.readFileSync(SCHEMA_FILE, "utf8")) as object;
  const reportSchema = JSON.parse(fs.readFileSync(REPORT_SCHEMA, "utf8")) as object;
  const resolver = storeResolver(root);
  const cases: Array<[string, () => boolean | string]> = [];
  const test = (name: string, fn: () => boolean | string) => cases.push([name, fn]);
  const oscalIssue = "https://github.com/usnistgov/OSCAL/issues/1";

  /** A valid entry of the kind `restricts` with no constraint items. */
  const entry = (patch: Record<string, unknown> = {}): Record<string, unknown> => ({
    id: "D-001",
    requirements: ["PRS-017"],
    kind: "restricts",
    "oscal-release": "1.2.3",
    "nist-source": [{ schema: "#/definitions/URIReferenceDatatype" }],
    follows: [{ url: "https://www.rfc-editor.org/rfc/rfc3986" }],
    difference: "The difference.",
    reason: "The reason.",
    upstream: "none",
    "upstream-reason": "No report exists.",
    status: "open",
    ...patch,
  });
  const without = (e: Record<string, unknown>, key: string) => {
    const { [key]: _removed, ...rest } = e;
    return rest;
  };
  const doc = (...entries: Array<Record<string, unknown>>) => ({ format: 1, entries });
  const schemaFailures = (...entries: Array<Record<string, unknown>>) => checkLedgerSchema(schema, doc(...entries));
  const failsWith = (failures: string[], id: string) => (failures.length > 0 && failures.every((f) => f.includes(`: ${id}: `))) || JSON.stringify(failures);
  const ledgerOf = (...entries: Array<Record<string, unknown>>) => doc(...entries) as unknown as Ledger;

  test("STO-092: a valid entry passes the schema", () => schemaFailures(entry()).length === 0 || JSON.stringify(schemaFailures(entry())));
  test("STO-092: the entry of the design with a constraint item passes the schema", () => {
    const e = entry({ constraints: [{ effect: "cannot-fail", id: "oscal-diagram-datatype-uri-reference" }] });
    return schemaFailures(e).length === 0 || JSON.stringify(schemaFailures(e));
  });
  test("STO-092.01: an entry without a reason fails and names its id", () => failsWith(schemaFailures(without(entry(), "reason")), "D-001"));
  test("STO-092.02: an entry with an unknown member fails and names its id", () => failsWith(schemaFailures(entry({ extra: 1 })), "D-001"));
  test("STO-092: an entry without a valid id is named by its position", () => {
    const failures = schemaFailures(entry({ id: "X-1" }));
    return (failures.length > 0 && failures.every((f) => f.includes(": entries/0: "))) || JSON.stringify(failures);
  });
  test("STO-092: a text of more than 500 characters fails", () => failsWith(schemaFailures(entry({ difference: "x".repeat(501) })), "D-001"));
  test("STO-092: a ledger with a repeated YAML key fails to parse", () => parseLedger("format: 1\nformat: 1\nentries: []\n", schema).failures.length === 1);
  test("STO-092: a missing ledger fails", () => parseLedger(undefined, schema).failures[0] === `${LEDGER_FILE} is missing`);
  test("STO-093.01: an unknown kind fails and names the entry", () => failsWith(schemaFailures(entry({ kind: "extends" })), "D-001"));
  test("STO-093: each of the five kinds passes", () =>
    KINDS.every((kind) => schemaFailures(entry({ kind, follows: [{ url: "https://example.org/x" }] })).length === 0));
  test("STO-094.01: two entries with the same identifier fail and name it", () => {
    const failures = checkEntries(ledgerOf(entry({ id: "D-004" }), entry({ id: "D-004" })), resolver);
    return (failures.length === 1 && failures[0].includes("D-004")) || JSON.stringify(failures);
  });
  test("STO-094.02: a choice between sources with an empty follows fails and names the entry", () =>
    failsWith(schemaFailures(entry({ kind: "chooses-between-sources", follows: [] })), "D-001"));
  test("STO-094.02: a restriction with an empty follows passes", () => schemaFailures(entry({ follows: [] })).length === 0);
  test("STO-094.03: a release that the store does not vendor fails and names the entry", () => {
    const failures = checkEntries(ledgerOf(entry({ "oscal-release": "1.0.0" })), resolver);
    return (failures.length === 1 && failures[0].includes("D-001") && failures[0].includes("1.0.0")) || JSON.stringify(failures);
  });
  test("STO-094: an entry without nist-source fails the schema", () => failsWith(schemaFailures(entry({ "nist-source": [] })), "D-001"));
  test("STO-094: a requirement identifier that repeats fails the schema", () =>
    failsWith(schemaFailures(entry({ requirements: ["PRS-017", "PRS-017"] })), "D-001"));
  test("STO-095.01: a link to another repository fails and names the entry", () =>
    failsWith(schemaFailures(entry({ upstream: "https://github.com/other/repo/issues/1", "upstream-reason": undefined })), "D-001"));
  test("STO-095.02: no upstream report and no reason fail and name the entry", () =>
    failsWith(schemaFailures(without(entry(), "upstream-reason")), "D-001"));
  test("STO-095: a reason beside an upstream link fails", () => failsWith(schemaFailures(entry({ upstream: oscalIssue })), "D-001"));
  test("STO-095.03: a discussion of the metaschema repository passes", () =>
    schemaFailures(without(entry({ upstream: "https://github.com/usnistgov/metaschema/discussions/7" }), "upstream-reason")).length === 0);
  test("STO-008.02: an excluded item with an issue of usnistgov/OSCAL passes", () =>
    schemaFailures(without(entry({ upstream: oscalIssue, constraints: [{ effect: "excluded", id: "x" }] }), "upstream-reason")).length === 0);
  test("STO-008.02: an excluded item with an issue outside usnistgov/OSCAL fails", () =>
    failsWith(schemaFailures(without(entry({ upstream: "https://github.com/usnistgov/metaschema/issues/1", constraints: [{ effect: "excluded", id: "x" }] }), "upstream-reason")), "D-001"));
  test("STO-008.03: an excluded constraint without an upstream issue fails and names the entry", () =>
    failsWith(schemaFailures(entry({ constraints: [{ effect: "excluded", id: "x" }] })), "D-001"));
  test("STO-090: a corrected item without an upstream issue fails and names the entry", () =>
    failsWith(schemaFailures(entry({ constraints: [{ effect: "corrected", id: "x" }] })), "D-001"));
  test("STO-090: a corrected item with the module form passes the schema with any kind", () => {
    const failures = ["allowed-values", "matches", "index-has-key"].flatMap((kind) =>
      schemaFailures(without(entry({ upstream: oscalIssue, constraints: [{ effect: "corrected", module: "m", definition: "flag:g", kind }] }), "upstream-reason")),
    );
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("STO-090.05: an item of an entry with a metaschema issue passes the schema", () => {
    const e = without(
      entry({ id: "D-901", upstream: "https://github.com/usnistgov/metaschema/issues/849", constraints: [{ effect: "corrected", id: "x", kind: "matches" }] }),
      "upstream-reason",
    );
    return schemaFailures(e).length === 0 || JSON.stringify(schemaFailures(e));
  });
  test("STO-090: a corrected item with a discussion of the metaschema repository fails the schema", () =>
    failsWith(schemaFailures(without(entry({ upstream: "https://github.com/usnistgov/metaschema/discussions/7", constraints: [{ effect: "corrected", id: "x" }] }), "upstream-reason")), "D-001"));
  test("STO-097: a constraint item with an id and a module fails the schema", () =>
    failsWith(schemaFailures(entry({ constraints: [{ effect: "cannot-fail", id: "x", module: "m", definition: "flag:g", kind: "expect" }] })), "D-001"));
  test("STO-099: a source with two forms fails the schema", () =>
    failsWith(schemaFailures(entry({ "nist-source": [{ url: "https://example.org/x", schema: "#/definitions/X" }] })), "D-001"));

  const withSource = (source: Source) => ledgerOf(entry({ "nist-source": [source] }));
  test("STO-099.01: a JSON pointer that does not resolve fails and names the entry and the pointer", () => {
    const failures = checkEntries(withSource({ schema: "#/definitions/NoSuchDatatype" }), resolver);
    return (failures.length === 1 && failures[0].includes("D-001") && failures[0].includes("#/definitions/NoSuchDatatype")) || JSON.stringify(failures);
  });
  test("STO-099.02: a definition that no module holds fails and names the entry and the definition", () => {
    const failures = checkEntries(withSource({ metaschema: { module: "oscal-metadata", definition: "assembly:no-such-assembly" } }), resolver);
    return (failures.length === 1 && failures[0].includes("D-001") && failures[0].includes("assembly:no-such-assembly")) || JSON.stringify(failures);
  });
  test("STO-099.03: a url that the store does not hold passes without resolution", () =>
    checkEntries(ledgerOf(entry({ follows: [{ url: "https://www.rfc-editor.org/rfc/rfc3986" }] })), resolver).length === 0);
  test("STO-099: a nist-requirement passes without resolution", () => checkEntries(withSource({ "nist-requirement": "req-merge-keep" }), resolver).length === 0);
  test("STO-099: a pointer, a definition and a constraint that exist resolve", () =>
    [
      { schema: "#/definitions/URIReferenceDatatype" },
      { metaschema: { module: "oscal-profile", definition: "assembly:merge" } },
      { constraint: "oscal-diagram-datatype-uri-reference" },
      { constraint: { module: "oscal-mapping-common", definition: "field:relationship", kind: "allowed-values" } },
    ].every((s) => checkEntries(withSource(s), resolver).length === 0));
  test("STO-099: a constraint id that no module holds fails", () => checkEntries(withSource({ constraint: "no-such-constraint" }), resolver).length === 1);
  test("STO-099: an id that an index and an index-has-key constraint share fails, and {id, kind} names one of them", () => {
    const id = "oscal-index-system-implementation-component-uuid-service";
    const bare = checkEntries(withSource({ constraint: id }), resolver);
    const named = checkEntries(withSource({ constraint: { id, kind: "index-has-key" } }), resolver);
    return (bare.length === 1 && bare[0].includes("identifies 2 things") && named.length === 0) || JSON.stringify([bare, named]);
  });

  // The constraint items for the generator.
  const list: ExclusionList = { format: 2, "oscal-release": "1.2.3", "cannot-fail": [{ id: "listed", reason: "The JSON Schema decides." }] };
  const items = [
    { effect: "excluded", id: "a" },
    { effect: "corrected", id: "b" },
    { effect: "cannot-fail", id: "c" },
  ];
  test("STO-097: the generator gets the open items of the release, and the items of the exclusion list", () => {
    const out = exclusionsFrom(ledgerOf(entry({ upstream: oscalIssue, constraints: items })), list, "1.2.3");
    return (
      (JSON.stringify(out.excluded) === JSON.stringify([{ id: "a", issue: oscalIssue, departure: "D-001" }]) &&
        JSON.stringify(out.corrected) === JSON.stringify([{ id: "b", issue: oscalIssue, departure: "D-001" }]) &&
        JSON.stringify(out["cannot-fail"]) === JSON.stringify([{ id: "c", reason: "The reason.", departure: "D-001" }, ...list["cannot-fail"]])) ||
      JSON.stringify(out)
    );
  });
  test("extra: STO-111: each item of an open entry has the id of its entry as departure, and an item of the exclusion list has none", () => {
    const out = exclusionsFrom(ledgerOf(entry({ id: "D-901", upstream: oscalIssue, constraints: items }), entry({ id: "D-902", constraints: [{ effect: "cannot-fail", id: "d" }] })), list, "1.2.3");
    const departures = [...out.excluded, ...out.corrected, ...out["cannot-fail"]].map((i) => `${i.id}:${i.departure}`);
    return JSON.stringify(departures) === JSON.stringify(["a:D-901", "b:D-901", "c:D-901", "d:D-902", "listed:undefined"]) || JSON.stringify(departures);
  });
  test("STO-009.03: an entry with another status or another release has no effect", () => {
    const retired = exclusionsFrom(ledgerOf(entry({ upstream: oscalIssue, status: "retired", constraints: items })), list, "1.2.3");
    const other = exclusionsFrom(ledgerOf(entry({ upstream: oscalIssue, "oscal-release": "9.9.9", constraints: items })), list, "1.2.3");
    return [retired, other].every((o) => o.excluded.length === 0 && o.corrected.length === 0 && o["cannot-fail"].length === 1) || JSON.stringify([retired, other]);
  });
  test("STO-097: each open item of the ledger of the repository and each item of the exclusion list reaches the generator", () => {
    const out = constraintExclusions("1.2.3");
    const open = readLedger()
      .entries.filter((e) => e.status === "open" && e["oscal-release"] === "1.2.3")
      .flatMap((e) => e.constraints ?? []);
    const listed = (JSON.parse(fs.readFileSync("manifest/1.2.3/constraint-exclusions.json", "utf8")) as ExclusionList)["cannot-fail"];
    const count = (effect: ConstraintItem["effect"]) => open.filter((i) => i.effect === effect).length;
    const expected = [count("excluded"), count("corrected"), count("cannot-fail") + listed.length];
    const actual = [out.excluded.length, out.corrected.length, out["cannot-fail"].length];
    return JSON.stringify(actual) === JSON.stringify(expected) || JSON.stringify({ expected, actual });
  });
  test("STO-097: each constraint item of the ledger of the repository passes the item checks", () => {
    const failures = checkItems(constraintExclusions("1.2.3"), resolver.constraints("1.2.3"));
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("STO-098: a constraint that the ledger and the exclusion list both name fails", () => {
    const out = exclusionsFrom(ledgerOf(entry({ constraints: [{ effect: "cannot-fail", id: "oscal-diagram-datatype-uri-reference" }] })), {
      ...list,
      "cannot-fail": [{ id: "oscal-diagram-datatype-uri-reference", reason: "r" }],
    }, "1.2.3");
    return checkItems(out, resolver.constraints("1.2.3")).some((f) => f.includes("oscal-diagram-datatype-uri-reference"));
  });

  // The identifier check and the ratchet.
  const baseLedger = YAML.stringify(doc(entry({ id: "D-003" }), entry({ id: "D-004" })));
  const fakeGit = (refs: Record<string, Record<string, string | undefined>>): CoverageGit => ({
    resolves: (ref) => Object.hasOwn(refs, ref),
    show: (ref, file) => refs[ref]?.[file],
  });
  test("STO-096.01: a removed entry fails and names its identifier", () => {
    const failures = checkIdentifiers(baseLedger, ledgerOf(entry({ id: "D-004" })));
    return (failures.length === 1 && failures[0].includes("D-003")) || JSON.stringify(failures);
  });
  test("STO-096.02: a changed status passes", () =>
    checkIdentifiers(baseLedger, ledgerOf(entry({ id: "D-003", status: "retired" }), entry({ id: "D-004" }))).length === 0);
  test("STO-096: a base ref without a ledger passes", () => checkIdentifiers(undefined, ledgerOf()).length === 0);
  test("STO-096: a base ref that does not resolve gives the [base] failure", () => {
    const base = readBaseTexts(fakeGit({ main: {} }), "no-such-ref");
    return (base.failure?.startsWith('[base] SPEC_IDS_BASE "no-such-ref" does not name a commit') === true && base.ledger === undefined) || JSON.stringify(base);
  });
  test("STO-096: a base ref that resolves reads the ledger and the classification at it", () => {
    const base = readBaseTexts(fakeGit({ main: { [LEDGER_FILE]: "L", [CLASSIFICATION_FILE]: "C" } }), "main");
    return (base.failure === undefined && base.ledger === "L" && base.classification === "C") || JSON.stringify(base);
  });

  // The classification.
  const value = (classification: Record<string, boolean>, missing: string[] = []): Classification => ({ classification, "missing-source": missing });
  const inputs = (classification: Record<string, boolean>, over: Partial<ClassificationInputs> = {}): ClassificationInputs => ({
    requirements: ["BMB-001", "PRS-001", "PRS-017"],
    sourced: new Set<string>(),
    value: value(classification),
    ...over,
  });
  const all = { "BMB-001": false, "PRS-001": false, "PRS-017": false };
  test("STO-100.01: a requirement without a value fails and names it", () => {
    const failures = checkClassification(inputs({ "BMB-001": false, "PRS-017": false }));
    return (failures.length === 1 && failures[0].includes("PRS-001")) || JSON.stringify(failures);
  });
  test("STO-100.02: an identifier that the index does not hold fails and names it", () => {
    const failures = checkClassification(inputs({ ...all, "STO-053": true }));
    return (failures.length === 1 && failures[0].includes("STO-053")) || JSON.stringify(failures);
  });
  test("STO-100: a classification of each requirement of the index passes", () => checkClassification(inputs(all)).length === 0);
  test("STO-101.01: a true requirement without a Source line and not listed fails and names it", () => {
    const failures = checkClassification(inputs({ ...all, "PRS-017": true }));
    return (failures.length === 1 && failures[0].includes("PRS-017")) || JSON.stringify(failures);
  });
  test("STO-101.01: a true requirement on the list passes", () => checkClassification(inputs({ ...all, "PRS-017": true }, { value: value({ ...all, "PRS-017": true }, ["PRS-017"]) })).length === 0);
  test("STO-101.02: a listed requirement that has a Source line fails and names it", () => {
    const failures = checkClassification(inputs({ ...all, "PRS-001": true }, { sourced: new Set(["PRS-001"]), value: value({ ...all, "PRS-001": true }, ["PRS-001"]) }));
    return (failures.length === 1 && failures[0].includes("PRS-001")) || JSON.stringify(failures);
  });
  test("STO-101: a listed requirement with the value false fails", () =>
    checkClassification(inputs(all, { value: value(all, ["PRS-001"]) })).some((f) => f.includes("PRS-001")));
  test("STO-101: a listed identifier that the index does not hold fails", () =>
    checkClassification(inputs(all, { value: value(all, ["STO-053"]) })).some((f) => f.includes("STO-053")));
  test("STO-101.03: a requirement outside OSCAL without a Source line passes", () => checkClassification(inputs(all)).length === 0);
  test("STO-101: a true requirement with a Source line passes", () =>
    checkClassification(inputs({ ...all, "PRS-017": true }, { sourced: new Set(["PRS-017"]) })).length === 0);
  test("STO-102.01: a new name on the list fails and names it", () => {
    const failures = checkClassification(inputs({ ...all, "PRS-001": true }, { value: value({ ...all, "PRS-001": true }, ["PRS-001"]), baseMissing: [] }));
    return (failures.length === 1 && failures[0].includes("PRS-001")) || JSON.stringify(failures);
  });
  test("STO-102.02: a shorter list passes", () =>
    checkClassification(inputs({ ...all, "PRS-001": true, "PRS-017": true }, { sourced: new Set(["PRS-001"]), value: value({ ...all, "PRS-001": true, "PRS-017": true }, ["PRS-017"]), baseMissing: ["PRS-001", "PRS-017"] })).length === 0);
  test("STO-102: a base ref without a classification file passes", () =>
    checkClassification(inputs({ ...all, "PRS-001": true }, { value: value({ ...all, "PRS-001": true }, ["PRS-001"]) })).length === 0);
  const names = (classification: Record<string, boolean>, ...ids: string[]) =>
    checkEntryRequirements(ledgerOf(entry({ requirements: ids })), ["BMB-001", "PRS-017"], value(classification));
  test("STO-103.01: a requirement that the index does not hold fails and names the entry and the requirement", () => {
    const failures = names({ "BMB-001": false, "PRS-017": true }, "STO-008");
    return (failures.length === 1 && failures[0].includes("D-001") && failures[0].includes("STO-008")) || JSON.stringify(failures);
  });
  test("STO-103.02: a requirement with the value false fails and names the entry and the requirement", () => {
    const failures = names({ "BMB-001": false, "PRS-017": true }, "BMB-001");
    return (failures.length === 1 && failures[0].includes("D-001") && failures[0].includes("BMB-001")) || JSON.stringify(failures);
  });
  test("STO-103.03: an ended entry can name a requirement that the index does not hold", () =>
    (["retired", "resolved-upstream"] as const).every(
      (status) => checkEntryRequirements(ledgerOf(entry({ status, requirements: ["STO-008", "BMB-001"] })), ["BMB-001"], value({ "BMB-001": false })).length === 0,
    ));
  test("STO-103: a requirement with the value true passes", () => names({ "BMB-001": false, "PRS-017": true }, "PRS-017").length === 0);
  test("STO-100: a classification file with a value that is not a boolean fails", () =>
    parseClassification("classification:\n  PRS-017: yes please\nmissing-source: []\n").failures.length === 1);
  test("STO-100: a classification file with a repeated key fails", () =>
    parseClassification("classification:\n  PRS-017: true\n  PRS-017: false\nmissing-source: []\n").failures.length === 1);
  test("STO-101: a list that is not in identifier order fails", () =>
    parseClassification("classification: {}\nmissing-source: [PRS-017, PRS-001]\n").failures.length === 1);
  test("STO-101: a well-formed classification file parses", () => parseClassification("classification:\n  PRS-017: true\nmissing-source: [PRS-017]\n").value !== undefined);

  // The Source line of a requirement, on in-memory specs.
  const specs = (): Files => ({
    [SPEC_IDS]: [
      "prefixes:",
      "  PRS: { capability: document-parsing, next: 3, implemented-by: binding }",
      "  CNS: { capability: constraint-validation, next: 3, implemented-by: binding }",
      "  ELV: { capability: element-validation, next: 3, implemented-by: binding }",
      "retired: []",
      "",
    ].join("\n"),
    [CONDITIONAL]: "[]\n",
    [LEDGER_FILE]: "format: 1\nentries: []\n",
    "openspec/specs/document-parsing/spec.md": [
      "### Requirement: PRS-001 A first one",
      "",
      "The text. Source: NIST sets no rule.",
      "",
      "Source: NIST `x`.",
      "",
      "#### Scenario: PRS-001.01 A scenario",
      "",
      "- **WHEN** a",
      "- **THEN** b",
      "",
      "### Requirement: PRS-002 A second one",
      "",
      "The text.",
      "",
      "#### Scenario: PRS-002.01 A scenario",
      "",
      "Source: not a source line",
      "- **WHEN** a",
      "- **THEN** b",
      "",
    ].join("\n"),
    "openspec/specs/constraint-validation/spec.md": ["### Requirement: CNS-001 Constraints `hold`", "", "The text.", "", "#### Scenario: CNS-001.01 S", "", "- **WHEN** a", "- **THEN** b", ""].join("\n"),
    "openspec/specs/element-validation/spec.md": ["### Requirement: ELV-001 Elements", "", "The text.", "", "#### Scenario: ELV-001.01 S", "", "- **WHEN** a", "- **THEN** b", ""].join("\n"),
  });

  // The report fixture adds the capability that the contract store runs, with the lists of STO-093 and STO-096.
  const reportSpecs = (): Files => {
    const files = specs();
    files[SPEC_IDS] = files[SPEC_IDS].replace(
      "retired: []",
      "  STO: { capability: contract-store, next: 122, implemented-by: contract-store }\nretired: []",
    );
    files["openspec/specs/contract-store/spec.md"] = [
      "### Requirement: STO-092 The departure ledger records each departure from OSCAL",
      "",
      "The ledger.",
      "",
      "#### Scenario: STO-092.01 A scenario",
      "",
      "- **WHEN** a",
      "- **THEN** b",
      "",
      "### Requirement: STO-093 The kind of an entry says how the contract departs",
      "",
      "The `kind` of a ledger entry SHALL be one of:",
      "",
      "1. `fills-silence`: NIST sets no rule, and the contract chooses one.",
      "2. `corrects-defect`: a NIST source is defective, and the contract follows its intent.",
      "3. `chooses-between-sources`: NIST sources disagree, and the contract follows one of them.",
      "4. `restricts`: the contract is stricter than NIST.",
      "5. `omits`: the contract does not enforce a rule that NIST states.",
      "",
      "#### Scenario: STO-093.01 A scenario",
      "",
      "- **WHEN** a",
      "- **THEN** b",
      "",
      "### Requirement: STO-096 The identifier of a ledger entry is permanent",
      "",
      "The `status` of a ledger entry SHALL be one of:",
      "",
      "1. `open`: the contract departs.",
      "2. `resolved-upstream`: an upstream fix ended the departure.",
      "3. `retired`: another cause ended the departure.",
      "",
      "An entry stays in the ledger when its departure ends.",
      "",
      "#### Scenario: STO-096.01 A scenario",
      "",
      "- **WHEN** a",
      "- **THEN** b",
      "",
    ].join("\n");
    return files;
  };
  test("STO-101: a Source line above the first scenario counts, and a line below it does not", () => {
    const sourced = sourcedRequirements(specs());
    return (sourced.has("PRS-001") && !sourced.has("PRS-002") && sourced.size === 1) || JSON.stringify([...sourced]);
  });
  test("STO-101.01: the check reads the requirement index and the Source lines of the specs", () => {
    const files = specs();
    const requirements = (JSON.parse(buildIndex(files).output!) as { requirements: Array<{ id: string }> }).requirements.map((r) => r.id);
    const classified = Object.fromEntries(requirements.map((id) => [id, true]));
    const failures = checkClassification({ requirements, sourced: sourcedRequirements(files), value: value(classified) });
    return (failures.length === 3 && !failures.some((f) => f.includes("PRS-001"))) || JSON.stringify(failures);
  });

  // The report.
  const reportFiles = reportSpecs();
  const info = requirementInfo(reportFiles);
  const links = requirementLinks(reportFiles);
  const definitions = readDefinitions(reportFiles, schema).value!;
  const markdownInputs = (over: Partial<MarkdownInputs> = {}): MarkdownInputs => ({
    template: readText(root, TEMPLATE_FILE),
    definitions,
    links,
    ...over,
  });
  const e1 = entry({ id: "D-002", requirements: ["CNS-001", "ELV-001"], upstream: oscalIssue, "upstream-reason": undefined, kind: "corrects-defect", follows: [] });
  const e2 = entry({ id: "D-001", requirements: ["PRS-001"], status: "retired" });
  const e3 = entry({ id: "D-003", requirements: ["PRS-002"], kind: "chooses-between-sources" });
  const clean = (e: Record<string, unknown>) => Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined));
  const report = (...entries: Array<Record<string, unknown>>) => buildReport(ledgerOf(...entries.map(clean)), info);
  const markdown = (...entries: Array<Record<string, unknown>>): string => {
    const result = reportMarkdown(report(...entries), info, markdownInputs());
    if (result.markdown === undefined) throw new Error(JSON.stringify(result.failures));
    return result.markdown;
  };
  /** A temporary repository root whose report schema is absent or has `schemaText`. */
  const withTempReportRoot = (schemaText: string | undefined, fn: (root: string) => boolean | string): boolean | string => {
    const root = fs.mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "departures-schema-"));
    try {
      for (const directory of ["openspec", "schemas", "metaschema", "manifest"]) {
        fs.symlinkSync(path.resolve(directory), path.join(root, directory), "dir");
      }
      fs.mkdirSync(path.join(root, "scripts"));
      fs.symlinkSync(path.resolve(TEMPLATE_FILE), path.join(root, TEMPLATE_FILE), "file");
      fs.mkdirSync(path.join(root, "docs"));
      if (schemaText !== undefined) fs.writeFileSync(path.join(root, REPORT_SCHEMA), schemaText);
      return fn(root);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  };

  /** Runs `fn` with a `git` executable that gives the base ref the repository ledger and classification, and a
   * report schema that is `absent` or `malformed`. No repository history is changed. */
  const withFakeBaseSchema = (mode: "absent" | "malformed", fn: () => boolean | string): boolean | string => {
    const directory = fs.mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "departures-base-"));
    const names = ["PATH", "FAKE_REPORT_SCHEMA_MODE", "FAKE_LEDGER_FILE", "FAKE_CLASSIFICATION_FILE", "FAKE_REPORT_SCHEMA_FILE"];
    const old = new Map<string, string | undefined>();
    for (const name of names) old.set(name, process.env[name]);
    const script = `#!/bin/sh
if [ "$1" = "rev-parse" ]; then
  exit 0
fi
if [ "$1" = "cat-file" ]; then
  case "$3" in
    *:openspec/oscal-departures.yaml) exit 0 ;;
    *:openspec/oscal-classification.yaml) exit 0 ;;
    *:docs/oscal-departures.schema.json)
      if [ "$FAKE_REPORT_SCHEMA_MODE" = "absent" ]; then exit 1; fi
      exit 0 ;;
    *) exit 1 ;;
  esac
fi
if [ "$1" = "show" ]; then
  case "$2" in
    *:openspec/oscal-departures.yaml) cat "$FAKE_LEDGER_FILE" ;;
    *:openspec/oscal-classification.yaml) cat "$FAKE_CLASSIFICATION_FILE" ;;
    *:docs/oscal-departures.schema.json) printf '%s' '{not json' ;;
    *) exit 1 ;;
  esac
  exit 0
fi
exit 1
`;
    try {
      fs.writeFileSync(path.join(directory, "git"), script, { mode: 0o755 });
      process.env.PATH = `${directory}${path.delimiter}${old.get("PATH") ?? ""}`;
      process.env.FAKE_REPORT_SCHEMA_MODE = mode;
      process.env.FAKE_LEDGER_FILE = path.resolve(LEDGER_FILE);
      process.env.FAKE_CLASSIFICATION_FILE = path.resolve(CLASSIFICATION_FILE);
      process.env.FAKE_REPORT_SCHEMA_FILE = path.resolve(REPORT_SCHEMA);
      return fn();
    } finally {
      for (const name of names) {
        const value = old.get(name);
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
      fs.rmSync(directory, { recursive: true, force: true });
    }
  };

  test("STO-110: each departure of the committed requirement index has an entry in the JSON report", () => {
    const index = JSON.parse(fs.readFileSync("openspec/requirements.json", "utf8")) as { requirements: Array<{ departures?: string[] }> };
    const report = JSON.parse(fs.readFileSync(REPORT_JSON, "utf8")) as { entries: Array<{ id: string }> };
    const ids = new Set(report.entries.map((entry) => entry.id));
    const missing = [...new Set(index.requirements.flatMap((requirement) => requirement.departures ?? []))].filter((id) => !ids.has(id));
    return missing.length === 0 || JSON.stringify(missing);
  });
  test("extra: STO-128: the report schema copies the ledger schema definitions and adds capabilities", () => {
    const ledgerDefinitions = (schema as { definitions: Record<string, unknown> }).definitions;
    const reportDefinitions = JSON.parse(JSON.stringify((reportSchema as { definitions: Record<string, unknown> }).definitions)) as {
      entry: { properties: Record<string, unknown>; required: string[] };
    };
    delete reportDefinitions.entry.properties.capabilities;
    reportDefinitions.entry.required = reportDefinitions.entry.required.filter((member) => member !== "capabilities");
    return JSON.stringify(reportDefinitions) === JSON.stringify(ledgerDefinitions) || JSON.stringify({ ledgerDefinitions, reportDefinitions });
  });
  test("extra: STO-128: a schema that Ajv cannot compile fails and names the schema", () => {
    const failures = checkReportSchema({ type: "bogus" }, report());
    return (failures.length === 1 && failures[0].startsWith(`${REPORT_SCHEMA}: `)) || JSON.stringify(failures);
  });
  test("extra: STO-128: a missing report schema fails and names the file", () =>
    withTempReportRoot(undefined, (root) => {
      const checked = runChecks(root, "HEAD");
      return (checked.failures.some((failure) => failure === `${REPORT_SCHEMA} is missing`) && checked.report === undefined) ||
        JSON.stringify(checked.failures);
    }));
  test("extra: STO-128: a report schema that is not JSON fails and names the file", () =>
    withTempReportRoot("{not json", (root) => {
      const checked = runChecks(root, "HEAD");
      return (checked.failures.some((failure) => failure.startsWith(`${REPORT_SCHEMA} is not valid JSON: `)) && checked.report === undefined) ||
        JSON.stringify(checked.failures);
    }));
  test("extra: STO-128: a base report schema that is not JSON fails and names the base ref", () =>
    withTempReportRoot(fs.readFileSync(REPORT_SCHEMA, "utf8"), (root) =>
      withFakeBaseSchema("malformed", () => {
        const checked = runChecks(root, "HEAD");
        return checked.failures.some((failure) => failure.startsWith(`at the base ref: ${REPORT_SCHEMA}: `)) || JSON.stringify(checked.failures);
      })));
  test("extra: STO-128: a base ref without the report schema passes", () =>
    withTempReportRoot(fs.readFileSync(REPORT_SCHEMA, "utf8"), (root) =>
      withFakeBaseSchema("absent", () => {
        const checked = runChecks(root, "HEAD");
        return (checked.failures.length === 0 && checked.report !== undefined) || JSON.stringify(checked.failures);
      })));
  test("extra: STO-128: a top-level report failure names its instance path", () => {
    const r = report() as unknown as Record<string, unknown>;
    delete r.description;
    const failures = checkReportSchema(reportSchema, r as unknown as Report);
    return (failures.length === 1 && failures[0].startsWith(`${REPORT_JSON}: / `) && failures[0].includes("description")) ||
      JSON.stringify(failures);
  });
  test("extra: STO-128: an entry without a valid id is named by its position", () => {
    const failures = checkReportSchema(reportSchema, report(entry({ id: "X-1" })));
    return (failures.length === 1 && failures[0].startsWith(`${REPORT_JSON}: entries/0: /id `)) || JSON.stringify(failures);
  });
  test("extra: STO-128: a member with undefined value is absent before validation", () => {
    const r = report(entry({ id: "D-901" }));
    (r.entries[0] as Report["entries"][number] & { extra?: unknown }).extra = undefined;
    const failures = checkReportSchema(reportSchema, r);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("extra: STO-128: a repeated report schema failure is given once", () => {
    const changed = JSON.parse(JSON.stringify(reportSchema)) as { definitions: { entry: { properties: { reason: unknown } } } };
    changed.definitions.entry.properties.reason = {
      allOf: [
        { type: "string", minLength: 20 },
        { type: "string", minLength: 20 },
      ],
    };
    const failures = checkReportSchema(changed, report(entry({ reason: "short" })));
    return (failures.length === 1 && failures[0].startsWith(`${REPORT_JSON}: D-001: /reason `)) || JSON.stringify(failures);
  });
  test("extra: STO-128: a new required member without a new format version fails and names it", () => {
    const base = JSON.parse(JSON.stringify(reportSchema)) as { required: string[]; definitions: { entry: { required: string[] } } };
    const current = JSON.parse(JSON.stringify(reportSchema)) as typeof base;
    current.required.push("extra");
    current.definitions.entry.required.push("extra");
    const failures = incompatibleSchemaChange(base, current);
    const expected = [
      `${REPORT_SCHEMA}: properties: required gains extra and format stays 1`,
      `${REPORT_SCHEMA}: entry: required gains extra and format stays 1`,
    ];
    return JSON.stringify(failures) === JSON.stringify(expected) || JSON.stringify(failures);
  });
  test("extra: STO-128: a removed top-level member without a new format version fails and names it", () => {
    const current = JSON.parse(JSON.stringify(reportSchema)) as { properties: Record<string, unknown> };
    delete current.properties.description;
    const failures = incompatibleSchemaChange(reportSchema, current);
    const expected = `${REPORT_SCHEMA}: properties.description is gone and format stays 1`;
    return (failures.length === 1 && failures[0] === expected) || JSON.stringify(failures);
  });

  test("STO-104: the report holds each entry in id order and no other entry", () => {
    const r = report(e1, e2, e3);
    return r.entries.map((e) => e.id).join() === "D-001,D-002,D-003" || JSON.stringify(r.entries.map((e) => e.id));
  });
  test("STO-104: an entry of the report holds the members of the ledger in order, then the capabilities", () => {
    const keys = Object.keys(report(e2).entries[0]).join();
    return keys === "id,requirements,kind,oscal-release,nist-source,follows,difference,reason,upstream,upstream-reason,status,capabilities" || keys;
  });
  test("STO-104.01: a ledger edit without a new report fails and names docs/oscal-departures.json", () => {
    const committed = { [REPORT_JSON]: reportJson(report(e2)), [REPORT_MD]: markdown(e2) };
    const edited = { ...e2, reason: "Another reason." };
    const failures = compareReport(committed, { [REPORT_JSON]: reportJson(report(edited)), [REPORT_MD]: markdown(edited) });
    return failures.some((f) => f.startsWith(REPORT_JSON)) || JSON.stringify(failures);
  });
  test("STO-104.02: a report edit by hand fails and names docs/oscal-departures.md", () => {
    const generated = { [REPORT_JSON]: reportJson(report(e2)), [REPORT_MD]: markdown(e2) };
    const failures = compareReport({ ...generated, [REPORT_MD]: `${generated[REPORT_MD]}Extra line.\n` }, generated);
    return (failures.length === 1 && failures[0].startsWith(REPORT_MD)) || JSON.stringify(failures);
  });
  test("STO-104.04: the JSON report holds description after format, and the text names docs/oscal-departures.md", () => {
    const r = report();
    const keys = Object.keys(r).join();
    return (keys === "format,description,entries" && r.description.includes("openspec/oscal-departures.yaml") &&
      r.description.includes("contract store repository") && r.description.includes("docs/oscal-departures.md")) || JSON.stringify(r);
  });
  test("STO-128: the report of the repository conforms to its JSON Schema", () => {
    const files = readRepository(root, [SPEC_IDS, CONDITIONAL, LEDGER_FILE]);
    const failures = checkReportSchema(reportSchema, buildReport(readLedger(), requirementInfo(files)));
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("STO-128: a member of a ledger entry is in its report entry", () => {
    const files = readRepository(root, [SPEC_IDS, CONDITIONAL, LEDGER_FILE]);
    const generated = new Map(buildReport(readLedger(), requirementInfo(files)).entries.map((e) => [e.id, e as unknown as Record<string, unknown>]));
    const missing: string[] = [];
    for (const entry of readLedger().entries) {
      const reportEntry = generated.get(entry.id);
      for (const [member, value] of Object.entries(entry)) {
        if (member === "capabilities") continue;
        if (reportEntry === undefined || !Object.hasOwn(reportEntry, member) || JSON.stringify(reportEntry[member]) !== JSON.stringify(value)) {
          missing.push(`${entry.id}.${member}`);
        }
      }
    }
    return missing.length === 0 || JSON.stringify(missing);
  });
  test("STO-128.01: a report entry with a member that the JSON Schema does not define fails and names the entry", () => {
    const r = report(entry({ id: "D-901" }));
    (r.entries[0] as Report["entries"][number] & { extra?: number }).extra = 1;
    const failures = checkReportSchema(reportSchema, r);
    return (failures.some((f) => f.startsWith(`${REPORT_JSON}: D-901`) && f.includes("extra"))) || JSON.stringify(failures);
  });
  test("STO-128.02: a report of another format version fails and names the report", () => {
    const changed = JSON.parse(JSON.stringify(reportSchema)) as { properties: { format: { const: number } } };
    changed.properties.format.const = 2;
    const failures = checkReportSchema(changed, report());
    return failures.some((f) => f.startsWith(REPORT_JSON)) || JSON.stringify(failures);
  });
  test("STO-128.04: a title that does not follow the format version fails and names the schema", () => {
    const changed = JSON.parse(JSON.stringify(reportSchema)) as { properties: { format: { const: number } } };
    changed.properties.format.const = 2;
    const r = { ...report(), format: 2 } as unknown as Report;
    const failures = checkReportSchema(changed, r);
    return failures.some((f) => f.startsWith(REPORT_SCHEMA)) || JSON.stringify(failures);
  });
  test("STO-128.05: a removed member without a new format version fails and names the member", () => {
    const base = JSON.parse(JSON.stringify(reportSchema)) as { properties: { format: { const: number } } };
    const current = JSON.parse(JSON.stringify(reportSchema)) as {
      properties: { format: { const: number } };
      definitions: { entry: { properties: Record<string, unknown> } };
    };
    delete current.definitions.entry.properties.reason;
    const failures = incompatibleSchemaChange(base, current);
    const bumped = JSON.parse(JSON.stringify(current)) as { properties: { format: { const: number } } };
    bumped.properties.format.const = 2;
    return (
      (failures.length === 1 && failures[0].includes(REPORT_SCHEMA) && failures[0].includes("reason") &&
        incompatibleSchemaChange(base, bumped).length === 0) || JSON.stringify(failures)
    );
  });
  test("STO-104: a report file that does not exist fails", () => compareReport({}, { [REPORT_JSON]: "{}" })[0].includes("does not exist"));
  test("STO-104: the generator gives the same bytes for the same ledger", () => markdown(e1, e2, e3) === markdown(e3, e2, e1));
  test("STO-105.01: an entry of two capabilities is in the row of each capability", () => {
    const md = markdown(e1);
    return (md.includes("| `constraint-validation` | [D-002](#d-002) |") && md.includes("| `element-validation` | [D-002](#d-002) |")) || md;
  });
  test("STO-105.02: a retired entry is in the closing section, and the summary counts it", () => {
    const md = markdown(e1, e2);
    const closing = md.slice(md.indexOf("## Resolved and retired entries"));
    const open = md.slice(md.indexOf("## Entries"), md.indexOf("## Resolved and retired entries"));
    return (closing.includes("### D-001") && !open.includes("### D-001") && open.includes("### D-002") && md.includes("| `retired` | 1 |")) || md;
  });
  test("STO-105.03: a choice between sources names the followed source and the sources that give another result", () => {
    const md = markdown({ ...e3, follows: [{ url: "https://example.org/followed" }], "nist-source": [{ "nist-requirement": "req-other" }] });
    return md.includes("The contract follows <https://example.org/followed>. A tool that follows NIST requirement `req-other` gets another result.") || md;
  });
  test("STO-105: the summary counts the kinds, the statuses and the entries without an upstream report", () => {
    const md = markdown(e1, e2, e3);
    return (md.includes("| `corrects-defect` | 1 |") && md.includes("| `omits` | 0 |") && md.includes("| `open` | 2 |") && md.includes("Entries with the upstream `none`: 2.")) || md;
  });
  test("STO-105: the sections are in the order of the requirement", () => {
    const md = markdown(e1, e2);
    const at = ["## About this report", "## Summary", "## By kind", "## By requirement", "## By capability", "## Entries", "## Resolved and retired entries"].map((h) => md.indexOf(h));
    return at.every((n, i) => n >= 0 && (i === 0 || n > at[i - 1])) || JSON.stringify(at);
  });
  test("STO-105: a requirement links to its heading in its spec", () =>
    markdown(e1).includes("[CNS-001](../openspec/specs/constraint-validation/spec.md#requirement-cns-001-constraints-hold)"));
  test("STO-105: a constraint item with an id and a kind names the kind", () => {
    const md = markdown({ ...e1, constraints: [{ effect: "corrected", id: "x", kind: "index-has-key" }, { effect: "corrected", id: "y" }] });
    return md.includes("Constraint items: corrected: `x`, kind `index-has-key`; corrected: `y`.") || md;
  });

  const templateText = () => readText(root, TEMPLATE_FILE)!;
  const fillWith = (template: string) => reportMarkdown(report(e1), info, markdownInputs({ template }));
  test("STO-121.01: a kind with another definition is in the introduction, before the summary", () => {
    const files = reportSpecs();
    const file = "openspec/specs/contract-store/spec.md";
    files[file] = files[file].replace("NIST sets no rule, and the contract chooses one.", "Another definition of fills-silence.");
    const parsed = readDefinitions(files, schema);
    const out = reportMarkdown(report(e1), info, markdownInputs({ definitions: parsed.value!, links: requirementLinks(files) }));
    const md = out.markdown ?? "";
    const at = md.indexOf("Another definition of fills-silence.");
    return (parsed.failures.length === 0 && at >= 0 && at < md.indexOf("## Summary")) || JSON.stringify(out);
  });
  test("STO-121: each status text of STO-096 is in the introduction", () => {
    const md = markdown(e1);
    const intro = md.slice(0, md.indexOf("## Summary"));
    const lines = ["1. `open`: the contract departs.", "2. `resolved-upstream`: an upstream fix ended the departure.", "3. `retired`: another cause ended the departure."];
    return lines.every((line) => intro.includes(line)) || intro;
  });
  test("STO-121: a list of STO-093 without omits fails and names STO-093", () => {
    const files = reportSpecs();
    const file = "openspec/specs/contract-store/spec.md";
    files[file] = files[file]
      .split("\n")
      .filter((line) => !line.startsWith("5. `omits`:"))
      .join("\n");
    const parsed = readDefinitions(files, schema);
    return parsed.failures.some((failure) => failure.includes("STO-093")) || JSON.stringify(parsed.failures);
  });
  test("STO-121: an unknown placeholder fails with its line", () => {
    const out = fillWith(templateText().replace("{{upstream-none}}", "{{unknown}}"));
    return (out.markdown === undefined && out.failures.some((f) => f.startsWith(`${TEMPLATE_FILE}:`) && f.includes("unknown placeholder `unknown`"))) || JSON.stringify(out);
  });
  test("STO-121: a block that is missing fails and names the block", () => {
    const out = fillWith(templateText().replace("   {{kinds}}\n", ""));
    return (out.markdown === undefined && out.failures.some((f) => f.includes("block `kinds`") && f.includes("0 times"))) || JSON.stringify(out);
  });
  test("STO-121: a block that occurs twice fails and names the block", () => {
    const out = fillWith(`${templateText()}\n{{kinds}}\n`);
    return (out.markdown === undefined && out.failures.some((f) => f.includes("block `kinds`") && f.includes("2 times"))) || JSON.stringify(out);
  });
  test("STO-121: a block with other text on its line fails with the line", () => {
    const out = fillWith(templateText().replace("   {{kinds}}", "   {{kinds}} extra"));
    return (out.markdown === undefined && out.failures.some((f) => f.startsWith(`${TEMPLATE_FILE}:`) && f.includes("other text"))) || JSON.stringify(out);
  });
  test("STO-121: an unknown requirement identifier fails with its line", () => {
    const out = fillWith(templateText().replace("NIST sources\n", "NIST sources {{STO-999}}\n"));
    return (out.markdown === undefined && out.failures.some((f) => f.startsWith(`${TEMPLATE_FILE}:`) && f.includes("STO-999") && f.includes("no main spec"))) || JSON.stringify(out);
  });
  test("STO-121: a requirement placeholder links to the heading of the requirement", () => {
    const out = fillWith(templateText().replace("NIST sources\n", "NIST sources {{STO-092}}\n"));
    const md = out.markdown ?? "";
    const intro = md.slice(0, md.indexOf("## Summary"));
    return (out.markdown !== undefined && intro.includes("[STO-092](../openspec/specs/contract-store/spec.md#requirement-sto-092-")) || JSON.stringify(out);
  });
  test("STO-121: an empty block leaves no run of two blank lines", () => {
    const md = markdown(e1);
    return (!/\n\n\n/.test(md) && md.endsWith("## Resolved and retired entries\n")) || JSON.stringify(md.slice(-120));
  });
  test("STO-121: the template and the main spec of the repository give an introduction without failures", () => {
    const files = readRepository(root, [SPEC_IDS, CONDITIONAL, LEDGER_FILE]);
    const repoSchema = JSON.parse(fs.readFileSync(SCHEMA_FILE, "utf8")) as object;
    const parsed = readDefinitions(files, repoSchema);
    const repoInfo = requirementInfo(files);
    const out = reportMarkdown(buildReport(readLedger(), repoInfo), repoInfo, {
      template: readText(root, TEMPLATE_FILE),
      definitions: parsed.value ?? { kinds: [], statuses: [] },
      links: requirementLinks(files),
    });
    const md = out.markdown ?? "";
    const intro = md.slice(0, md.indexOf("## Summary"));
    const expected = [
      "### Who reads it",
      "### How to read an entry",
      "### When it changes",
      "### Where to go next",
      "openspec/oscal-departures.yaml",
      "[`oscal-departures.json`](oscal-departures.json)",
      "https://github.com/cairn-proofs/oscal-bindings-specs/blob/main/CONTRIBUTING.md#find-oscal-facts",
    ];
    return (parsed.failures.length === 0 && out.failures.length === 0 && expected.every((text) => intro.includes(text)) &&
      !intro.includes("](../openspec/oscal-departures") && !intro.includes("contract-store/spec.md")) ||
      JSON.stringify({ parsed: parsed.failures, out: out.failures, intro });
  });
  test("STO-121: the fill is literal", () => {
    const md = markdown(entry({ id: "D-009", requirements: ["PRS-001"], difference: "A $` and {{kinds}} stays." }));
    const body = md.slice(md.indexOf("### D-009"));
    return body.includes("A $` and {{kinds}} stays.") || body;
  });
  test("STO-121: a spec list that differs from the schema enum fails", () => {
    const changed = JSON.parse(JSON.stringify(schema)) as { definitions: { entry: { properties: { kind: { enum: string[] } } } } };
    changed.definitions.entry.properties.kind.enum = [...changed.definitions.entry.properties.kind.enum].reverse();
    const failures = readDefinitions(reportSpecs(), changed).failures;
    return (failures.length === 1 && failures[0].includes("STO-093") && failures[0].includes("the ledger schema has the kinds")) || JSON.stringify(failures);
  });

  test("STO-121: a missing template fails and names the template file", () => {
    const out = reportMarkdown(report(e1), info, markdownInputs({ template: undefined }));
    return (out.markdown === undefined && out.failures.length === 1 && out.failures[0] === `${TEMPLATE_FILE} is missing`) || JSON.stringify(out);
  });
  test("STO-121: a missing contract-store spec fails and names STO-093 and STO-096", () => {
    const files = reportSpecs();
    delete files[CONTRACT_STORE_SPEC];
    const parsed = readDefinitions(files, schema);
    const expected = [`${CONTRACT_STORE_SPEC}: STO-093 is missing.`, `${CONTRACT_STORE_SPEC}: STO-096 is missing.`];
    return (parsed.value === undefined && JSON.stringify(parsed.failures) === JSON.stringify(expected)) || JSON.stringify(parsed);
  });
  test("STO-121: a missing STO-093 requirement fails and names STO-093", () => {
    const files = reportSpecs();
    files[CONTRACT_STORE_SPEC] = files[CONTRACT_STORE_SPEC].replace("### Requirement: STO-093 ", "### Requirement: STO-993 ");
    const parsed = readDefinitions(files, schema);
    return (parsed.value === undefined && parsed.failures.length === 1 && parsed.failures[0] === `${CONTRACT_STORE_SPEC}: STO-093 is missing.`) || JSON.stringify(parsed);
  });
  test("STO-121: a missing STO-096 requirement fails and names STO-096", () => {
    const files = reportSpecs();
    files[CONTRACT_STORE_SPEC] = files[CONTRACT_STORE_SPEC].replace("### Requirement: STO-096 ", "### Requirement: STO-996 ");
    const parsed = readDefinitions(files, schema);
    return (parsed.value === undefined && parsed.failures.length === 1 && parsed.failures[0] === `${CONTRACT_STORE_SPEC}: STO-096 is missing.`) || JSON.stringify(parsed);
  });
  test("STO-121: a definition item continues on an indented line", () => {
    const files = reportSpecs();
    files[CONTRACT_STORE_SPEC] = files[CONTRACT_STORE_SPEC].replace(
      "1. `fills-silence`: NIST sets no rule, and the contract chooses one.",
      "1. `fills-silence`: NIST sets no rule,\n   and the contract chooses one.",
    );
    const parsed = readDefinitions(files, schema);
    const text = parsed.value?.kinds.find((item) => item.name === "fills-silence")?.text;
    return (parsed.failures.length === 0 && text === "NIST sets no rule, and the contract chooses one.") || JSON.stringify(parsed);
  });
  test("STO-121: a status list that differs from the schema enum fails", () => {
    const changed = JSON.parse(JSON.stringify(schema)) as { definitions: { entry: { properties: { status: { enum: string[] } } } } };
    changed.definitions.entry.properties.status.enum = [...changed.definitions.entry.properties.status.enum].reverse();
    const failures = readDefinitions(reportSpecs(), changed).failures;
    return (failures.length === 1 && failures[0].includes("STO-096") && failures[0].includes("the ledger schema has the statuses")) || JSON.stringify(failures);
  });
  test("STO-121: an empty block in the middle removes the blank line after it", () => {
    const template = [
      "# T",
      "",
      "{{kind-counts}}",
      "",
      "{{status-counts}}",
      "",
      "{{kinds}}",
      "",
      "{{statuses}}",
      "",
      "{{by-kind}}",
      "",
      "{{by-requirement}}",
      "",
      "{{by-capability}}",
      "",
      "{{open-entries}}",
      "",
      "## Resolved and retired entries",
      "",
      "{{other-entries}}",
      "",
      "## After",
      "",
    ].join("\n");
    const out = reportMarkdown(report(e1), info, markdownInputs({ template }));
    const md = out.markdown ?? "";
    return (out.failures.length === 0 && md.includes("## Resolved and retired entries\n\n## After\n") && !/\n\n\n/.test(md)) || JSON.stringify(out);
  });
  test("STO-121: the kind and status lists hold the text of STO-093 and STO-096", () => {
    const md = markdown(e1);
    const intro = md.slice(0, md.indexOf("## Summary"));
    const kindText = intro.split("2. Kind: how the contract departs.\n")[1]?.split("3. Status:")[0];
    const statusText = intro.split("3. Status: whether the departure continues.\n")[1]?.split("4. OSCAL release:")[0];
    const kinds = [
      "1. `fills-silence`: NIST sets no rule, and the contract chooses one.",
      "2. `corrects-defect`: a NIST source is defective, and the contract follows its intent.",
      "3. `chooses-between-sources`: NIST sources disagree, and the contract follows one of them.",
      "4. `restricts`: the contract is stricter than NIST.",
      "5. `omits`: the contract does not enforce a rule that NIST states.",
    ];
    const statuses = [
      "1. `open`: the contract departs.",
      "2. `resolved-upstream`: an upstream fix ended the departure.",
      "3. `retired`: another cause ended the departure.",
    ];
    const block = (lines: string[]) => `${lines.map((line) => `   ${line}`).join("\n")}\n`;
    return (kindText === block(kinds) && statusText === block(statuses)) || JSON.stringify({ kindText, statusText });
  });
  const repoIntro = (): string => {
    const files = readRepository(root, [SPEC_IDS, CONDITIONAL, LEDGER_FILE]);
    const repoSchema = JSON.parse(fs.readFileSync(SCHEMA_FILE, "utf8")) as object;
    const parsed = readDefinitions(files, repoSchema);
    const repoInfo = requirementInfo(files);
    const out = reportMarkdown(buildReport(readLedger(), repoInfo), repoInfo, {
      template: readText(root, TEMPLATE_FILE),
      definitions: parsed.value ?? { kinds: [], statuses: [] },
      links: requirementLinks(files),
    });
    const md = out.markdown ?? "";
    return md.split("\n## Summary\n")[0];
  };
  test("STO-121: the introduction states what a departure is and who reads it", () => {
    const flat = repoIntro().replace(/\s+/g, " ");
    const expected = [
      "A departure is a place where the contract gives a result that a tool that follows the NIST sources of OSCAL would not give",
      "Binding authors.",
      "A binding that follows the NIST sources instead fails each corpus case that tests the departure. The corpus does not test each entry.",
      "Authors of other OSCAL tools.",
      "NIST. The upstream report of an entry asks NIST to fix a source or to state a rule.",
    ];
    return expected.every((text) => flat.includes(text)) || flat;
  });
  test("STO-121: the introduction explains each member of an entry", () => {
    const intro = repoIntro();
    const labels = ["Identifier", "Kind", "Status", "OSCAL release", "Requirements", "NIST sources", "Follows", "Upstream", "Constraint items", "Difference", "Reason"];
    const missing = labels.filter((label, i) => !intro.includes(`${i + 1}. ${label}:`));
    const capabilities =
      "The tables by requirement and by capability list the entry in the row of each such requirement and of the capability of each such requirement.";
    return (missing.length === 0 && intro.replace(/\s+/g, " ").includes(capabilities)) || JSON.stringify({ missing, intro });
  });
  test("STO-121: the introduction states when the data changes", () => {
    const flat = repoIntro().replace(/\s+/g, " ");
    const expected = [
      "The data of the report changes through an OpenSpec change that edits the ledger or the main specs.",
      "An entry stays in the report when its departure ends.",
    ];
    return expected.every((text) => flat.includes(text)) || flat;
  });
  test("STO-104: the description is one line", () => {
    const description = report().description;
    return (!description.includes("\n") && !description.includes("\r")) || JSON.stringify(description);
  });

  // The release notes.
  const noteLedger = (...entries: Array<Record<string, unknown>>) => ledgerOf(...entries.map(clean));
  const fakeReleaseGit = (over: Partial<ReleaseGit> & { files?: Record<string, string> }): ReleaseGit => ({
    isShallow: () => false,
    tags: () => ["v0.1.0+oscal.1.2.3", "v0.2.0+oscal.1.2.3"],
    onMain: () => true,
    show: (ref, file) => (over.files?.[`${ref}:${file}`] === undefined ? undefined : Buffer.from(over.files[`${ref}:${file}`])),
    list: () => [],
    ...over,
  });
  const baseFile = (...entries: Array<Record<string, unknown>>) => ({ [`v0.2.0+oscal.1.2.3:${LEDGER_FILE}`]: YAML.stringify(doc(...entries.map(clean))) });
  test("STO-106.01: a new entry and a changed status are listed", () => {
    const git = fakeReleaseGit({ files: baseFile(entry({ id: "D-001" })) });
    const text = notesFor(git, "0.3.0+oscal.1.2.3", noteLedger(entry({ id: "D-001", status: "resolved-upstream" }), entry({ id: "D-009", requirements: ["PRR-012"] })));
    return (
      (text.includes("1. `D-001`:\n   1. The status changed from `open` to `resolved-upstream`.") &&
        text.includes("2. `D-009` is new (restricts, PRR-012).") &&
        text.includes("`v0.2.0+oscal.1.2.3`")) ||
      text
    );
  });
  test("STO-106.01: a changed difference, reason and upstream are listed", () => {
    const git = fakeReleaseGit({ files: baseFile(entry()) });
    const text = notesFor(git, "0.3.0+oscal.1.2.3", noteLedger(entry({ difference: "d", reason: "r", upstream: oscalIssue, "upstream-reason": undefined })));
    return (text.includes("The difference changed.") && text.includes("The reason changed.") && text.includes("The upstream changed.")) || text;
  });
  test("STO-106.02: a ledger with no change gives the sentence that no departure changed", () => {
    const git = fakeReleaseGit({ files: baseFile(entry()) });
    return notesFor(git, "0.3.0+oscal.1.2.3", noteLedger(entry())).endsWith("No departure changed.\n");
  });
  test("STO-106.03: a shallow clone fails and does not list each entry as new", () => {
    try {
      notesFor(fakeReleaseGit({ isShallow: () => true }), "0.3.0+oscal.1.2.3", noteLedger(entry()));
      return false;
    } catch (error) {
      return (error as Error).message.includes("shallow") || (error as Error).message;
    }
  });
  test("STO-106: the base tag has the highest precedence below VERSION, on main", () => {
    const git = fakeReleaseGit({
      tags: () => ["v0.3.0+oscal.1.2.3", "v0.2.0+oscal.1.2.3", "v0.2.5+oscal.1.2.3", "v0.2.9+oscal.1.2.3", "not-a-tag"],
      onMain: (tag) => tag !== "v0.2.9+oscal.1.2.3",
    });
    return baseTag(git, parseVersion("0.3.0+oscal.1.2.3")!)?.text === "0.2.5+oscal.1.2.3";
  });
  test("STO-106: without a base tag or a ledger at it, each entry is new", () => {
    const none = notesFor(fakeReleaseGit({ tags: () => [] }), "0.1.0+oscal.1.2.3", noteLedger(entry()));
    const noFile = notesFor(fakeReleaseGit({}), "0.3.0+oscal.1.2.3", noteLedger(entry()));
    return (none.includes("No earlier release exists.") && none.includes("`D-001` is new") && noFile.includes("`D-001` is new") && noFile.includes("v0.2.0+oscal.1.2.3")) || JSON.stringify([none, noFile]);
  });

  test("extra: STO-092: valid ledger text parses with no failure", () => {
    const parsed = parseLedger(YAML.stringify(doc(entry())), schema);
    return (parsed.failures.length === 0 && parsed.ledger?.entries.length === 1 && parsed.ledger.entries[0].id === "D-001") || JSON.stringify(parsed);
  });
  test("extra: STO-092: malformed YAML fails and gives no ledger", () => {
    const parsed = parseLedger("format: 1\nentries: [\n", schema);
    return (parsed.ledger === undefined && parsed.failures.length === 1 && parsed.failures[0].startsWith(`${LEDGER_FILE}: `)) || JSON.stringify(parsed);
  });
  test("extra: STO-008.02: a corrected item with an OSCAL issue passes", () => {
    const e = without(entry({ upstream: oscalIssue, constraints: [{ effect: "corrected", id: "x" }] }), "upstream-reason");
    const failures = schemaFailures(e);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("extra: STO-098.02: two ledger entries are merged before the duplicate check", () => {
    const id = "oscal-diagram-datatype-uri-reference";
    const out = exclusionsFrom(
      ledgerOf(
        entry({ id: "D-001", constraints: [{ effect: "excluded", id }] }),
        entry({ id: "D-002", constraints: [{ effect: "excluded", id }] }),
      ),
      list,
      "1.2.3",
    );
    const failures = checkItems(out, resolver.constraints("1.2.3"));
    return (out.excluded.length === 2 && failures.some((f) => f.startsWith("[duplicate]") && f.includes(id))) || JSON.stringify({ out, failures });
  });
  test("extra: STO-096: a base ledger with invalid YAML fails", () => {
    const failures = checkIdentifiers("entries: [\n", ledgerOf(entry({ id: "D-003" })));
    return (failures.length === 1 && failures[0].includes("at the base ref is not valid YAML")) || JSON.stringify(failures);
  });
  test("extra: STO-096: base ledger entries of the wrong shape fail without a throw", () => {
    const current = ledgerOf(entry({ id: "D-003" }));
    const bad = ["entries: 3\n", "entries:\n  D-003: open\n", "{}\n", "entries: [1]\n", "entries: [null]\n"];
    const problems = bad.flatMap((text) => {
      try {
        const failures = checkIdentifiers(text, current);
        return failures.length > 0 && failures.every((f) => f.includes("at the base ref")) ? [] : [`accepted ${JSON.stringify(text)}: ${JSON.stringify(failures)}`];
      } catch (error) {
        return [`threw for ${JSON.stringify(text)}: ${(error as Error).message}`];
      }
    });
    return problems.length === 0 || JSON.stringify(problems);
  });
  test("extra: STO-100.02: an extra identifier with the value false fails", () => {
    const failures = checkClassification(inputs({ ...all, "STO-053": false }));
    return (failures.length === 1 && failures[0].includes("STO-053")) || JSON.stringify(failures);
  });
  test("extra: STO-100: a missing classification file fails", () => {
    const parsed = parseClassification(undefined);
    return (parsed.value === undefined && parsed.failures.length === 1 && parsed.failures[0] === `${CLASSIFICATION_FILE} is missing`) || JSON.stringify(parsed);
  });
  test("extra: STO-100: malformed classification YAML fails without a value", () => {
    const parsed = parseClassification("classification: [\n");
    return (parsed.value === undefined && parsed.failures.length === 1 && parsed.failures[0].startsWith(`${CLASSIFICATION_FILE}: `)) || JSON.stringify(parsed);
  });
  test("extra: STO-100: wrong classification member types fail without a value", () => {
    const bad = ["classification: []\nmissing-source: []\n", "classification: {}\nmissing-source: {}\n", "{}\n"];
    const outcomes = bad.map((text) => parseClassification(text));
    return outcomes.every((p) => p.value === undefined && p.failures.length > 0) || JSON.stringify(outcomes);
  });
  test("extra: STO-104: a report entry preserves each ledger member and its capabilities", () => {
    const source = entry({
      id: "D-010",
      requirements: ["ELV-001", "CNS-001"],
      kind: "chooses-between-sources",
      "nist-source": [
        { constraint: "oscal-diagram-datatype-uri-reference" },
        { constraint: { id: "oscal-index-system-implementation-component-uuid-service", kind: "index-has-key" } },
        { constraint: { module: "oscal-mapping-common", definition: "field:relationship", kind: "allowed-values" } },
        { schema: "#/definitions/URIReferenceDatatype" },
        { metaschema: { module: "oscal-profile", definition: "assembly:merge" } },
        { "nist-requirement": "req-merge-keep" },
        { url: "https://example.org/source" },
      ],
      follows: [{ url: "https://example.org/followed" }],
      difference: "Another difference.",
      reason: "Another reason.",
      status: "resolved-upstream",
      constraints: [{ effect: "cannot-fail", id: "x" }, { effect: "corrected", id: "y" }],
    });
    const expected = {
      id: "D-010",
      requirements: ["ELV-001", "CNS-001"],
      kind: "chooses-between-sources",
      "oscal-release": "1.2.3",
      "nist-source": source["nist-source"],
      follows: source.follows,
      difference: "Another difference.",
      reason: "Another reason.",
      upstream: "none",
      "upstream-reason": "No report exists.",
      status: "resolved-upstream",
      constraints: source.constraints,
      capabilities: ["constraint-validation", "element-validation"],
    };
    const actual = report(source).entries[0];
    return JSON.stringify(actual) === JSON.stringify(expected) || JSON.stringify({ expected, actual });
  });
  test("extra: STO-104: the JSON report has the canonical whitespace and final line feed", () => {
    const text = reportJson({ format: FORMAT, description: REPORT_DESCRIPTION, entries: [] });
    const expected = `{\n  "format": 1,\n  "description": ${JSON.stringify(REPORT_DESCRIPTION)},\n  "entries": []\n}\n`;
    return text === expected || JSON.stringify(text);
  });
  test("extra: STO-105: the summary holds every kind and status in order", () => {
    const md = markdown(e1, e2, e3);
    const section = md.slice(md.indexOf("## Summary"), md.indexOf("## By kind"));
    const rows = [
      "| `fills-silence` | 0 |",
      "| `corrects-defect` | 1 |",
      "| `chooses-between-sources` | 1 |",
      "| `restricts` | 1 |",
      "| `omits` | 0 |",
      "| `open` | 2 |",
      "| `resolved-upstream` | 0 |",
      "| `retired` | 1 |",
    ];
    const at = rows.map((row) => section.indexOf(row));
    return at.every((n, i) => n >= 0 && (i === 0 || n > at[i - 1])) || section;
  });
  test("extra: STO-105: the requirement index links every named requirement of each entry", () => {
    const e4 = entry({ id: "D-004", requirements: ["CNS-001", "PRS-001"] });
    const md = markdown(e1, e4);
    const section = md.slice(md.indexOf("## By requirement"), md.indexOf("## By capability"));
    const row = (id: string) => section.split("\n").find((line) => line.startsWith(`| [${id}]`)) ?? "";
    return (
      (row("CNS-001").endsWith("| [D-002](#d-002), [D-004](#d-004) |") &&
        row("ELV-001").endsWith("| [D-002](#d-002) |") &&
        row("PRS-001").endsWith("| [D-004](#d-004) |")) ||
      section
    );
  });
  test("extra: STO-106: an invalid VERSION fails", () => {
    try {
      const text = notesFor(fakeReleaseGit({}), "nope", noteLedger(entry()));
      return `returned ${JSON.stringify(text)}`;
    } catch (error) {
      return (error as Error).message === 'VERSION "nope" is not a version' || (error as Error).message;
    }
  });
  test("extra: STO-106: a base ledger with invalid YAML fails without notes", () => {
    const git = fakeReleaseGit({ files: { [`v0.2.0+oscal.1.2.3:${LEDGER_FILE}`]: "entries: [\n" } });
    try {
      const text = notesFor(git, "0.3.0+oscal.1.2.3", noteLedger(entry()));
      return `returned ${JSON.stringify(text)}`;
    } catch (error) {
      return (error as Error).message.includes("is not valid YAML") || (error as Error).message;
    }
  });
  test("extra: STO-106: a base ledger with malformed entries fails instead of listing each entry as new", () => {
    const bad = ["format: 1\nentries: [1]\n", "format: 1\nentries: [{}]\n", "format: 1\nentries: [null]\n"];
    const problems = bad.flatMap((text) => {
      const git = fakeReleaseGit({ files: { [`v0.2.0+oscal.1.2.3:${LEDGER_FILE}`]: text } });
      try {
        return [`returned notes for ${JSON.stringify(text)}: ${notesFor(git, "0.3.0+oscal.1.2.3", noteLedger(entry()))}`];
      } catch {
        return [];
      }
    });
    return problems.length === 0 || JSON.stringify(problems);
  });
  // A base ledger is history. A later change of the JSON Schema does not apply to it.
  const oldEntry = "id: D-001, status: open, difference: The difference., reason: The reason., upstream: none, legacy: x";
  test("extra: STO-096: a base entry that does not meet the current schema passes", () => {
    const failures = checkIdentifiers("format: 1\nentries: [{ id: D-001, legacy: x }]\n", ledgerOf(entry()));
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("extra: STO-106: a base entry that does not meet the current schema is compared", () => {
    const git = fakeReleaseGit({ files: { [`v0.2.0+oscal.1.2.3:${LEDGER_FILE}`]: `format: 1\nentries: [{ ${oldEntry} }]\n` } });
    const text = notesFor(git, "0.3.0+oscal.1.2.3", noteLedger(entry()));
    return text.endsWith("No departure changed.\n") || text;
  });
  test("extra: STO-106: a base entry without a member that the notes compare fails", () => {
    const git = fakeReleaseGit({ files: { [`v0.2.0+oscal.1.2.3:${LEDGER_FILE}`]: "format: 1\nentries: [{ id: D-001 }]\n" } });
    try {
      return `returned ${JSON.stringify(notesFor(git, "0.3.0+oscal.1.2.3", noteLedger(entry())))}`;
    } catch (error) {
      return (error as Error).message.includes("entries[0].status") || (error as Error).message;
    }
  });
  test("extra: STO-106: the notes say that the base tag has no ledger", () => {
    const text = notesFor(fakeReleaseGit({}), "0.3.0+oscal.1.2.3", noteLedger(entry()));
    return text.includes("The release `v0.2.0+oscal.1.2.3` has no ledger, so each departure is new.") || text;
  });
  test("extra: STO-106: the changes of the 10th item stay inside the item", () => {
    const ids = Array.from({ length: 10 }, (_, i) => `D-0${String(i + 1).padStart(2, "0")}`);
    const git = fakeReleaseGit({ files: baseFile(...ids.map((id) => entry({ id }))) });
    const text = notesFor(git, "0.3.0+oscal.1.2.3", noteLedger(...ids.map((id) => entry({ id, reason: "r" }))));
    return (text.includes("1. `D-001`:\n   1. The reason changed.") && text.includes("10. `D-010`:\n    1. The reason changed.")) || text;
  });
  test("extra: STO-092: a schema failure names the member that is wrong", () => {
    const extra = schemaFailures(entry({ extra: 1 }));
    const reason = schemaFailures(entry({ upstream: oscalIssue }));
    return (extra.some((f) => f.includes("(extra)")) && reason.some((f) => f.includes("/upstream-reason"))) || JSON.stringify([extra, reason]);
  });
  test("extra: STO-097: a kind beside an id fails for an excluded or cannot-fail item", () => {
    const e = (effect: string, kind: string) => without(entry({ upstream: oscalIssue, constraints: [{ effect, id: "x", kind }] }), "upstream-reason");
    const rejected = ["excluded", "cannot-fail"].map((effect) => schemaFailures(e(effect, "expect")));
    return (rejected.every((f) => f.some((m) => m.includes("/constraints/0/kind"))) && schemaFailures(e("corrected", "index-has-key")).length === 0 && schemaFailures(e("corrected", "matches")).length === 0) || JSON.stringify(rejected);
  });
  test("extra: STO-099: a pointer to a string resolves, and a member that the node does not hold fails", () => {
    const string = checkEntries(withSource({ schema: "#/definitions/URIReferenceDatatype/format" }), resolver);
    const absent = checkEntries(withSource({ schema: "#/definitions/oscal-complete-oscal-profile:merge/anyOf/length" }), resolver);
    return (string.length === 0 && absent.length === 1) || JSON.stringify([string, absent]);
  });
  test("extra: STO-106: a git tag read error fails without notes", () => {
    const git = fakeReleaseGit({
      tags: () => {
        throw new Error("git tag failed");
      },
    });
    try {
      const text = notesFor(git, "0.3.0+oscal.1.2.3", noteLedger(entry()));
      return `returned ${JSON.stringify(text)}`;
    } catch (error) {
      return (error as Error).message.includes("git tag failed") || (error as Error).message;
    }
  });

  let failed = 0;
  for (const [name, fn] of cases) {
    let out: boolean | string;
    try {
      out = fn();
    } catch (error) {
      out = `threw ${(error as Error).message}`;
    }
    const ok = out === true;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || out === false ? "" : `\n      ${out}`}`);
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "departures.ts") {
  const args = process.argv.slice(2);
  const outAt = args.indexOf("--out");
  if (args.includes("--self-test")) process.exit(selfTest());
  else if (args.includes("--write")) process.exit(write());
  else if (args.includes("--notes")) process.exit(notes(outAt >= 0 ? args[outAt + 1] : undefined));
  else process.exit(check());
}
