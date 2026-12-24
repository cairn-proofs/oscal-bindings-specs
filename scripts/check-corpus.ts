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
 * Checks the conformance corpus in corpus/<release>/ against its case index, cases.json. The checks use the vendored
 * schema and an independent JSON Schema validator, so the corpus does not depend on any one binding:
 *
 * 1. Each case is well-formed, and each case id is unique.
 * 2. Each error category has at least one case.
 * 3. Each file under documents/ and elements/ has a case.
 * 4. A round-trip input is valid against the schema, its source hash matches, and its expected file is its canonical
 *    form (docs/canonical-json.md).
 * 5. A parse input fails as its category states: not JSON, not UTF-8, not valid against the schema, or a JSON object
 *    with a duplicate key (PRS-020). A case that cites PRS-020.01 or PRS-020.02 has an input that is valid JSON for a
 *    reader that keeps one value, that has a duplicate key, and that conforms to the schema when it is read with the
 *    last value. A case that cites PRS-023.01 or PRS-023.02 has an input that is valid JSON, that has a lone surrogate
 *    escape and no duplicate key, and whose document, read with the lone surrogate kept, conforms to the schema and
 *    meets the constraint manifest.
 * 6. A typed-parse, parse-file, assessment-period, or validate-element case has the precondition its category needs.
 * 7. A yaml-round-trip input reads with the reference YAML reader (scripts/yaml-reader.ts), and the canonical form of
 *    its JSON text is its expected file. A yaml-round-trip case that copies a source names the expected file of a JSON
 *    round-trip case, and --write does not write that file. Each key of `expected-absent-keys` is absent from the input.
 * 8. The reference YAML reader rejects a yaml-parse input, and the notes of the case name the fault code. A
 *    yaml-parse-file case is checked as a parse-file case is (check 6), except that its category is not-found only. A
 *    yaml-parse-typed case is checked as a parse-typed case is, with the reference YAML reader reading its input.
 * 9. Each cited requirement or scenario identifier names a heading in the specs.
 * 10. No case has a `known-defects` field, and the index has no `defect-twins` field. Each binding keeps its own
 *     expected failures (STO-003).
 * 11. An `expected-max-failures` value is consistent with PRS-013: the case is a parse case, the value is an integer of
 *     1 or more and not less than `expected-min-failures`, an input whose root keys name one document type is not
 *     valid against the schema branch of that type, and an input with two or more root keys has no maximum.
 * 12. An assessment-period case has either `expected-category` or `expected-period`, not both and not neither. With
 *     `expected-category`, the input is not an Assessment Plan or Assessment Results. With `expected-period`, the input
 *     is a valid Assessment Plan or Assessment Results, and the canonical form of each bound that FAC-005 to FAC-007
 *     compute from it equals the value of the field. A bound that is empty is `null` in the field.
 * 13. The list of element-type names (ELV-002) is the kebab-case form of the `name` of each type in the naming
 *     manifest, in code-point order. No two types give the same name. An element-types case has no input, and its
 *     expected file is the canonical form of the list. A validate-element case with `expected-valid` names an element
 *     type in the list, and an unknown-element-type case names one that is not in the list.
 * 14. A builder case (build-hash, build-rlink, build-resource) has `arguments` and no input. A build-hash or build-rlink
 *     case has exactly one of `expected-element` and `expected-category`. A build-resource case has exactly one of
 *     `expected-uuid`, `expected-element`, and `expected-category`. The checker makes the element that the arguments
 *     give, and validates it against the schema: the hash definition, the rlink item schema, or the resource item
 *     schema. A hash gets the algorithm SHA-256 when it has none (BMB-001). A resource takes its `rlinks` as they are
 *     (BMB-003). A resource with no identifier and no key
 *     gets a fixed UUID, and its `uuid` is left out of the comparison (BMB-003). With `expected-element`, the element
 *     is valid, the canonical form of `expected-element` equals the canonical form of the element, and a build-resource
 *     case has no key and, with no identifier, no `uuid` in `expected-element`. With `expected-uuid`, the key is not
 *     empty, there is no identifier, and the UUID version 5 of the key (BMB-004) equals the value. With
 *     `expected-category`, the category is builder-error, and the case has one fault. For a hash or an rlink, the
 *     element is not valid. For a resource, the fault is one of these: an empty key with no identifier, a key with a
 *     valid identifier, or an element that is not valid. Only a builder case has `arguments` or `expected-element`.
 *     Only a build-resource case has `expected-uuid`.
 * 15. The BMB-004 namespace is the UUID version 5 of its URL in the URL namespace, the text of BMB-004 in the main spec
 *     contains the namespace, and docs/back-matter-keys.md contains the URL and the namespace.
 * 16. The `input-form` of a case is absent, `bytes`, or `path`. A round-trip, yaml-round-trip, or facade case can have
 *     `bytes` or `path`. A parse or yaml-parse case can have `bytes`. A case of any other operation has no `input-form`
 *     (README, Input forms). A facade case has exactly one of `expected` and `expected-category`. With `expected`, the
 *     input is valid against the schema, its only
 *     root key is `document-type`, `expected` is the expected file of a round-trip case, and `expected` is the canonical
 *     form of the input, so the body, the metadata, the OSCAL version, and the identifier that the facade reads come
 *     from a known document. With `expected-category`, the category is not-found, the form is `path`, and the input
 *     does not exist.
 * 17. A case field `expected-constraints` (STO-014) applies to a parse, validate-element, check-remote-constraints (rule
 *     22), or builder case. Its input
 *     conforms to the schema, and the reference evaluator (scripts/constraint-reference.ts) gives the failures that the
 *     field lists. Each item is an object with the strings `id` and `location` (CNS-024), and in a parse case the
 *     optional string `departure` (check 24). The lists of pairs are equal
 *     as multisets, so a pair that occurs more than once in the failures occurs as often in the field. A parse input that conforms to the schema, a validate-element input
 *     with `expected-valid` false that conforms to it, and a builder element that conforms to it and fails the manifest
 *     need the field. Each reportable entry of the constraint manifest has a case whose input fails it. No input that a
 *     case expects to be valid, and no element that a builder case expects, fails an entry.
 * 18. A case field `expected-locations` (PRS-021, PRS-022, ELV-006) lists the Normalized Path (RFC 9535) of each fault of
 *     the schema, with each repeat. A parse case with `expected-max-failures` whose input names one document type, and a
 *     validate-element case whose input fails the schema, need the field. No other case has it, and no case has it with
 *     `expected-constraints`. The number of items is not less than `expected-min-failures` and not more than
 *     `expected-max-failures`. The list equals, as a multiset, the faults that the checker derives from the errors of the
 *     validator of the root key (or of the element type): it drops the errors of a union branch that the object does not
 *     select (PRS-014) and the errors with the keyword anyOf, oneOf or if, it counts one fault for each `required` error
 *     and each `additionalProperties` error and one for each other node with an error, and it writes each location as a
 *     Normalized Path. A location of an element starts with `$[0]`.
 *
 * 19. Each pair `a>b` in `required-keys.json` is used by a JSON document in `documents/valid/` (STO-005): the key `b` is
 *     a member of an object that is the value of the key `a`, or of an item of an array that is the value of `a`.
 *
 * 20. A resolve-import, resolve-link or resolve-document-link case (REF-001 to REF-016) has the fields of README,
 *     Operations, and one expected result. Its `input` is valid against the schema and meets the constraint manifest. The reference resolver
 *     (scripts/reference-resolver.ts) runs it with the resolver table of the case, and its result equals the expected
 *     result: the category, the base URI and the canonical form of the target, or the resource of a link. For a
 *     resolve-import or resolve-document-link case, the list of URIs that the resolver gets equals `expected-requests`. A case with no `yaml`
 *     field runs with each value of the YAML flag, and the two results and the two request lists are equal. A target that
 *     the case returns is valid against the schema and meets the constraint manifest. Each `input` of the table is a file
 *     that the case uses. The `sha256` of a `source` matches the input. Only these three operations have the fields
 *     `reference`, `base-uri`, `resolver`, `yaml`, `expected-base-uri` and `expected-requests`. A resolve-document-link
 *     case has the fields of a resolve-import case, and its `reference` is the Normalized Path of a `link`. `--write`
 *     writes the `expected` file of a resolve-import or resolve-document-link case, unless a round-trip case owns it.
 *
 * 21. A resolve-profile case (profile-resolution capability) has the fields of README, Operations, and one expected
 *     result. The reference profile resolver (scripts/profile-resolver.ts) runs it, and its category or canonical catalog,
 *     and its request list, equal the expected ones. A resolved catalog is valid against the schema only.
 *
 * 22. A check-remote-constraints case (CNS-028 to CNS-030) has the fields of a resolve-document-link case, with no
 *     `reference`, `expected`, `expected-base-uri` or `timestamp`, and with the boolean `strict`. `expected-requests` is
 *     optional. It has exactly one of `expected-constraints`, a list that can be empty, and `expected-category`. Its input
 *     is valid against the schema and meets the constraint manifest without the remote keys. The checker runs the
 *     operation with the manifest evaluator (scripts/constraints-manifest.ts) and with the reference evaluator
 *     (scripts/constraint-reference.ts), each with the resolver table of the case. The two results are equal, and each
 *     equals the expected failures or category, and the expected requests when the case lists them. A case with no `yaml`
 *     field runs with each value of the YAML flag, and the results are equal. `--write` writes nothing for it.
 *
 * 23. A case field `expected-version-property` (PRS-027) is on a parse or yaml-parse case with `expected-category`. It is
 *     `null`, or an object with the strings `declared` and `release`, and `release` is the `oscal-release` of the index. For
 *     a parse case, it is `null` when the input is not JSON text with no fault of PRS-020 or PRS-023, has no declared
 *     version (PRS-025), or declares the active release. For a yaml-parse case, the declared version is the one of the
 *     JSON text of YML-005, and it is `null` when that text has no declared version or declares the active release.
 *     Otherwise `declared` is the declared version of the input.
 *
 * 24. The departure of each failure of a parse case (STO-112, ERR-017). A constraint failure has the `departure` of the
 *     entry of the constraint manifest, and an object of `expected-constraints` states it (`departure`), so the triples
 *     of `id`, `location` and `departure` are equal as multisets. A fault of the schema has a departure when the
 *     vendored schema as NIST writes it, with no `format` check, accepts the value (PRS-030): the case field
 *     `expected-departures` lists the `location` and the `departure` of each such fault. The checker derives the list
 *     (`schemaDepartures`): a fault of the validator of the contract that the schema as NIST writes it does not give is
 *     the fault of a rule of the contract, and `CONTRACT_RULES` maps each such rule to a requirement. The departure is
 *     the first `id`, in `id` order, of the `departures` that `openspec/requirements.json` holds for the requirements
 *     of the fault. A fault at a union that the vendored schema accepts takes the requirements of the faults under it. A
 *     fault that no row of `CONTRACT_RULES` explains fails the case. The field is on a parse case with
 *     `expected-locations`, and each `location` is an item of `expected-locations`. The checker derives the departures of
 *     each parse input of one document type, also for a case without `expected-max-failures`: a case without the field
 *     states that no fault of its input carries one (`parseInputFaults`).
 *
 * 25. The document register and the index (STO-117 to STO-120). `document-register.yaml` has one entry for each document
 *     that a person writes, and the entries meet the rules of their origin and fault (scripts/corpus-index.ts). A
 *     `README.md` under `documents/` and `elements/` is not a document. The `README.md` of each directory equals the
 *     index that the generator renders from the register and `cases.json`. `--write` writes the index, when the register
 *     has no failure.
 *
 * 26. A report case has exactly one of `expected-constraints` and `expected-category`. The first has `expected`, and the
 *     second has none. A typed report case has `document-type`, and each other report case has none. The category is one
 *     that the operation accepts. A YAML report case names the expected file of a round-trip case or a JSON report case.
 *     With `expected-constraints`, the input conforms to the schema, and the reference evaluator gives the listed
 *     failures and their departures. The `expected` file is the canonical form of the input JSON text, or of the JSON
 *     text of the reference YAML reader. `--write` writes `expected` only for a JSON report case whose expected file
 *     does not belong to a round-trip case. The document of a typed case has the root key `document-type`. A
 *     `parse-report` case with `parse-error` has an input that is not UTF-8, is not JSON, or does not conform to the
 *     schema. An input that is not UTF-8 has the form `bytes`. A `yaml-parse-report` case with `parse-error` is rejected
 *     by the reference YAML reader. A file case with a category tests the condition of its path. A typed case with
 *     `document-type-mismatch` is valid against the schema, fails no constraint entry, and has another root type.
 *
 * The validator of a document (`loadSchema`) also applies PRS-026. A parse input with a declared version of another major
 * version is not valid, and its fault is at the value of `oscal-version`. That value is one fault of PRS-021 item 1, also
 * when it fails the schema too. A parse case lists that location in `expected-locations`.
 *
 *   npm run corpus:check          check the corpus
 *   npm run corpus:write           regenerate each expected file, then check
 *   npm run corpus:self-test       run the self-tests of the rules
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { Ajv, type ErrorObject, type ValidateFunction } from "ajv";

import { assertNoDuplicateKeys, canonicalize, findLoneSurrogateEscape, normalizeDatetime, parseStrict } from "./canonical-json.js";
import { addDatatypeFormats, correctDatePatterns, correctSchema, xsdRegExp } from "./datatype-rules.js";
import { CorpusConstraints, type EntryFailure, type RemoteRun } from "./corpus-constraints.js";
import type { Entry } from "./constraints-lib.js";
import { checkRegister, indexFailures, isDocumentName, parseRegister, REGISTER_FILE, renderIndex, type IndexCase, type Register, type RegisterEntry } from "./corpus-index.js";
import { declaredVersion, majorNumber, versionFault } from "./oscal-version.js";
import { isUri, resolveDocumentLink, resolveReference, type Resolution, type ResolverTable } from "./reference-resolver.js";
import { resolveProfile, type ProfileResolution } from "./profile-resolver.js";
import { checkSchemaForReader, readYaml } from "./yaml-reader.js";

const RELEASE = fs.readFileSync("VERSION", "utf8").trim().split("+oscal.")[1];
const ROOT = `corpus/${RELEASE}`;
const SCHEMA = `schemas/${RELEASE}/oscal_complete_schema.json`;
/** The requirement index of the contract store. Its `departures` members give the departure of a fault of the schema (STO-110). */
const REQUIREMENT_INDEX = "openspec/requirements.json";
const DOCUMENT_TYPES = [
  "catalog",
  "profile",
  "component-definition",
  "system-security-plan",
  "assessment-plan",
  "assessment-results",
  "plan-of-action-and-milestones",
  "mapping-collection",
];
/** The `expected-category` value that each report operation accepts (README, operation list). */
const REPORT_CATEGORIES: Record<string, string[]> = {
  "parse-report": ["parse-error"],
  "parse-report-file": ["not-found", "read-error"],
  "parse-report-typed": ["document-type-mismatch"],
  "yaml-parse-report": ["parse-error"],
  "yaml-parse-report-file": ["not-found"],
  "yaml-parse-report-typed": ["document-type-mismatch"],
};
/** The report form of each JSON and YAML parse operation (PRS-031, YML-012). */
const REPORT_OPERATIONS = Object.keys(REPORT_CATEGORIES);
const OPERATIONS = [
  "round-trip",
  "parse",
  "parse-typed",
  "parse-file",
  "assessment-period",
  "validate-element",
  "yaml-round-trip",
  "yaml-parse",
  "yaml-parse-file",
  "yaml-parse-typed",
  "element-types",
  "build-resource",
  "build-hash",
  "build-rlink",
  "facade",
  "resolve-import",
  "resolve-link",
  "resolve-document-link",
  "resolve-profile",
  "check-remote-constraints",
  ...REPORT_OPERATIONS,
];
const RESOLUTION_OPERATIONS = ["resolve-import", "resolve-link", "resolve-document-link", "resolve-profile", "check-remote-constraints"];
const BUILDERS = ["build-hash", "build-rlink", "build-resource"];
const ARGUMENT_FIELDS: Record<string, string[]> = {
  "build-hash": ["value", "algorithm"],
  "build-rlink": ["href", "media-type", "hashes"],
  "build-resource": ["key", "title", "identifier", "document-ids", "rlinks"],
};
/**
 * The values of `input-form` that a case of each operation can have (README, Input forms). A case of an operation that
 * is not a key has no `input-form`. An operation whose name ends with `-file` always gives the path to the binding.
 */
const INPUT_FORMS: Record<string, string[]> = {
  "round-trip": ["bytes", "path"],
  parse: ["bytes"],
  "parse-report": ["bytes"],
  "yaml-round-trip": ["bytes", "path"],
  "yaml-parse": ["bytes"],
  "yaml-parse-report": ["bytes"],
  facade: ["bytes", "path"],
};
/** True when a case of `operation` can have the `input-form` value `form`. Each operation can have no form. */
export function inputFormAllowed(operation: string, form: string | undefined): boolean {
  return form === undefined || (Object.hasOwn(INPUT_FORMS, operation) && INPUT_FORMS[operation].includes(form));
}
/**
 * Why a report case does not meet the field rules of PRS-031 or YML-012, or undefined when it does. Exactly one of
 * `expected-constraints` and `expected-category` is present. A result of constraints has `expected`, and a category
 * has none. A typed operation has `document-type`, and each other report operation has none. The category is one
 * of those that the operation accepts. A YAML report case names the expected file of a round-trip case or of a JSON
 * report case, so that its document equals the document of the JSON form. `twins` holds those expected files.
 */
export function reportCaseProblem(c: Case, twins: Set<string>): string | undefined {
  if (!REPORT_OPERATIONS.includes(c.operation)) return undefined;
  const hasConstraints = c["expected-constraints"] !== undefined;
  const category = c["expected-category"];
  const hasCategory = category !== undefined;
  if (hasConstraints === hasCategory)
    return `a ${c.operation} case needs exactly one of expected-constraints and expected-category`;
  if (hasConstraints && c.expected === undefined)
    return `a ${c.operation} case with expected-constraints needs expected`;
  if (hasCategory && c.expected !== undefined)
    return `a ${c.operation} case with expected-category has no expected`;
  const isTyped = c.operation === "parse-report-typed" || c.operation === "yaml-parse-report-typed";
  const hasDocumentType = c["document-type"] !== undefined;
  if (isTyped !== hasDocumentType)
    return isTyped ? `a ${c.operation} case needs document-type` : `a ${c.operation} case has no document-type`;
  if (hasCategory && !REPORT_CATEGORIES[c.operation].includes(category))
    return `a ${c.operation} case has the category ${REPORT_CATEGORIES[c.operation].join(" or ")}`;
  if (c.operation.startsWith("yaml-") && c.expected !== undefined && !twins.has(c.expected))
    return `${c.expected} is not the expected file of a round-trip case or a JSON report case`;
  return undefined;
}
interface Expectations {
  /** STO-014: the failures equal the `expected-constraints` of the case, and each failed entry counts as covered. */
  expectFailures: (c: Case, failures: EntryFailure[]) => void;
  /** STO-014: an input that the case expects to be valid fails no entry. */
  expectNone: (c: Case, failures: EntryFailure[]) => void;
}
/**
 * `entries` are the entries of the constraint manifest. In a parse case or a report case, the departure of a failure
 * is the `departure` of its entry, and `expected-constraints` states it (STO-112). Another case compares the pairs of
 * `id` and location only.
 */
function expectations(fail: (id: string, message: string) => void, covered: Set<number>, entries: Entry[] = []): Expectations {
  return {
    expectFailures: (c, failures) => {
      const hasDeparture = c.operation === "parse" || REPORT_OPERATIONS.includes(c.operation);
      const message = constraintMismatch(c["expected-constraints"], failures, hasDeparture ? (entry) => entries[entry]?.departure : undefined);
      if (message) fail(c.id, message);
      for (const f of failures) covered.add(f.entry);
    },
    expectNone: (c, failures) => {
      if (failures.length) fail(c.id, `the input is expected to be valid, but it fails ${JSON.stringify(failures.map((f) => idOf(f.id)))}`);
    },
  };
}
/** The element type that each builder makes (ELV-002). */
const TYPE_OF: Record<string, string> = { "build-hash": "hash", "build-rlink": "back-matter-resource-rlink", "build-resource": "back-matter-resource" };
const ID = /^[A-Z]{2,5}-\d{3}(?:\.\d{2})?$/;
/** The `id` of an entry of the departure ledger (ERR-017). */
const DEPARTURE_ID = /^D-\d{3}$/;

/**
 * STO-014: an expected constraint failure, with the `id` of its entry and its location (CNS-024). A parse case can state
 * the `departure` that the manifest entry holds (PRS-029, STO-112).
 */
export interface ExpectedConstraint {
  id: string;
  location: string;
  departure?: string;
}

/** STO-112: the departure of one fault of the schema, at the `location` of the fault (PRS-030). */
export interface ExpectedDeparture {
  location: string;
  departure: string;
}

export interface Case {
  id: string;
  operation: string;
  input?: string;
  "input-form"?: string;
  "document-type"?: string;
  "element-type"?: string;
  expected?: string;
  "expected-category"?: string;
  "expected-valid"?: boolean;
  "expected-min-failures"?: number;
  "expected-max-failures"?: number;
  "expected-period"?: { start: string | null; end: string | null };
  "expected-absent-keys"?: string[];
  arguments?: {
    key?: string;
    title?: string;
    identifier?: string;
    "document-ids"?: unknown[];
    rlinks?: unknown[];
    value?: string;
    algorithm?: string;
    href?: string;
    "media-type"?: string;
    hashes?: unknown[];
  };
  "expected-element"?: unknown;
  "expected-uuid"?: string;
  "expected-constraints"?: ExpectedConstraint[];
  "expected-locations"?: string[];
  /**
   * STO-112: the departure of each fault of the schema that carries one, in a parse case with `expected-locations`. A
   * fault of another location carries none.
   */
  "expected-departures"?: ExpectedDeparture[];
  /**
   * PRS-027: whether the parse error of a `parse` case with `expected-category` carries the version property. `null`
   * means that it does not. An object gives the declared version and the active release that the property holds.
   */
  "expected-version-property"?: { declared: string; release: string } | null;
  reference?: string;
  "base-uri"?: string;
  resolver?: ResolverTable;
  yaml?: boolean;
  strict?: boolean;
  timestamp?: string;
  "expected-base-uri"?: string | null;
  "expected-requests"?: string[];
  requirements: string[];
  source?: { repository: string; commit: string; path: string; sha256: string };
  notes?: string;
}

// BMB-004 and docs/back-matter-keys.md: the namespace of a derived resource identifier, and the URL that it comes from.
const KEY_NAMESPACE = "3942257f-e1cf-5e06-9c6f-eeb97ecabe77";
const KEY_NAMESPACE_URL = "https://oscalregistry.org/ns/oscal/back-matter-resource";
const URL_NAMESPACE = "6ba7b811-9dad-11d1-80b4-00c04fd430c8";
const UUID_V4_OR_V5 = /^[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[45][0-9A-Fa-f]{3}-[89ABab][0-9A-Fa-f]{3}-[0-9A-Fa-f]{12}$/;
/** The UUID version 5 of RFC 9562, Section 5.5: SHA-1 of the namespace bytes and the UTF-8 bytes of the name. */
function uuidV5(namespace: string, name: string): string {
  const digest = createHash("sha1")
    .update(Buffer.from(namespace.replaceAll("-", ""), "hex"))
    .update(Buffer.from(name, "utf8"))
    .digest();
  const bytes = digest.subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
const GENERATED_UUID = "0c6b8f1e-4a2d-4b7e-9c3f-5d6e7f8a9b0c";
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");

const idOf = (id: string | null) => id ?? "(no id)";
/**
 * STO-014: the pairs of `id` and location of the failures equal the list of the case, as multisets. Undefined when they
 * are equal. With `departureOf`, the items are triples of `id`, location and departure (STO-112): `departureOf` gives
 * the departure of the manifest entry at a position, and an item without `departure` states none. A `listed` value that
 * is not a list, and an item that is not an object, state no failure: `expectedConstraintsProblem` reports their form.
 */
export function constraintMismatch(
  listed: ExpectedConstraint[] | undefined,
  failures: EntryFailure[],
  departureOf?: (entry: number) => string | undefined,
): string | undefined {
  const members = (x: { id: string; location: string; departure?: string }) => (departureOf === undefined ? [x.id, x.location] : [x.id, x.location, x.departure ?? null]);
  const pairs = (items: Array<{ id: string; location: string; departure?: string }>) => items.map((x) => JSON.stringify(members(x))).sort();
  const got = pairs(failures.map((f) => ({ id: idOf(f.id), location: f.location, departure: departureOf?.(f.entry) })));
  const want = pairs(Array.isArray(listed) ? listed.filter((x) => isObject(x)) : []);
  if (JSON.stringify(got) === JSON.stringify(want)) return undefined;
  const show = (list: string[]) =>
    JSON.stringify(
      list.map((x) => JSON.parse(x) as [string, string, (string | null)?]).map(([id, location, departure]) => (departure == null ? { id, location } : { id, location, departure })),
    );
  return `expected-constraints is ${show(want)}, but the reference evaluator gives ${show(got)}`;
}
/**
 * STO-014: a message when `listed` is not a list of one or more objects with the strings `id` and `location`. With
 * `allowDeparture`, an object can also have the string `departure`: `D-` and three digits (STO-112).
 */
export function expectedConstraintsProblem(listed: unknown, allowEmpty = false, allowDeparture = false): string | undefined {
  const isItem = (x: unknown) => {
    if (typeof x !== "object" || x === null || Array.isArray(x)) return false;
    const item = x as Record<string, unknown>;
    const keys = Object.keys(item).sort().join();
    if (keys !== "id,location" && !(allowDeparture && keys === "departure,id,location")) return false;
    return typeof item.id === "string" && typeof item.location === "string" && (item.departure === undefined || (typeof item.departure === "string" && DEPARTURE_ID.test(item.departure)));
  };
  return Array.isArray(listed) && (allowEmpty || listed.length > 0) && listed.every(isItem)
    ? undefined
    : `expected-constraints is not a list of ${allowEmpty ? "" : "one or more "}objects with the strings id and location${allowDeparture ? ", and the string departure when the entry has one" : ""}`;
}
/** STO-014: a message for each reportable entry that no case fails. */
export function uncoveredEntries(entries: Entry[], covered: Set<number>): string[] {
  return entries.flatMap((e, i) =>
    e.reportable && !covered.has(i) ? [`no case has an input that fails the reportable entry ${i} (${idOf(e.id)}, ${e.kind} on ${e.definition})`] : [],
  );
}

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const decodePointerSegment = (raw: string) => raw.replaceAll("~1", "/").replaceAll("~0", "~");
const pointerSegments = (pointer: string) => (pointer === "" ? [] : pointer.split("/").slice(1).map(decodePointerSegment));
/** The node of `root` at an RFC 6901 JSON Pointer. */
function nodeAt(root: unknown, pointer: string): unknown {
  let node = root;
  for (const segment of pointerSegments(pointer)) node = Array.isArray(node) ? node[Number(segment)] : isObject(node) ? node[segment] : undefined;
  return node;
}
const NORMAL_ESCAPES: Record<string, string> = { "\\": "\\\\", "'": "\\'", "\b": "\\b", "\f": "\\f", "\n": "\\n", "\r": "\\r", "\t": "\\t" };
/** The name segment of an RFC 9535 Normalized Path (Section 2.7): the escapes of its grammar. */
// oxlint-disable-next-line no-control-regex -- the pattern names the C0 control characters on purpose
const escapeName = (name: string) => name.replace(/[\\'\u0000-\u001f]/g, (ch) => NORMAL_ESCAPES[ch] ?? `\\u00${ch.charCodeAt(0).toString(16).padStart(2, "0")}`);
/**
 * PRS-021: the Normalized Path (RFC 9535) of the node that an Ajv `instancePath` names. `prefix` is `$` for a document and
 * `$[0]` for an element, which CNS-024 wraps in an array. An array gives an index segment and an object a name segment.
 */
export function normalizedPath(pointer: string, root: unknown, prefix: string): string {
  let out = prefix;
  let node = root;
  for (const segment of pointerSegments(pointer)) {
    if (Array.isArray(node)) {
      out += `[${Number(segment)}]`;
      node = node[Number(segment)];
    } else {
      out += `['${escapeName(segment)}']`;
      node = isObject(node) ? node[segment] : undefined;
    }
  }
  return out;
}
// oxlint-disable-next-line no-control-regex -- the pattern names the C0 control characters on purpose
const NORMALIZED_PATH = /^\$(?:\[(?:0|[1-9][0-9]*)\]|\['(?:[^'\\\u0000-\u001f]|\\[bfnrt'\\]|\\u00(?:0[0-7bdef]|1[0-9a-f]))*'\])*$/u;
/** PRS-021: whether the text is a Normalized Path of RFC 9535, Section 2.7. */
export const isNormalizedPath = (text: string) => NORMALIZED_PATH.test(text);
/** One fault of the schema (PRS-022): its Normalized Path, and the errors of the validator that give it. */
export interface Fault {
  location: string;
  errors: ErrorObject[];
}
/**
 * PRS-021, PRS-022, ELV-006: each fault of the schema, in the order of its location, from the errors of the validator of
 * the root key or of the element type. The validator must keep the schema of each error (Ajv option `verbose`). The
 * rules are those of `schemaFaults`. A fault holds each error that gives it, so a caller can tell which rule of the
 * schema rejected the value (PRS-030).
 *
 * 1. An object that holds the distinguishing property of exactly one branch of a union selects that branch (PRS-014). The
 *    errors at that object from another branch are dropped. A property is distinguishing for a branch when only that
 *    branch defines or requires it (STO-039).
 * 2. An error with the keyword anyOf, oneOf or if only summarizes other errors, so it is dropped.
 * 3. Each `required` error and each `additionalProperties` error is one fault, at the object. Each other node that has an
 *    error is one fault.
 */
export function faultsOf(errors: ErrorObject[], data: unknown, prefix: string): Fault[] {
  const dropped = new Set<ErrorObject>();
  for (const summary of errors) {
    if (summary.keyword !== "anyOf" && summary.keyword !== "oneOf") continue;
    const node = nodeAt(data, summary.instancePath);
    if (!isObject(node) || !Array.isArray(summary.schema)) continue;
    const defined = (summary.schema as Array<{ properties?: object; required?: string[] }>).map(
      (branch) => new Set([...Object.keys(branch.properties ?? {}), ...(branch.required ?? [])]),
    );
    const holds = defined.map((names, k) => [...names].some((name) => name in node && defined.every((other, j) => j === k || !other.has(name))));
    if (holds.filter(Boolean).length !== 1) continue;
    const selected = holds.indexOf(true);
    for (const error of errors) {
      const branch = error.instancePath === summary.instancePath ? /(?:^|\/)(?:anyOf|oneOf)\/(\d+)\//.exec(error.schemaPath) : null;
      if (branch && Number(branch[1]) !== selected) dropped.add(error);
    }
  }
  const faults = new Map<string, { pointer: string; errors: ErrorObject[] }>();
  for (const error of errors) {
    if (dropped.has(error) || ["anyOf", "oneOf", "if"].includes(error.keyword)) continue;
    const params = error.params as { missingProperty?: string; additionalProperty?: string };
    const key = JSON.stringify(
      error.keyword === "required" ? ["required", error.instancePath, params.missingProperty]
      : error.keyword === "additionalProperties" ? ["additionalProperties", error.instancePath, params.additionalProperty]
      : ["node", error.instancePath],
    );
    const fault = faults.get(key) ?? { pointer: error.instancePath, errors: [] };
    fault.errors.push(error);
    faults.set(key, fault);
  }
  return [...faults.values()].map((f) => ({ location: normalizedPath(f.pointer, data, prefix), errors: f.errors })).sort((a, b) => (a.location < b.location ? -1 : a.location > b.location ? 1 : 0));
}
/** PRS-021, PRS-022, ELV-006: the Normalized Path of each fault of the schema (`faultsOf`), sorted. */
export function schemaFaults(errors: ErrorObject[], data: unknown, prefix: string): string[] {
  return faultsOf(errors, data, prefix).map((f) => f.location);
}
/**
 * PRS-022, ELV-006: the faults equal the list of the case, as multisets. Undefined when they are equal.
 */
export function locationsMismatch(listed: string[] | undefined, faults: string[]): string | undefined {
  const want = [...(listed ?? [])].sort();
  const got = [...faults].sort();
  return JSON.stringify(want) === JSON.stringify(got) ? undefined : `expected-locations is ${JSON.stringify(want)}, but the faults of the schema are at ${JSON.stringify(got)}`;
}
/**
 * One rule of the contract that rejects a value that the vendored schema as NIST writes it accepts (PRS-030): the
 * requirement that states the rule, and the errors of the validator of the contract that the rule gives.
 */
export interface ContractRule {
  requirement: string;
  applies: (error: ErrorObject) => boolean;
}
const formatOf = (error: ErrorObject) => (error.keyword === "format" ? (error.params as { format?: string }).format : undefined);
/**
 * The patterns of `DateDatatype` and `DateTimeWithTimezoneDatatype` with the correction of PRS-028. A `pattern` error
 * names its pattern in `params`. The `schemaPath` of the error does not name the datatype, because a property such as
 * `date-authorized` has its own `$id` and refers to the datatype.
 */
const CORRECTED_DATE_PATTERNS = (() => {
  const schema = JSON.parse(fs.readFileSync(SCHEMA, "utf8")) as { definitions: Record<string, { pattern?: string }> };
  correctDatePatterns(schema);
  return { date: schema.definitions.DateDatatype.pattern as string, dateTimeWithTimezone: schema.definitions.DateTimeWithTimezoneDatatype.pattern as string };
})();
/**
 * The rules of the contract that add a fault to the faults of the vendored schema: RFC 3986 for `uri` and `uri-reference`
 * (PRS-017), the control characters of an email address (PRS-018), RFC 3339 for `date-time` (PRS-019), the two
 * corrected branches of the date patterns (PRS-028), the flags that the metaschema requires (PRS-032), the base64 rule
 * (PRS-033), and the major version of `oscal-version` (PRS-026). A fault of the contract that no row explains makes
 * `schemaDepartures` report it, so a new rule of the contract cannot lack a row.
 */
export const CONTRACT_RULES: ContractRule[] = [
  { requirement: "PRS-017", applies: (e) => formatOf(e) === "uri" || formatOf(e) === "uri-reference" },
  { requirement: "PRS-018", applies: (e) => formatOf(e) === "email" },
  { requirement: "PRS-019", applies: (e) => formatOf(e) === "date-time" },
  {
    requirement: "PRS-028",
    applies: (e) => e.keyword === "pattern" && [CORRECTED_DATE_PATTERNS.date, CORRECTED_DATE_PATTERNS.dateTimeWithTimezone].includes((e.params as { pattern?: string }).pattern ?? ""),
  },
  {
    requirement: "PRS-032",
    applies: (e) => e.keyword === "required" && (e.parentSchema as { $comment?: string } | undefined)?.$comment === "PRS-032",
  },
  { requirement: "PRS-033", applies: (e) => formatOf(e) === "base64" },
  { requirement: "PRS-026", applies: (e) => e.keyword === "oscal-version" },
];

/**
 * PRS-030: the departure of each fault of the schema that carries one, as `{ location, departure }` in the order of the
 * location, and the location of each fault that no rule of `rules` explains.
 *
 * `errors` are the errors of the validator of the contract for the root key of `data`, with the error of PRS-026 when it
 * applies, and `nistErrors` are the errors of the vendored schema as NIST writes it, with no `format` check.
 * `departuresOf` maps a requirement identifier to the `departures` of its entry of `openspec/requirements.json`.
 *
 * 1. A candidate is a fault of the contract that has no fault of the other validator at its location. The faults are
 *    matched as multisets, so a location with two faults of the contract and one of NIST has one candidate.
 * 2. The requirements of a candidate are those of the rows of `rules` that apply to one of its errors. A candidate that
 *    no row explains, at the location of a union (`anyOf`, `oneOf`) that the contract rejects, takes the requirements of
 *    the candidates under that location: the vendored schema accepts the union, so only their rules reject it. An
 *    example is the `type` error of the other branch of the single-or-many `mappings` of a mapping collection.
 * 3. The departure of a candidate is the first `id`, in `id` order, of the union of the `departures` of its requirements.
 *    A candidate whose requirements have no `departures` has no entry in the result.
 */
export function schemaDepartures(
  errors: ErrorObject[],
  nistErrors: ErrorObject[],
  data: unknown,
  departuresOf: Map<string, string[]>,
  rules: ContractRule[] = CONTRACT_RULES,
): { departures: ExpectedDeparture[]; unexplained: string[] } {
  const nist = new Map<string, number>();
  for (const location of schemaFaults(nistErrors, data, "$")) nist.set(location, (nist.get(location) ?? 0) + 1);
  // The instance paths at which a union of the contract fails.
  const unions = new Set(errors.filter((e) => e.keyword === "anyOf" || e.keyword === "oneOf").map((e) => e.instancePath));
  const candidates: Array<{ pointer: string; location: string; requirements: string[] }> = [];
  for (const fault of faultsOf(errors, data, "$")) {
    const shared = nist.get(fault.location) ?? 0;
    if (shared > 0) {
      nist.set(fault.location, shared - 1);
      continue;
    }
    const requirements = rules.filter((rule) => fault.errors.some(rule.applies)).map((rule) => rule.requirement);
    candidates.push({ pointer: fault.errors[0].instancePath, location: fault.location, requirements });
  }
  const departures: ExpectedDeparture[] = [];
  const unexplained: string[] = [];
  for (const { pointer, location, requirements: own } of candidates) {
    const requirements = own.length > 0 || !unions.has(pointer) ? own : candidates.filter((c) => c.pointer.startsWith(`${pointer}/`)).flatMap((c) => c.requirements);
    if (requirements.length === 0) {
      unexplained.push(location);
      continue;
    }
    const [first] = [...new Set(requirements.flatMap((requirement) => departuresOf.get(requirement) ?? []))].sort();
    if (first !== undefined) departures.push({ location, departure: first });
  }
  return { departures, unexplained };
}
/**
 * The `departures` of each requirement in the text of `openspec/requirements.json` (STO-110), by requirement identifier.
 * A requirement without the member is not in the map. It throws when the text is not the index.
 */
export function departuresIndex(text: string): Map<string, string[]> {
  const index = JSON.parse(text) as { requirements: Array<{ id: string; departures?: string[] }> };
  return new Map(index.requirements.flatMap((r) => (r.departures === undefined ? [] : [[r.id, r.departures] as [string, string[]]])));
}
/**
 * STO-112: the departures of the list equal the faults that `schemaDepartures` gives, as multisets. Undefined when they
 * are equal. A list that is absent states no departure.
 */
export function departuresMismatch(listed: ExpectedDeparture[] | undefined, given: ExpectedDeparture[]): string | undefined {
  const keys = (items: ExpectedDeparture[]) => items.map((x) => JSON.stringify([x.location, x.departure])).sort();
  const want = keys(listed ?? []);
  const got = keys(given);
  if (JSON.stringify(want) === JSON.stringify(got)) return undefined;
  const show = (list: string[]) => JSON.stringify(list.map((x) => JSON.parse(x) as [string, string]).map(([location, departure]) => ({ location, departure })));
  return `expected-departures is ${show(want)}, but the requirement index and the vendored schema give ${show(got)}`;
}
/**
 * STO-112: the rules of `expected-departures` that need no validator. The field is on a parse case with
 * `expected-locations`. It is a list of objects with exactly the strings `location` and `departure`, `departure` is the
 * `id` of a ledger entry, and each `location` is an item of `expected-locations`. Undefined when the case meets the rules.
 */
export function expectedDeparturesProblem(c: Pick<Case, "operation" | "expected-locations" | "expected-departures">): string | undefined {
  const listed: unknown = c["expected-departures"];
  if (listed === undefined) return undefined;
  if (c.operation !== "parse" || c["expected-locations"] === undefined) return "expected-departures applies only to a parse case with expected-locations";
  const isItem = (x: unknown) =>
    isObject(x) && Object.keys(x).sort().join() === "departure,location" && typeof x.location === "string" && typeof x.departure === "string" && DEPARTURE_ID.test(x.departure);
  if (!Array.isArray(listed) || listed.length === 0 || !listed.every(isItem)) return "expected-departures is not a list of one or more objects with the string location and the string departure (D- and three digits)";
  const locations: unknown = c["expected-locations"];
  if (!Array.isArray(locations)) return "expected-locations is not a list, so the locations of expected-departures are not its items";
  const outside = (listed as ExpectedDeparture[]).find((x) => !locations.includes(x.location));
  return outside === undefined ? undefined : `the location ${outside.location} of expected-departures is not an item of expected-locations`;
}

/**
 * PRS-021, PRS-022, PRS-026, PRS-030: the faults of a `parse` input that does not conform, and their departures. `doc`
 * is the parsed input, `max` the `expected-max-failures` of the case, `contract` and `nist` the validators of each root
 * key (`rootKeyBranches`) of the contract and of the schema as NIST writes it.
 *
 * 1. An input that is not an object, or that names no document type, gives nothing.
 * 2. An input with two or more root keys fails a case with `max`, because PRS-013 then sets no maximum.
 * 3. The declared version of another major version is one more error, at its value (PRS-026). It is one fault of PRS-021
 *    item 1 with any other error of that value.
 * 4. `faults` is the list that `expected-locations` states, for a case with `max` only (PRS-021). `departures` is the
 *    list that `expected-departures` states, for each case (STO-112), and an unexplained fault of `schemaDepartures`
 *    fails the case.
 */
export function parseInputFaults(
  doc: unknown,
  max: number | undefined,
  contract: Map<string, ValidateFunction>,
  nist: Map<string, ValidateFunction>,
  departuresOf: Map<string, string[]>,
): { faults?: string[]; departures?: ExpectedDeparture[]; failures: string[] } {
  const failures: string[] = [];
  if (!isObject(doc)) return { failures };
  const rootKeys = Object.keys(doc).filter((key) => contract.has(key));
  if (rootKeys.length >= 2) {
    if (max !== undefined) failures.push("the input has two or more root keys, so PRS-013 sets no maximum");
    return { failures };
  }
  const branch = contract.get(rootKeys[0]);
  if (branch === undefined) return { failures };
  const versionLocation = versionFault(doc, DOCUMENT_TYPES, RELEASE);
  const accepted = branch(doc) as boolean;
  if (accepted && versionLocation === undefined) {
    if (max !== undefined) failures.push(`the input is valid against the ${rootKeys[0]} branch, so its fault is not in that type`);
    return { failures };
  }
  const errors = [...(accepted ? [] : (branch.errors ?? [])), ...(versionLocation === undefined ? [] : [versionError(versionLocation)])];
  const nistBranch = nist.get(rootKeys[0]) as ValidateFunction;
  nistBranch(doc);
  const given = schemaDepartures(errors, nistBranch.errors ?? [], doc, departuresOf);
  for (const location of given.unexplained) failures.push(`the fault at ${location} fails a rule of the contract that CONTRACT_RULES does not name`);
  return { faults: max === undefined ? undefined : schemaFaults(errors, doc, "$"), departures: given.departures, failures };
}

/**
 * PRS-021: the rules of `expected-locations` that need no validator. `needed` is true for a case that expects faults of
 * the schema: a parse case with `expected-max-failures` whose input names one document type, or a validate-element case
 * whose input fails the schema. Undefined when the case meets the rules.
 */
export function expectedLocationsProblem(
  c: Pick<Case, "expected-locations" | "expected-constraints" | "expected-min-failures" | "expected-max-failures">,
  needed: boolean,
): string | undefined {
  const listed: unknown = c["expected-locations"];
  if (listed === undefined) return needed ? "the case expects faults of the schema and has no expected-locations" : undefined;
  if (!needed)
    return "expected-locations applies only to a parse case with expected-max-failures whose input names one document type, or a validate-element case whose input fails the schema";
  if (!Array.isArray(listed) || listed.length === 0 || !listed.every((x) => typeof x === "string" && isNormalizedPath(x)))
    return "expected-locations is not a list of one or more Normalized Paths (RFC 9535)";
  if (c["expected-constraints"] !== undefined) return "a case that expects faults of the schema has no expected-constraints";
  const min = c["expected-min-failures"];
  const max = c["expected-max-failures"];
  if (min !== undefined && listed.length < min) return `expected-locations has ${listed.length} items, fewer than expected-min-failures ${min}`;
  if (max !== undefined && listed.length > max) return `expected-locations has ${listed.length} items, more than expected-max-failures ${max}`;
  return undefined;
}

/**
 * PRS-027: the rules of `expected-version-property` of a case. `release` is the `oscal-release` of the index and the
 * active release. `text` is the decoded text of the input, or `undefined` when the input cannot be read or decoded.
 * `validate` is the document validator of the schema, and a `yaml-parse` case needs it. Undefined when the case meets
 * the rules, and otherwise the first rule that it breaks:
 *
 * 1. The field is on a `parse` or `yaml-parse` case with `expected-category`.
 * 2. The value is `null`, or an object with exactly the string members `declared` and `release`.
 * 3. `release` of the value is the active release.
 * 4. The value is `null` when the input has no declared version (PRS-025) or declares the active release. For a `parse`
 *    case, the input is JSON text with no fault of PRS-020 or PRS-023. For a `yaml-parse` case, the declared version is
 *    the one of the JSON text of YML-005, which only the `schema` fault of the YAML reader gives. In any other case,
 *    `declared` is the declared version of the input.
 *
 * @throws {Error} when the case is a `yaml-parse` case and `validate` is `undefined`.
 */
export function expectedVersionPropertyProblem(
  c: Pick<Case, "operation" | "expected-category" | "expected-version-property">,
  release: string,
  text: string | undefined,
  validate?: ValidateFunction,
): string | undefined {
  const listed: unknown = c["expected-version-property"];
  if (listed === undefined) return undefined;
  if ((c.operation !== "parse" && c.operation !== "yaml-parse") || c["expected-category"] === undefined)
    return "expected-version-property applies only to a parse or yaml-parse case with expected-category";
  const members = isObject(listed) ? listed : undefined;
  if (listed !== null && (members === undefined || Object.keys(members).sort().join() !== "declared,release" || typeof members.declared !== "string" || typeof members.release !== "string"))
    return "expected-version-property is null or an object with declared and release";
  if (members !== undefined && members.release !== release) return `the release of expected-version-property is not ${release}`;
  let found: string | undefined;
  if (c.operation === "yaml-parse") {
    // The caller always passes the validator. A missing one is a fault of the caller, not of the case data.
    if (validate === undefined) throw new Error("validate is required for a yaml-parse case");
    // YML-005: the declared version is the one of the JSON text. Only the `schema` fault of the reader sets `value`.
    if (text !== undefined) found = declaredVersion(readYaml(new TextEncoder().encode(text), validate).value, DOCUMENT_TYPES)?.value;
  } else if (text !== undefined && findLoneSurrogateEscape(text) === undefined) {
    try {
      found = declaredVersion(readJsonInput(text), DOCUMENT_TYPES)?.value;
    } catch {
      // The input is not JSON, or has a duplicate key (PRS-020): it has no declared version.
    }
  }
  if (found === release) found = undefined;
  if (members === undefined) return found === undefined ? undefined : `expected-version-property is null, but the declared version of the input is ${JSON.stringify(found)}`;
  if (found === undefined) return `expected-version-property has the declared version ${JSON.stringify(members.declared)}, but the input has no declared version that differs from ${release}`;
  return members.declared === found ? undefined : `the declared version of expected-version-property is ${JSON.stringify(members.declared)}, but the declared version of the input is ${JSON.stringify(found)}`;
}

interface Instant {
  seconds: number;
  fraction: string;
}
/** The instant of a datetime with an offset, with every fraction digit. The JavaScript Date type keeps milliseconds only. */
function instantOf(value: string): Instant | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d+))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!m) return undefined;
  const [y, mo, d, h, mi, sec] = m.slice(1, 7).map(Number);
  const offset = m[8] === "Z" ? 0 : (m[9] === "-" ? -1 : 1) * (Number(m[10]) * 60 + Number(m[11]));
  return { seconds: Date.UTC(y, mo - 1, d, h, mi, sec) / 1000 - offset * 60, fraction: m[7] ?? "" };
}
function compareInstants(a: Instant, b: Instant): number {
  if (a.seconds !== b.seconds) return a.seconds < b.seconds ? -1 : 1;
  const width = Math.max(a.fraction.length, b.fraction.length);
  const x = a.fraction.padEnd(width, "0");
  const y = b.fraction.padEnd(width, "0");
  return x < y ? -1 : x > y ? 1 : 0;
}
/**
 * The period of FAC-005 to FAC-007: the values in document order, replaced only by a strictly earlier or later instant.
 * For Assessment Results (FAC-006), any result with no `end` makes the end empty.
 */
function assessmentPeriod(doc: Record<string, unknown>): { start?: string; end?: string } {
  const starts: string[] = [];
  const ends: string[] = [];
  let hasOpenResult = false;
  const walkTasks = (tasks: unknown) => {
    if (!Array.isArray(tasks)) return;
    for (const task of tasks as Record<string, Record<string, Record<string, string>> | unknown>[]) {
      const timing = task.timing as Record<string, Record<string, string>> | undefined;
      const onDate = timing?.["on-date"]?.date;
      if (onDate !== undefined) {
        starts.push(onDate);
        ends.push(onDate);
      }
      const range = timing?.["within-date-range"];
      if (range) {
        starts.push(range.start);
        ends.push(range.end);
      }
      walkTasks(task.tasks);
    }
  };
  if (Object.hasOwn(doc, "assessment-plan")) walkTasks((doc["assessment-plan"] as { tasks?: unknown }).tasks);
  else
    for (const result of (doc["assessment-results"] as { results: { start?: string; end?: string }[] }).results) {
      if (result.start !== undefined) starts.push(result.start);
      if (result.end !== undefined) ends.push(result.end);
      else hasOpenResult = true;
    }
  const pick = (values: string[], sign: number): string | undefined => {
    let best: string | undefined;
    for (const value of values)
      if (best === undefined || compareInstants(instantOf(value)!, instantOf(best)!) === sign) best = value;
    return best;
  };
  return { start: pick(starts, -1), end: hasOpenResult ? undefined : pick(ends, 1) };
}
/**
 * A message for each bound of `expected` that differs from the bound that FAC-005 to FAC-007 compute. An empty bound is
 * `null` in `expected-period` and `undefined` in the computed period.
 */
export function periodMismatches(
  expected: { start: string | null; end: string | null },
  computed: { start?: string; end?: string },
): string[] {
  const messages: string[] = [];
  for (const bound of ["start", "end"] as const) {
    const value = computed[bound];
    if ((value === undefined ? null : normalizeDatetime(value)) !== expected[bound])
      messages.push(`expected-period ${bound} is ${expected[bound]}, but FAC-005 to FAC-007 give ${value ?? null}`);
  }
  return messages;
}
/**
 * A message when `documentType` is not an OSCAL type, or when the input has that root key. Undefined when the input is a
 * different document type from `documentType`, which is the mismatch that a typed-parse case needs.
 */
export function typeMismatch(documentType: string | undefined, doc: object): string | undefined {
  const type = documentType ?? "";
  if (!DOCUMENT_TYPES.includes(type)) return "document-type is not an OSCAL type";
  if (Object.hasOwn(doc, type)) return "input is the requested document type";
  return undefined;
}
/**
 * A message when the input of a parse-file or yaml-parse-file case cannot test `category`, else undefined. A parse-file
 * case has the category not-found or read-error. A yaml-parse-file case has not-found only (README, operation `yaml-parse-file`).
 */
export function parseFileProblem(operation: string, category: string | undefined, exists: boolean, isDirectory: boolean, input: string): string | undefined {
  if (category === "not-found") return exists ? `${input} exists, so it cannot test not-found` : undefined;
  if (category === "read-error" && operation === "parse-file") return isDirectory ? undefined : `${input} is not a directory, so it cannot test read-error`;
  return `a ${operation} case has the category ${operation === "parse-file" ? "not-found or read-error" : "not-found"}`;
}
/** The keys of `keys` that occur as a mapping key at any depth of `value`. */
export function keysPresent(value: unknown, keys: string[]): string[] {
  const found = new Set<string>();
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node !== null && typeof node === "object")
      for (const [key, child] of Object.entries(node)) {
        if (keys.includes(key)) found.add(key);
        walk(child);
      }
  };
  walk(value);
  return [...found];
}
/** A document that the corpus checks against the constraint manifest (STO-014), and the failures that its case expects. */
export interface DocumentInput {
  document: unknown;
  /** The expected failures, with each repeat. Empty for a case that expects a valid document. */
  expected: ExpectedConstraint[];
}

/** Reads the JSON text of a `parse` input. Throws on a syntax error and on a duplicate key (PRS-020). */
export function readJsonInput(text: string): unknown {
  return parseStrict(text);
}

/**
 * Why the input of a case that cites PRS-020.01 or PRS-020.02 does not isolate a duplicate key, or undefined when it
 * does. The text is valid JSON for a reader that keeps one value, it has a duplicate key, and the document that the
 * last value gives conforms to the schema. A binding that keeps one value then returns a document, and the case fails it.
 */
export function duplicateKeyCaseProblem(text: string, isValid: (document: unknown) => boolean): string | undefined {
  let lastValue: unknown;
  try {
    lastValue = JSON.parse(text);
  } catch {
    return "the input is not valid JSON, so the parse error does not come from a duplicate key";
  }
  try {
    assertNoDuplicateKeys(text);
    return "the input has no duplicate key";
  } catch {
    // A duplicate key is the intended fault.
  }
  return isValid(lastValue) ? undefined : "the input is not valid against the schema when it is read with the last value, so a reader that keeps one value also reports a parse error";
}

/**
 * Why the input of a case that cites PRS-023.01 or PRS-023.02 does not isolate a lone surrogate escape, or undefined
 * when it does. The text is valid JSON, it has a lone surrogate escape and no duplicate key, and the document that
 * plain `JSON.parse` returns is valid: it conforms to the schema and meets the constraint manifest. A binding that
 * keeps the lone surrogate then returns a document, and the case fails it.
 */
export function loneSurrogateCaseProblem(text: string, isValid: (document: unknown) => boolean): string | undefined {
  let document: unknown;
  try {
    document = JSON.parse(text);
  } catch {
    return "the input is not valid JSON, so the parse error does not come from a lone surrogate escape";
  }
  if (findLoneSurrogateEscape(text) === undefined) return "the input has no lone surrogate escape";
  try {
    assertNoDuplicateKeys(text);
  } catch {
    return "the input has a duplicate key, so a reader that keeps the lone surrogate also reports a parse error";
  }
  return isValid(document) ? undefined : "the input is not valid against the schema or the constraint manifest when the lone surrogate is kept, so a reader that keeps it also reports a parse error";
}
/**
 * The document of a case that the corpus checks against the constraint manifest, with the expected failures. The cases
 * are the round-trip, parse, parse-typed, facade, assessment-period, yaml-round-trip, yaml-parse-typed, resolve-import,
 * resolve-profile, resolve-link, resolve-document-link, and check-remote-constraints cases whose input conforms to the
 * schema. The report cases are parse-report, parse-report-file, parse-report-typed, yaml-parse-report,
 * yaml-parse-report-file, and yaml-parse-report-typed. A report case carries `expected-constraints` (or `[]` for a
 * case that expects no failure). A JSON report case reads its input as a parse case does, and a YAML report case reads
 * its input as a yaml-parse-typed case does. Undefined for any other case, and for an input that cannot be read. `main()`
 * and scripts/coverage-faults.ts both select the cases here, so they select the same cases.
 */
export function documentInput(c: Case, validateDocument: ValidateFunction): DocumentInput | undefined {
  if (c.input === undefined) return undefined;
  const file = path.join(ROOT, c.input);
  try {
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return undefined;
    switch (c.operation) {
      case "round-trip":
      case "parse-typed":
      case "resolve-import":
      case "resolve-profile":
      case "resolve-link":
      case "check-remote-constraints":
      case "resolve-document-link": {
        const document: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
        return validateDocument(document) ? { document, expected: [] } : undefined;
      }
      case "facade":
      case "assessment-period": {
        if (c.operation === "facade" ? c["expected-category"] !== undefined : c["expected-period"] === undefined) return undefined;
        const document: unknown = JSON.parse(fs.readFileSync(file, "utf8"));
        return validateDocument(document) ? { document, expected: [] } : undefined;
      }
      case "parse":
      case "parse-report":
      case "parse-report-file":
      case "parse-report-typed": {
        const document: unknown = readJsonInput(new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(file)));
        return validateDocument(document) ? { document, expected: c["expected-constraints"] ?? [] } : undefined;
      }
      case "yaml-round-trip":
      case "yaml-parse-typed":
      case "yaml-parse-report":
      case "yaml-parse-report-file":
      case "yaml-parse-report-typed": {
        const result = readYaml(fs.readFileSync(file), validateDocument);
        const expected = REPORT_OPERATIONS.includes(c.operation) ? c["expected-constraints"] ?? [] : [];
        return result.ok ? { document: result.value, expected } : undefined;
      }
      default:
        return undefined;
    }
  } catch {
    return undefined;
  }
}

/** Each case of `cases` that `documentInput` selects, with its input. */
export function* documentCases(cases: Case[], validateDocument: ValidateFunction): Generator<{ id: string; input: DocumentInput }> {
  for (const c of cases) {
    const input = documentInput(c, validateDocument);
    if (input !== undefined) yield { id: c.id, input };
  }
}

/**
 * The complete schema, and a validator for a document. The validator applies the schema and then PRS-026: a document
 * with a fault of `versionFault` is not valid. Its `errors` then hold the errors of the schema and one more error with
 * the keyword `oscal-version`, at the instance path of the declared version. It keeps the `schema` property of the
 * schema validator. `asWritten` holds the Ajv instance and the vendored schema with no correction, in the XSD
 * reading of PRS-007, and no `format` check.
 */
export function loadSchema() {
  const written = JSON.parse(fs.readFileSync(SCHEMA, "utf8")) as { $id: string; oneOf: { required?: string[] }[] };
  const schema = JSON.parse(fs.readFileSync(SCHEMA, "utf8")) as {
    $id: string;
    definitions: Record<string, unknown>;
    oneOf: { required?: string[] }[];
  };
  checkSchemaForReader(schema);
  correctSchema(schema);
  // `verbose` keeps the schema of each error, which `schemaFaults` reads to find the branches of a union.
  const ajv = new Ajv({ allErrors: true, strict: false, verbose: true, code: { regExp: xsdRegExp } });
  addDatatypeFormats(ajv);
  ajv.addSchema(schema);
  const validateSchema = ajv.getSchema(schema.$id) as ValidateFunction;
  const validateDocument = Object.assign(
    (data: unknown): boolean => {
      const conforms = validateSchema(data) as boolean;
      validateDocument.errors = validateSchema.errors;
      const fault = versionFault(data, DOCUMENT_TYPES, RELEASE);
      if (fault === undefined) return conforms;
      validateDocument.errors = [
        ...(validateSchema.errors ?? []),
        versionError(fault),
      ];
      return false;
    },
    { schema: validateSchema.schema },
  ) as unknown as ValidateFunction;
  // The schema as NIST writes it: no correction, each pattern in the XSD reading of PRS-007, and no `format` check.
  // PRS-030 compares the faults of this validator with those of `validateDocument` to find the faults that a rule of
  // the contract adds.
  const writtenAjv = new Ajv({
    allErrors: true,
    strict: false,
    verbose: true,
    validateFormats: false,
    code: { regExp: xsdRegExp },
  });
  writtenAjv.addSchema(written);
  return { schema, ajv, validateDocument, asWritten: { schema: written, ajv: writtenAjv } };
}
/** The error of PRS-026 for the fault at `location`, a Normalized Path: the keyword `oscal-version` at the declared version. */
export function versionError(location: string): ErrorObject {
  return {
    keyword: "oscal-version",
    instancePath: location.slice(1).replace(/\['([^']*)'\]/g, "/$1"),
    schemaPath: "#/oscal-version",
    params: {},
    message: "the major number differs from the active release",
  };
}

/** The validator of each document type, by root key (PRS-013): each required key of a root `oneOf` branch, other than `$schema`. */
export function rootKeyBranches(schema: { $id: string; oneOf: { required?: string[] }[] }, ajv: Ajv): Map<string, ValidateFunction> {
  const branchOfRootKey = new Map<string, ValidateFunction>();
  schema.oneOf.forEach((branch, i) => {
    const validate = ajv.getSchema(`${schema.$id}#/oneOf/${i}`) as ValidateFunction;
    for (const key of branch.required ?? []) if (key !== "$schema") branchOfRootKey.set(key, validate);
  });
  return branchOfRootKey;
}

/** The pairs `a>b` that the documents use (check 19, STO-005). The key `b` is a member of the value of `a`, or of an item of it. */
export function keyPairs(documents: unknown[]): Set<string> {
  const pairs = new Set<string>();
  const walk = (key: string, value: unknown) => {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (typeof item !== "object" || item === null || Array.isArray(item)) continue;
      for (const [member, child] of Object.entries(item)) {
        pairs.add(`${key}>${member}`);
        walk(member, child);
      }
    }
  };
  for (const document of documents) walk("$", document);
  return pairs;
}

/** The pairs of required-keys.json that no document uses (check 19, STO-005). */
export function unusedKeyPairs(required: string[], documents: unknown[]): string[] {
  const used = keyPairs(documents);
  return required.filter((pair) => !used.has(pair));
}

/** The cases of the case index of the release. */
export function readCases(): Case[] {
  return (JSON.parse(fs.readFileSync(`${ROOT}/cases.json`, "utf8")) as { cases: Case[] }).cases;
}

/** The requirement and scenario identifiers on the headings of every spec under openspec/. */
function specIdentifiers(): Set<string> {
  const ids = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(rel);
      else if (entry.name === "spec.md") {
        for (const m of fs.readFileSync(rel, "utf8").matchAll(/^#{3,4} (?:Requirement|Scenario): ([A-Z]{2,5}-\d{3}(?:\.\d{2})?) /gm))
          ids.add(m[1]);
      }
    }
  };
  walk("openspec");
  return ids;
}

/** The kebab-case form of a canonical type name: a hyphen before each capital that follows a lowercase letter or a digit. */
const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Every document under documents/ and elements/, relative to the corpus root. A `README.md` is the index of its directory, not a document. */
function corpusFiles(): string[] {
  const out: string[] = [];
  const walk = (rel: string) => {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) return;
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
      const child = path.posix.join(rel, entry.name);
      if (entry.isDirectory()) walk(child);
      else if (isDocumentName(entry.name)) out.push(child);
    }
  };
  walk("documents");
  walk("elements");
  return out.sort();
}

/**
 * Check 25 (STO-117 to STO-120): the register of the documents and the generated index. With `write`, the index files
 * are written first, so the comparison passes. When the register has a failure, the index is neither rendered, written
 * nor compared, because it would state the faulty entries.
 */
function checkDocumentRegister(cases: Case[], write: boolean, fail: (id: string, message: string) => void) {
  const report = (line: string) => {
    const at = line.indexOf(": ");
    fail(line.slice(0, at), line.slice(at + 2));
  };
  const registerPath = path.join(ROOT, REGISTER_FILE);
  if (!fs.existsSync(registerPath)) return fail(REGISTER_FILE, "the file does not exist (STO-117)");
  const parsed = parseRegister(fs.readFileSync(registerPath, "utf8"));
  parsed.failures.forEach(report);
  if (parsed.register === undefined) return;
  const files = corpusFiles();
  const failures = checkRegister(parsed.register, files, cases);
  failures.forEach(report);
  if (failures.length > 0) return;
  const documents = files.map((file) => ({ path: file, size: fs.statSync(path.join(ROOT, file)).size }));
  const rendered = renderIndex(parsed.register, documents, cases);
  if (write) {
    for (const [file, text] of rendered) {
      const target = path.join(ROOT, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== text) fs.writeFileSync(target, text);
    }
  }
  const read = (file: string) => (fs.existsSync(path.join(ROOT, file)) ? fs.readFileSync(path.join(ROOT, file), "utf8") : undefined);
  indexFailures(rendered, read).forEach(report);
}

/** The checks of a builder case (check 14). The validators come from the schema. */
function checkBuilderFactory(constraints: CorpusConstraints, { expectFailures, expectNone }: Expectations, fail: (id: string, message: string) => void) {
  // STO-014: the failures of the element of a builder case against the constraint manifest, or none when it is not valid.
  const manifestFailures = (type: string, element: unknown, valid: boolean): EntryFailure[] => (valid ? constraints.ofElement(type, element) : []);
  return (c: Case, v: { validateResource: ValidateFunction; validateRlink: ValidateFunction; validateHash: ValidateFunction }) => {
    const category = c["expected-category"];
    if (c.input !== undefined) fail(c.id, `a ${c.operation} case has no input`);
    const args = c.arguments;
    if (args === null || typeof args !== "object" || Array.isArray(args)) {
      fail(c.id, `a ${c.operation} case needs arguments`);
      return;
    }
    const record = args as Record<string, unknown>;
    for (const name of Object.keys(record))
      if (!ARGUMENT_FIELDS[c.operation].includes(name)) fail(c.id, `arguments has the unknown field "${name}"`);
    for (const name of ["key", "title", "identifier", "value", "algorithm", "href", "media-type"])
      if (record[name] !== undefined && typeof record[name] !== "string") fail(c.id, `arguments.${name} is not a string`);
    for (const name of ["document-ids", "hashes", "rlinks"])
      if (record[name] !== undefined && !Array.isArray(record[name])) fail(c.id, `arguments.${name} is not an array`);
    const required = c.operation === "build-hash" ? "value" : c.operation === "build-rlink" ? "href" : undefined;
    if (required !== undefined && typeof record[required] !== "string") {
      fail(c.id, `a ${c.operation} case needs arguments with a string ${required}`);
      return;
    }
    const results = [c["expected-uuid"], c["expected-element"], category].filter((value) => value !== undefined).length;
    if (results !== 1 || (c.operation !== "build-resource" && c["expected-uuid"] !== undefined)) {
      fail(c.id, `a ${c.operation} case needs exactly one of ${c.operation === "build-resource" ? "expected-uuid, " : ""}expected-element and expected-category`);
      return;
    }
    const withoutUndefined = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, x]) => x !== undefined));
    let element: Record<string, unknown>;
    let validate: ValidateFunction;
    if (c.operation === "build-hash") {
      element = withoutUndefined({ algorithm: args.algorithm ?? "SHA-256", value: args.value });
      validate = v.validateHash;
    } else if (c.operation === "build-rlink") {
      element = withoutUndefined({ href: args.href, "media-type": args["media-type"], hashes: args.hashes });
      validate = v.validateRlink;
    } else {
      const generated = args.identifier === undefined && (args.key === undefined || args.key === "");
      const uuid = args.identifier ?? (args.key ? uuidV5(KEY_NAMESPACE, args.key) : GENERATED_UUID);
      element = withoutUndefined({ uuid, title: args.title, rlinks: args.rlinks, "document-ids": args["document-ids"] });
      validate = v.validateResource;
      if (c["expected-element"] !== undefined && args.key !== undefined) fail(c.id, "a build-resource case with expected-element has no key");
      if (generated && c["expected-element"] !== undefined && typeof c["expected-element"] === "object" && c["expected-element"] !== null && Object.hasOwn(c["expected-element"], "uuid") && args.identifier === undefined)
        fail(c.id, "the identifier is generated, so expected-element has no uuid");
      if (generated && args.key === undefined && c["expected-element"] !== undefined) {
        const valid = validate(element);
        if (!valid) fail(c.id, `the element is not valid: ${JSON.stringify(validate.errors)}`);
        expectNone(c, manifestFailures("back-matter-resource", element, valid));
        delete element.uuid;
        compareElement(c, element, c["expected-element"], fail);
        return;
      }
      if (c["expected-uuid"] !== undefined) {
        if (args.key === undefined || args.key === "") fail(c.id, "the key is empty, so the builder reports an error");
        if (args.identifier !== undefined) fail(c.id, "the case has a key and an identifier, so the builder reports an error");
        else if (args.key && uuidV5(KEY_NAMESPACE, args.key) !== c["expected-uuid"])
          fail(c.id, `expected-uuid is ${c["expected-uuid"]}, but BMB-004 gives ${uuidV5(KEY_NAMESPACE, args.key)}`);
        return;
      }
    }
    const valid = validate(element) as boolean;
    const failures = manifestFailures(TYPE_OF[c.operation], element, valid);
    if (c["expected-element"] !== undefined) {
      if (!valid) fail(c.id, `the element is not valid: ${JSON.stringify(validate.errors)}`);
      expectNone(c, failures);
      compareElement(c, element, c["expected-element"], fail);
      return;
    }
    if (category !== "builder-error") fail(c.id, `a ${c.operation} case has the category builder-error`);
    // STO-014: an element that conforms to the schema and fails the manifest is invalid input (BMB-001, BMB-002 and BMB-003), and the case lists the failures.
    if (failures.length > 0 || c["expected-constraints"] !== undefined) expectFailures(c, failures);
    if (c.operation !== "build-resource") {
      if (valid && failures.length === 0) fail(c.id, "the element is valid and meets the constraint manifest, so the builder reports no error");
      return;
    }
    const emptyKey = args.key === "" && args.identifier === undefined;
    const keyAndIdentifier = args.key !== undefined && args.key !== "" && args.identifier !== undefined && UUID_V4_OR_V5.test(args.identifier);
    if ([emptyKey, keyAndIdentifier, !valid, failures.length > 0].filter(Boolean).length !== 1)
      fail(c.id, "the case needs one fault: an empty key with no identifier, a key with a valid identifier, an element that is not valid, or an element that fails the constraint manifest");
  };
}
function compareElement(c: Case, element: unknown, expected: unknown, fail: (id: string, message: string) => void) {
  if (canonicalize(JSON.stringify(element)) !== canonicalize(JSON.stringify(expected)))
    fail(c.id, `expected-element is not the element that the arguments give: ${JSON.stringify(element)}`);
}

/** The failure for binding-specific data in the corpus index (STO-003), or undefined. */
export function indexBindingData(index: object): string | undefined {
  return Object.hasOwn(index, "defect-twins")
    ? "the index has a defect-twins field. Each binding keeps its own expected failures (STO-003)."
    : undefined;
}

/** The failure for binding-specific data in a corpus case (STO-003), or undefined. */
export function caseBindingData(c: object): string | undefined {
  return Object.hasOwn(c, "known-defects")
    ? "the case has a known-defects field. Each binding keeps its own expected failures (STO-003)."
    : undefined;
}

const RESOLUTION_FIELDS = ["reference", "base-uri", "resolver", "yaml", "strict", "timestamp", "expected-base-uri", "expected-requests"] as const;
/** PRR-001: the timestamp is a `DateTimeWithTimezoneDatatype`: the pattern of the vendored schema, with the correction of PRS-028. */
const DATE_TIME_WITH_TIMEZONE = new RegExp(CORRECTED_DATE_PATTERNS.dateTimeWithTimezone);
/** The `input` of each entry of a resolver table (README, Operations). An entry with a category has none. */
export function tableInputs(resolver: unknown): string[] {
  return isObject(resolver) ? Object.values(resolver).flatMap((entry) => (isObject(entry) && typeof entry.input === "string" ? [entry.input] : [])) : [];
}
/** REF-001: a message when the resolver table of a case is not a table, or undefined. */
export function resolverTableProblem(resolver: unknown): string | undefined {
  if (!isObject(resolver)) return "resolver is not an object";
  for (const [uri, entry] of Object.entries(resolver)) {
    if (!isUri(uri) || uri.includes("#")) return `the key ${JSON.stringify(uri)} of resolver is not an absolute URI with no fragment`;
    if (!isObject(entry)) return `the entry of ${uri} is not an object`;
    const keys = Object.keys(entry).sort().join();
    if (keys === "category") {
      if (entry.category !== "not-found" && entry.category !== "read-error") return `the category of ${uri} is not not-found or read-error`;
    } else if (keys === "input" || keys === "input,retrieval-uri") {
      if (typeof entry.input !== "string" || (entry["retrieval-uri"] !== undefined && typeof entry["retrieval-uri"] !== "string"))
        return `the input and the retrieval-uri of ${uri} are not strings`;
    } else return `the entry of ${uri} has the fields ${keys}, and not input, input and retrieval-uri, or category`;
  }
  return undefined;
}
/**
 * The rules of the fields of a case that need no resolver (README, Operations): the resolution fields belong to a
 * resolve-import, resolve-link, resolve-document-link or resolve-profile case only, and each of the four operations has
 * its fields and exactly one expected result. A resolve-import case names the `href` of an import, and a resolve-link or
 * resolve-document-link case names a `link`. A resolve-link case reads no target. Only a resolve-profile case has a
 * `timestamp`, and it has no `reference`. Undefined when the case meets the rules.
 */
export function resolutionCaseProblem(c: Case): string | undefined {
  if (!RESOLUTION_OPERATIONS.includes(c.operation)) {
    const present = RESOLUTION_FIELDS.filter((name) => c[name] !== undefined);
    return present.length ? `a ${c.operation} case has no ${present.join(", ")}: only a resolution case or a check-remote-constraints case has them` : undefined;
  }
  if (c.operation === "check-remote-constraints") {
    const extra = (["reference", "timestamp", "expected-base-uri", "expected-element", "expected"] as const).filter((name) => c[name] !== undefined);
    if (extra.length) return `a check-remote-constraints case has no ${extra.join(", ")}`;
    if (typeof c.strict !== "boolean") return "strict is not true or false";
    if (c.yaml !== undefined && typeof c.yaml !== "boolean") return "yaml is not true or false";
    if (c["base-uri"] !== undefined && typeof c["base-uri"] !== "string") return "base-uri is not a string";
    const table = resolverTableProblem(c.resolver);
    if (table) return table;
    const requests = c["expected-requests"];
    if (requests !== undefined && (!Array.isArray(requests) || !requests.every((x) => typeof x === "string"))) return "expected-requests is not a list of strings";
    if ((c["expected-constraints"] === undefined) === (c["expected-category"] === undefined)) return "a check-remote-constraints case needs exactly one of expected-constraints and expected-category";
    return undefined;
  }
  if (c.strict !== undefined) return `a ${c.operation} case has no strict`;
  if (c.operation === "resolve-profile") {
    const extra = (["reference", "expected-base-uri", "expected-element"] as const).filter((name) => c[name] !== undefined);
    if (extra.length) return `a resolve-profile case has no ${extra.join(", ")}`;
    if (c.yaml !== undefined && typeof c.yaml !== "boolean") return "yaml is not true or false";
    if (c["base-uri"] !== undefined && typeof c["base-uri"] !== "string") return "base-uri is not a string";
    const table = resolverTableProblem(c.resolver);
    if (table) return table;
    if (typeof c.timestamp !== "string" || !DATE_TIME_WITH_TIMEZONE.test(c.timestamp)) return "timestamp is not a DateTimeWithTimezoneDatatype";
    const results = [c.expected, c["expected-category"]];
    if (results.filter((x) => x !== undefined).length !== 1) return "a resolve-profile case needs exactly one of expected and expected-category";
    const requests = c["expected-requests"];
    if (!Array.isArray(requests) || !requests.every((x) => typeof x === "string")) return "expected-requests is not a list of strings";
    return undefined;
  }
  if (c.timestamp !== undefined) return `a ${c.operation} case has no timestamp`;
  const link = c.operation === "resolve-link";
  const namesLink = c.operation !== "resolve-import";
  const results = link ? [c["expected-element"], c["expected-category"]] : [c.expected, c["expected-category"]];
  if (typeof c.reference !== "string" || !isNormalizedPath(c.reference)) return "reference is not a Normalized Path (RFC 9535)";
  if (c.reference.endsWith("['href']") === namesLink) return `reference is ${namesLink ? `the href of an import: a ${c.operation} case names a link` : "not an href: a resolve-import case names the href of an import"}`;
  if (c.yaml !== undefined && typeof c.yaml !== "boolean") return "yaml is not true or false";
  if (results.filter((x) => x !== undefined).length !== 1) return `a ${c.operation} case needs exactly one of ${link ? "expected-element" : "expected"} and expected-category`;
  if (link) {
    const extra = (["base-uri", "resolver", "expected-base-uri", "expected-requests", "expected"] as const).filter((name) => c[name] !== undefined);
    return extra.length ? `a resolve-link case has no ${extra.join(", ")}: it reads no target` : undefined;
  }
  if (c["expected-element"] !== undefined) return `a ${c.operation} case has no expected-element`;
  if (c["base-uri"] !== undefined && typeof c["base-uri"] !== "string") return "base-uri is not a string";
  const table = resolverTableProblem(c.resolver);
  if (table) return table;
  const requests = c["expected-requests"];
  if (!Array.isArray(requests) || !requests.every((x) => typeof x === "string")) return "expected-requests is not a list of strings";
  if (c.expected !== undefined) {
    if (!Object.hasOwn(c, "expected-base-uri") || (c["expected-base-uri"] !== null && typeof c["expected-base-uri"] !== "string")) return "a case with expected has expected-base-uri, a string or null";
  } else if (c["expected-base-uri"] !== undefined) return "a case with expected-category has no expected-base-uri";
  return undefined;
}
/** The part of a resolution that two runs with the two values of the YAML flag must share, and that a case states. */
function resolutionSummary(r: Resolution): unknown {
  if (r.kind === "error") return [r.category, r.requests];
  if (r.kind === "import") return ["import", canonicalize(r.json), r.baseUri, r.requests];
  return ["link", canonicalize(JSON.stringify(r.resource)), r.requests];
}
/** REF-006, REF-009: a message when a case with no `yaml` field gives another result for the other value of the YAML flag. */
export function yamlRunsDifference(withoutYaml: Resolution, withYaml: Resolution): string | undefined {
  return JSON.stringify(resolutionSummary(withoutYaml)) === JSON.stringify(resolutionSummary(withYaml))
    ? undefined
    : "the results differ for the two values of the YAML flag, so the case needs a yaml field";
}
/** The part of a run of the operation of CNS-028 that the two evaluators share, and that a case states. */
function remoteSummary(r: RemoteRun): unknown {
  return "category" in r
    ? ["error", r.category, r.requests]
    : ["failures", r.failures.map((f) => JSON.stringify([idOf(f.id), f.location])).sort(), r.requests];
}
/** CNS-028: a message when the two evaluators differ, or when a case with no `yaml` field gives another result for the other value of the YAML flag. */
export function remoteRunsDifference(a: { manifest: RemoteRun; reference: RemoteRun }, other?: { manifest: RemoteRun; reference: RemoteRun }): string | undefined {
  if (JSON.stringify(remoteSummary(a.manifest)) !== JSON.stringify(remoteSummary(a.reference)))
    return `the manifest evaluator gives ${JSON.stringify(remoteSummary(a.manifest))}, and the reference evaluator gives ${JSON.stringify(remoteSummary(a.reference))}`;
  if (other && JSON.stringify(remoteSummary(a.manifest)) !== JSON.stringify(remoteSummary(other.manifest)))
    return "the results differ for the two values of the YAML flag, so the case needs a yaml field";
  return undefined;
}
/** CNS-028 to CNS-030: a message when the run differs from the expected failures, category, or requests of a check-remote-constraints case. */
export function remoteMismatch(c: Case, r: RemoteRun): string | undefined {
  if (c["expected-requests"] !== undefined && JSON.stringify(c["expected-requests"]) !== JSON.stringify(r.requests))
    return `expected-requests is ${JSON.stringify(c["expected-requests"])}, but the resolver gets ${JSON.stringify(r.requests)}`;
  if (c["expected-category"] !== undefined)
    return "category" in r && r.category === c["expected-category"] ? undefined : `expected-category is ${c["expected-category"]}, but the operation gives ${"category" in r ? r.category : "failures"}`;
  if ("category" in r) return `the operation gives the category ${r.category}, and the case expects failures`;
  return constraintMismatch(c["expected-constraints"], r.failures);
}
/** The part of a profile resolution that two runs with the two values of the YAML flag must share, and that a case states. */
function profileResolutionSummary(r: ProfileResolution): unknown {
  return r.kind === "error" ? [r.category, r.requests] : ["catalog", canonicalize(r.json), r.requests];
}
/** PRR-003: a message when a resolve-profile case with no `yaml` field gives another result for the other value of the YAML flag. */
export function profileYamlRunsDifference(withoutYaml: ProfileResolution, withYaml: ProfileResolution): string | undefined {
  return JSON.stringify(profileResolutionSummary(withoutYaml)) === JSON.stringify(profileResolutionSummary(withYaml))
    ? undefined
    : "the results differ for the two values of the YAML flag, so the case needs a yaml field";
}
/** A message when the profile resolution differs from the expected category or requests of the case, or undefined. The expected file is not read. */
export function profileResolutionMismatch(c: Case, r: ProfileResolution): string | undefined {
  if (JSON.stringify(c["expected-requests"]) !== JSON.stringify(r.requests))
    return `expected-requests is ${JSON.stringify(c["expected-requests"])}, but the resolver gets ${JSON.stringify(r.requests)}`;
  if (c["expected-category"] !== undefined)
    return r.kind === "error" && r.category === c["expected-category"] ? undefined : `expected-category is ${c["expected-category"]}, but the resolution is ${r.kind === "error" ? `${r.category} (${r.message})` : r.kind}`;
  return r.kind === "error" ? `the resolution is the category ${r.category} (${r.message}), and the case expects a result` : undefined;
}
/** A message when the resolution differs from the expected result of the case, or undefined. The expected file is not read. */
export function resolutionMismatch(c: Case, r: Resolution): string | undefined {
  if (c.operation !== "resolve-link" && JSON.stringify(c["expected-requests"]) !== JSON.stringify(r.requests))
    return `expected-requests is ${JSON.stringify(c["expected-requests"])}, but the resolver gets ${JSON.stringify(r.requests)}`;
  if (c["expected-category"] !== undefined)
    return r.kind === "error" && r.category === c["expected-category"] ? undefined : `expected-category is ${c["expected-category"]}, but the resolution is ${r.kind === "error" ? `${r.category} (${r.message})` : r.kind}`;
  if (r.kind === "error") return `the resolution is the category ${r.category} (${r.message}), and the case expects a result`;
  if (r.kind === "link")
    return canonicalize(JSON.stringify(r.resource)) === canonicalize(JSON.stringify(c["expected-element"])) ? undefined : `expected-element is not the resource that the link names: ${JSON.stringify(r.resource)}`;
  return c["expected-base-uri"] === r.baseUri ? undefined : `expected-base-uri is ${JSON.stringify(c["expected-base-uri"])}, but the base URI of the target is ${JSON.stringify(r.baseUri)}`;
}
/** True when a case of `operation` can have `expected-element`: a builder case, and a resolve-link case. */
export const expectedElementAllowed = (operation: string) => BUILDERS.includes(operation) || operation === "resolve-link";
/** A message when the `sha256` of a `source` is not the digest of the bytes, or undefined. */
export function sourceMismatch(source: NonNullable<Case["source"]>, bytes: Buffer): string | undefined {
  return sha256(bytes) === source.sha256 ? undefined : "input sha256 does not match the source sha256";
}

function main(write: boolean): number {
  const failures: string[] = [];
  const fail = (id: string, message: string) => failures.push(`[corpus] ${id}: ${message}`);
  const constraints = CorpusConstraints.load(RELEASE);
  const coveredEntries = new Set<number>();
  const { expectFailures, expectNone } = expectations(fail, coveredEntries, constraints.entries);
  const checkBuilder = checkBuilderFactory(constraints, { expectFailures, expectNone }, fail);

  const { schema, ajv, validateDocument, asWritten } = loadSchema();
  // STO-112: the departures of the requirements, from the committed index, and the validators of the schema as NIST writes it.
  const departuresOf = departuresIndex(fs.readFileSync(REQUIREMENT_INDEX, "utf8"));
  const nistBranchOfRootKey = rootKeyBranches(asWritten.schema, asWritten.ajv);
  const validateResolvedCatalog = ajv.getSchema(`${schema.$id}#/definitions/oscal-complete-oscal-catalog:catalog`) as ValidateFunction;
  // The root keys of PRS-013 select the branch of their document type.
  const branchOfRootKey = rootKeyBranches(schema, ajv);
  if ([...branchOfRootKey.keys()].sort().join() !== [...DOCUMENT_TYPES].sort().join())
    fail(SCHEMA, "the root keys of the oneOf branches are not the eight document types");
  const manifest = JSON.parse(fs.readFileSync(`manifest/${RELEASE}/names.json`, "utf8")) as { types: { name: string; kind: string; sites: string[] }[] };
  // The schema of an element type of kind single-or-many is the property that holds one item or a list (CNS-023).
  const elementValidator = (type: string): ValidateFunction | undefined => {
    const keys = Object.keys(schema.definitions).filter((key) => key.split(":")[1] === type);
    if (keys.length === 1) return ajv.getSchema(`${schema.$id}#/definitions/${keys[0]}`);
    const many = manifest.types.filter((t) => t.kind === "single-or-many" && kebab(t.name) === type);
    return many.length === 1 && many[0].sites.length === 1 ? ajv.getSchema(`${schema.$id}${many[0].sites[0]}`) : undefined;
  };

  // The rlink and resource have no top-level definition. They are item schemas of the back-matter definition.
  const resourceItems = `${schema.$id}#/definitions/oscal-complete-oscal-metadata:back-matter/properties/resources/items`;
  const validateResource = ajv.getSchema(resourceItems);
  const validateRlink = ajv.getSchema(`${resourceItems}/properties/rlinks/items`);
  const validateHash = elementValidator("hash");
  if (!validateResource || !validateRlink || !validateHash) fail(SCHEMA, "the hash, rlink, or resource schema is missing");

  // The element-type names of ELV-002: one for each type of the naming manifest, in code-point order.
  const typeNames = new Map<string, string>();
  for (const { name } of manifest.types) {
    const elementType = kebab(name);
    const other = typeNames.get(elementType);
    if (other !== undefined) fail(`manifest/${RELEASE}/names.json`, `${other} and ${name} give the element type ${elementType}`);
    typeNames.set(elementType, name);
  }
  const elementTypes = [...typeNames.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

  const index = JSON.parse(fs.readFileSync(`${ROOT}/cases.json`, "utf8")) as {
    "oscal-release": string;
    categories: string[];
    cases: Case[];
  };
  if (index["oscal-release"] !== RELEASE) fail("cases.json", `oscal-release is not ${RELEASE}`);
  const indexData = indexBindingData(index);
  if (indexData !== undefined) fail("cases.json", indexData);
  // The namespace of BMB-004 (check 15).
  if (uuidV5(URL_NAMESPACE, KEY_NAMESPACE_URL) !== KEY_NAMESPACE)
    fail("BMB-004", `the namespace ${KEY_NAMESPACE} is not the UUID version 5 of ${KEY_NAMESPACE_URL}`);
  const backMatterSpec = fs.readFileSync("openspec/specs/backmatter-builders/spec.md", "utf8");
  const bmb004 = /^### Requirement: BMB-004 [\s\S]*?(?=^### |(?![\s\S]))/m.exec(backMatterSpec)?.[0] ?? "";
  if (!bmb004.includes(KEY_NAMESPACE)) fail("BMB-004", `the text of BMB-004 does not contain the namespace ${KEY_NAMESPACE}`);
  const keysDocument = fs.readFileSync("docs/back-matter-keys.md", "utf8");
  for (const value of [KEY_NAMESPACE_URL, KEY_NAMESPACE])
    if (!keysDocument.includes(value)) fail("docs/back-matter-keys.md", `the document does not contain ${value}`);
  // Check 18: the rules of `expected-locations`, and the list against the faults that the checker derives.
  const checkLocations = (c: Case, needed: boolean, faults?: string[]) => {
    const problem = expectedLocationsProblem(c, needed);
    if (problem) return fail(c.id, problem);
    const mismatch = needed && faults ? locationsMismatch(c["expected-locations"], faults) : undefined;
    if (mismatch) fail(c.id, mismatch);
  };
  const ids = specIdentifiers();
  const jsonExpected = new Set(index.cases.filter((c) => c.operation === "round-trip").map((c) => c.expected));
  const twins = new Set(
    index.cases
      .filter((c) => c.operation === "round-trip" || (REPORT_OPERATIONS.includes(c.operation) && !c.operation.startsWith("yaml-")))
      .map((c) => c.expected)
      .filter((expected): expected is string => expected !== undefined),
  );
  const seen = new Set<string>();
  const used = new Set<string>();
  const covered = new Set<string>();

  for (const c of index.cases) {
    if (seen.has(c.id)) fail(c.id, "the id is not unique");
    seen.add(c.id);
    if (!OPERATIONS.includes(c.operation)) fail(c.id, `unknown operation "${c.operation}"`);
    if (!Array.isArray(c.requirements) || c.requirements.length === 0) fail(c.id, "cites no requirement");
    for (const req of c.requirements ?? []) {
      if (!ID.test(req)) fail(c.id, `"${req}" is not a requirement or scenario identifier`);
      else if (!ids.has(req)) fail(c.id, `${req} names no heading in the specs`);
    }
    const caseData = caseBindingData(c);
    if (caseData !== undefined) fail(c.id, caseData);
    const max = c["expected-max-failures"];
    if (max !== undefined) {
      const min = c["expected-min-failures"];
      if (c.operation !== "parse") fail(c.id, "expected-max-failures applies only to a parse case");
      if (!Number.isInteger(max) || max < 1) fail(c.id, "expected-max-failures is not an integer of 1 or more");
      else if (min !== undefined && max < min) fail(c.id, "expected-max-failures is less than expected-min-failures");
    }
    const category = c["expected-category"];
    if (category !== undefined) {
      if (!index.categories.includes(category)) fail(c.id, `unknown category "${category}"`);
      covered.add(category);
    }
    const isBuilder = BUILDERS.includes(c.operation);
    const isReport = REPORT_OPERATIONS.includes(c.operation);
    if (isReport) {
      const problem = reportCaseProblem(c, twins);
      if (problem) fail(c.id, problem);
    }
    const resolutionProblem = resolutionCaseProblem(c);
    if (resolutionProblem) fail(c.id, resolutionProblem);
    if (!isBuilder) {
      if (c.arguments !== undefined) fail(c.id, "only a builder case has arguments");
      if (!RESOLUTION_OPERATIONS.includes(c.operation) && c["expected-element"] !== undefined && !expectedElementAllowed(c.operation)) fail(c.id, "only a builder case or a resolve-link case has expected-element");
    }
    if (c.operation !== "build-resource" && c["expected-uuid"] !== undefined)
      fail(c.id, "only a build-resource case has expected-uuid");
    const listed = c["expected-constraints"];
    if (listed !== undefined) {
      if (c.operation !== "parse" && c.operation !== "validate-element" && c.operation !== "check-remote-constraints" && !isBuilder && !isReport)
        fail(c.id, "expected-constraints applies only to a parse, validate-element, check-remote-constraints, report, or builder case");
      const problem = expectedConstraintsProblem(listed, isReport || c.operation === "check-remote-constraints", isReport || c.operation === "parse");
      if (problem) fail(c.id, problem);
    }
    if (c["expected-locations"] !== undefined && c.operation !== "parse" && c.operation !== "validate-element")
      fail(c.id, "expected-locations applies only to a parse or validate-element case");
    // Check 24: the rules of `expected-departures`. The list against the departures of the faults is compared in the parse case.
    const departuresProblem = expectedDeparturesProblem(c);
    if (departuresProblem) fail(c.id, departuresProblem);
    // Check 23: the rules of `expected-version-property`. The input text is read for a parse and a yaml-parse case.
    if (c["expected-version-property"] !== undefined) {
      let text: string | undefined;
      try {
        if ((c.operation === "parse" || c.operation === "yaml-parse") && c.input !== undefined)
          text = new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(path.join(ROOT, c.input)));
      } catch {
        // An input that cannot be read or decoded has no declared version.
      }
      const problem = expectedVersionPropertyProblem(c, index["oscal-release"], text, validateDocument);
      if (problem) fail(c.id, problem);
    }
    if (isBuilder) {
      if (validateResource && validateRlink && validateHash) checkBuilder(c, { validateResource, validateRlink, validateHash });
      continue;
    }
    if (c.operation === "element-types") {
      if (c.input !== undefined) fail(c.id, "an element-types case has no input");
      if (!c.expected) {
        fail(c.id, "an element-types case needs an expected file");
        continue;
      }
      used.add(c.expected);
      const canonical = canonicalize(JSON.stringify(elementTypes));
      const expectedPath = path.join(ROOT, c.expected);
      if (write) {
        fs.mkdirSync(path.dirname(expectedPath), { recursive: true });
        fs.writeFileSync(expectedPath, canonical);
      }
      if (!fs.existsSync(expectedPath) || fs.readFileSync(expectedPath, "utf8") !== canonical)
        fail(c.id, `${c.expected} is not the canonical form of the element-type list. Run \`npm run corpus:write\`.`);
      continue;
    }
    if (c.input === undefined) {
      fail(c.id, "the case has no input");
      continue;
    }
    const inputPath = path.join(ROOT, c.input);
    // A file-category case supplies no existing input to the operation: parseFileProblem checks the path condition.
    const reportFileCategory =
      (c.operation === "parse-report-file" || c.operation === "yaml-parse-report-file") && category !== undefined;
    if (
      c.operation !== "parse-file" &&
      c.operation !== "yaml-parse-file" &&
      !reportFileCategory &&
      !(c.operation === "facade" && category !== undefined)
    ) {
      used.add(c.input);
      if (!fs.existsSync(inputPath)) {
        fail(c.id, `input ${c.input} does not exist`);
        continue;
      }
    }

    if (c["expected-absent-keys"] !== undefined && c.operation !== "yaml-round-trip")
      fail(c.id, `a ${c.operation} case has no expected-absent-keys`);
    const form = c["input-form"];
    if (!inputFormAllowed(c.operation, form)) fail(c.id, `input-form "${form}" is not valid for a ${c.operation} case`);

    switch (c.operation) {
      case "round-trip": {
        const bytes = fs.readFileSync(inputPath);
        const doc: unknown = JSON.parse(bytes.toString("utf8"));
        const input = documentInput(c, validateDocument);
        if (!input) fail(c.id, `input is not valid: ${ajv.errorsText(validateDocument.errors)}`);
        else expectNone(c, constraints.ofDocument(input.document));
        if (!c["document-type"] || !Object.hasOwn(doc as object, c["document-type"]))
          fail(c.id, `input root is not document-type "${c["document-type"]}"`);
        if (c.source && sha256(bytes) !== c.source.sha256) fail(c.id, "input sha256 does not match the source sha256");
        if (!c.expected) {
          fail(c.id, "a round-trip case needs an expected file");
          break;
        }
        used.add(c.expected);
        const canonical = canonicalize(bytes.toString("utf8"));
        const expectedPath = path.join(ROOT, c.expected);
        if (write) {
          fs.mkdirSync(path.dirname(expectedPath), { recursive: true });
          fs.writeFileSync(expectedPath, canonical);
        }
        if (!fs.existsSync(expectedPath) || fs.readFileSync(expectedPath, "utf8") !== canonical)
          fail(c.id, `${c.expected} is not the canonical form of the input. Run \`npm run corpus:write\`.`);
        break;
      }
      case "parse": {
        const bytes = fs.readFileSync(inputPath);
        let text: string;
        try {
          text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        } catch {
          if (c["input-form"] !== "bytes") fail(c.id, 'input is not UTF-8, so input-form must be "bytes"');
          checkLocations(c, false);
          break;
        }
        if (c.requirements.some((r) => r === "PRS-020.01" || r === "PRS-020.02")) {
          const problem = duplicateKeyCaseProblem(text, (document) => validateDocument(document) as boolean);
          if (problem !== undefined) fail(c.id, problem);
        }
        if (c.requirements.some((r) => r === "PRS-023.01" || r === "PRS-023.02")) {
          const problem = loneSurrogateCaseProblem(text, (document) => (validateDocument(document) as boolean) && constraints.ofDocument(document).length === 0);
          if (problem !== undefined) fail(c.id, problem);
        }
        let doc: unknown;
        try {
          doc = readJsonInput(text);
        } catch {
          checkLocations(c, false);
          break;
        }
        const parsed = documentInput(c, validateDocument);
        if (parsed) {
          if (c["expected-constraints"] === undefined) fail(c.id, "input is valid against the schema and the case has no expected-constraints, so parsing it is not an error");
          else expectFailures(c, constraints.ofDocument(parsed.document));
          checkLocations(c, false);
          break;
        }
        if (c["expected-constraints"] !== undefined) fail(c.id, "the input does not conform to the schema, so the case has no expected-constraints");
        const min = c["expected-min-failures"];
        if (min !== undefined && (validateDocument.errors?.length ?? 0) < min)
          fail(c.id, `the schema reports ${validateDocument.errors?.length} failures, fewer than ${min}`);
        // PRS-021, PRS-022, PRS-030: the faults of an input that names one document type, and their departures.
        const inputFaults = parseInputFaults(doc, max, branchOfRootKey, nistBranchOfRootKey, departuresOf);
        for (const failure of inputFaults.failures) fail(c.id, failure);
        checkLocations(c, inputFaults.faults !== undefined, inputFaults.faults);
        if (departuresProblem === undefined && inputFaults.departures !== undefined) {
          const mismatch = departuresMismatch(c["expected-departures"], inputFaults.departures);
          if (mismatch) fail(c.id, c["expected-locations"] === undefined ? `${mismatch}. A case states them with expected-max-failures, expected-locations and expected-departures` : mismatch);
        }
        break;
      }
      case "parse-report":
      case "parse-report-file":
      case "parse-report-typed": {
        if (category === undefined) {
          if (c["expected-constraints"] === undefined || c.expected === undefined) break;
          let text: string;
          try {
            text = new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(inputPath));
          } catch {
            fail(c.id, "input is not UTF-8");
            break;
          }
          let document: unknown;
          try {
            document = readJsonInput(text);
          } catch {
            fail(c.id, "input is not valid JSON");
            break;
          }
          if (!validateDocument(document)) {
            fail(c.id, `input is not valid: ${ajv.errorsText(validateDocument.errors)}`);
            break;
          }
          if (c.operation === "parse-report-typed" && (!c["document-type"] || !Object.hasOwn(document as object, c["document-type"])))
            fail(c.id, `input root is not document-type "${c["document-type"]}"`);
          expectFailures(c, constraints.ofDocument(document));
          used.add(c.expected);
          const canonical = canonicalize(text);
          const expectedPath = path.join(ROOT, c.expected);
          if (write && !jsonExpected.has(c.expected)) {
            fs.mkdirSync(path.dirname(expectedPath), { recursive: true });
            fs.writeFileSync(expectedPath, canonical);
          }
          if (!fs.existsSync(expectedPath) || fs.readFileSync(expectedPath, "utf8") !== canonical)
            fail(c.id, `${c.expected} is not the canonical form of the input. Run \`npm run corpus:write\`.`);
          break;
        }
        if (c.operation === "parse-report") {
          if (category !== "parse-error") break;
          let text: string;
          try {
            text = new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(inputPath));
          } catch {
            if (c["input-form"] !== "bytes") fail(c.id, 'input is not UTF-8, so input-form must be "bytes"');
            break;
          }
          let document: unknown;
          try {
            document = readJsonInput(text);
          } catch {
            break;
          }
          if (validateDocument(document)) fail(c.id, "input is valid against the schema, so parsing it is not an error");
          break;
        }
        if (c.operation === "parse-report-file") {
          const exists = fs.existsSync(inputPath);
          const problem = parseFileProblem("parse-file", category, exists, exists && fs.statSync(inputPath).isDirectory(), c.input);
          if (problem) fail(c.id, problem);
          break;
        }
        let document: unknown;
        try {
          document = readJsonInput(fs.readFileSync(inputPath, "utf8"));
        } catch {
          fail(c.id, "input is not valid JSON");
          break;
        }
        if (!validateDocument(document)) {
          fail(c.id, `input is not valid: ${ajv.errorsText(validateDocument.errors)}`);
          break;
        }
        expectNone(c, constraints.ofDocument(document));
        const mismatch = typeMismatch(c["document-type"], document as object);
        if (mismatch) fail(c.id, mismatch);
        break;
      }
      case "parse-typed": {
        const doc = JSON.parse(fs.readFileSync(inputPath, "utf8")) as object;
        const typed = documentInput(c, validateDocument);
        if (!typed) fail(c.id, "input is not valid, so the case would not isolate the type check");
        else expectNone(c, constraints.ofDocument(typed.document));
        const mismatch = typeMismatch(c["document-type"], doc);
        if (mismatch) fail(c.id, mismatch);
        break;
      }
      case "parse-file":
      case "yaml-parse-file": {
        const exists = fs.existsSync(inputPath);
        const problem = parseFileProblem(c.operation, category, exists, exists && fs.statSync(inputPath).isDirectory(), c.input);
        if (problem) fail(c.id, problem);
        break;
      }
      case "facade": {
        if ((category === undefined) === (c.expected === undefined)) {
          fail(c.id, "a facade case needs exactly one of expected and expected-category");
          break;
        }
        if (category !== undefined) {
          if (category !== "not-found") fail(c.id, "a facade case with expected-category has the category not-found");
          if (form !== "path") fail(c.id, 'a facade case with expected-category has input-form "path"');
          if (fs.existsSync(inputPath)) fail(c.id, `${c.input} exists, so it cannot test not-found`);
          break;
        }
        const expectedFile = c.expected as string;
        used.add(expectedFile);
        const text = fs.readFileSync(inputPath, "utf8");
        const doc: unknown = JSON.parse(text);
        const facade = documentInput(c, validateDocument);
        if (!facade) fail(c.id, `input is not valid: ${ajv.errorsText(validateDocument.errors)}`);
        else expectNone(c, constraints.ofDocument(facade.document));
        const rootKeys = doc !== null && typeof doc === "object" ? Object.keys(doc) : [];
        if (rootKeys.length !== 1 || rootKeys[0] !== c["document-type"])
          fail(c.id, `the root keys of the input are not only document-type "${c["document-type"]}"`);
        if (!jsonExpected.has(expectedFile)) fail(c.id, `${expectedFile} is not the expected file of a round-trip case`);
        const expectedPath = path.join(ROOT, expectedFile);
        if (!fs.existsSync(expectedPath) || fs.readFileSync(expectedPath, "utf8") !== canonicalize(text))
          fail(c.id, `${expectedFile} is not the canonical form of the input`);
        break;
      }
      case "assessment-period": {
        const doc = JSON.parse(fs.readFileSync(inputPath, "utf8")) as Record<string, unknown>;
        const supported = Object.hasOwn(doc, "assessment-plan") || Object.hasOwn(doc, "assessment-results");
        const expectedPeriod = c["expected-period"];
        if ((category === undefined) === (expectedPeriod === undefined)) {
          fail(c.id, "an assessment-period case needs exactly one of expected-category and expected-period");
          break;
        }
        if (expectedPeriod === undefined) {
          if (supported) fail(c.id, "input supports the assessment period, so it cannot test access-error");
          break;
        }
        const period = documentInput(c, validateDocument);
        if (!period) fail(c.id, `input is not valid: ${ajv.errorsText(validateDocument.errors)}`);
        else expectNone(c, constraints.ofDocument(period.document));
        if (!supported) {
          fail(c.id, "input is not an Assessment Plan or Assessment Results, so it has no assessment period");
          break;
        }
        for (const message of periodMismatches(expectedPeriod, assessmentPeriod(doc))) fail(c.id, message);
        break;
      }
      case "validate-element": {
        const listed = elementTypes.includes(c["element-type"] ?? "");
        if (category === "unknown-element-type" ? listed : c["expected-valid"] !== undefined && !listed)
          fail(c.id, `element type "${c["element-type"]}" ${listed ? "is" : "is not"} in the element-type list`);
        const validate = elementValidator(c["element-type"] ?? "");
        if (category === "unknown-element-type") {
          if (validate) fail(c.id, `element type "${c["element-type"]}" exists`);
          checkLocations(c, false);
          break;
        }
        if (!validate) {
          fail(c.id, `element type "${c["element-type"]}" has no unique schema definition`);
          checkLocations(c, false);
          break;
        }
        const element: unknown = JSON.parse(fs.readFileSync(inputPath, "utf8"));
        const valid = validate(element);
        if (!valid) {
          if (c["expected-valid"] !== false) fail(c.id, `the schema reports valid=false, not ${c["expected-valid"]}: ${ajv.errorsText(validate.errors)}`);
          if (c["expected-constraints"] !== undefined) fail(c.id, "the input does not conform to the schema, so the case has no expected-constraints");
          // ELV-006: the location of a fault of an element starts with `$[0]`, as CNS-024 wraps the element in an array.
          checkLocations(c, c["expected-valid"] === false, schemaFaults(validate.errors ?? [], element, "$[0]"));
        } else {
          checkLocations(c, false);
          if (c["expected-valid"] === true) {
            if (c["expected-constraints"] !== undefined) fail(c.id, "expected-valid is true, so the case has no expected-constraints");
            expectNone(c, constraints.ofElement(c["element-type"] ?? "", element));
          } else if (c["expected-constraints"] === undefined) fail(c.id, "the schema reports valid=true, not false, and the case has no expected-constraints");
          else expectFailures(c, constraints.ofElement(c["element-type"] ?? "", element));
        }
        break;
      }
      case "yaml-round-trip": {
        const bytes = fs.readFileSync(inputPath);
        const result = readYaml(bytes, validateDocument);
        if (!result.ok) {
          fail(c.id, `the YAML reader rejects the input (${result.fault}): ${result.detail}`);
          break;
        }
        expectNone(c, constraints.ofDocument(result.value));
        if (!c["document-type"] || !Object.hasOwn(result.value as object, c["document-type"]))
          fail(c.id, `input root is not document-type "${c["document-type"]}"`);
        const absent = c["expected-absent-keys"];
        if (absent !== undefined) {
          const present = keysPresent(result.value, absent);
          if (absent.length === 0) fail(c.id, "expected-absent-keys is empty");
          if (present.length > 0) fail(c.id, `the input holds ${present.join(", ")}, so the keys are not absent fields`);
        }
        if (c.source && sha256(bytes) !== c.source.sha256) fail(c.id, "input sha256 does not match the source sha256");
        if (!c.expected) {
          fail(c.id, "a yaml-round-trip case needs an expected file");
          break;
        }
        used.add(c.expected);
        const canonical = canonicalize(result.json);
        const expectedPath = path.join(ROOT, c.expected);
        if (c.source) {
          // A copied NIST example uses the expected file of its JSON twin, so the reader does not set the expectation.
          if (!jsonExpected.has(c.expected)) fail(c.id, `${c.expected} is not the expected file of a round-trip case`);
        } else if (write) {
          fs.mkdirSync(path.dirname(expectedPath), { recursive: true });
          fs.writeFileSync(expectedPath, canonical);
        }
        if (!fs.existsSync(expectedPath) || fs.readFileSync(expectedPath, "utf8") !== canonical)
          fail(c.id, `${c.expected} is not the canonical form of the YAML input`);
        break;
      }
      case "yaml-parse-typed": {
        const result = readYaml(fs.readFileSync(inputPath), validateDocument);
        if (!result.ok) {
          fail(c.id, `the YAML reader rejects the input (${result.fault}), so the case would not isolate the type check: ${result.detail}`);
          break;
        }
        expectNone(c, constraints.ofDocument(result.value));
        const mismatch = typeMismatch(c["document-type"], result.value as object);
        if (mismatch) fail(c.id, mismatch);
        break;
      }
      case "yaml-parse-report":
      case "yaml-parse-report-file":
      case "yaml-parse-report-typed": {
        if (category === undefined) {
          if (c["expected-constraints"] === undefined || c.expected === undefined) break;
          const result = readYaml(fs.readFileSync(inputPath), validateDocument);
          if (!result.ok) {
            fail(c.id, `the YAML reader rejects the input (${result.fault}): ${result.detail}`);
            break;
          }
          if (c.operation === "yaml-parse-report-typed" && (!c["document-type"] || !Object.hasOwn(result.value as object, c["document-type"])))
            fail(c.id, `input root is not document-type "${c["document-type"]}"`);
          expectFailures(c, constraints.ofDocument(result.value));
          used.add(c.expected);
          const expectedPath = path.join(ROOT, c.expected);
          if (!fs.existsSync(expectedPath) || fs.readFileSync(expectedPath, "utf8") !== canonicalize(result.json))
            fail(c.id, `${c.expected} is not the canonical form of the YAML input`);
          break;
        }
        if (c.operation === "yaml-parse-report") {
          if (category !== "parse-error") break;
          const result = readYaml(fs.readFileSync(inputPath), validateDocument);
          if (result.ok) fail(c.id, "the YAML reader accepts the input, so parsing it is not an error");
          break;
        }
        if (c.operation === "yaml-parse-report-file") {
          const exists = fs.existsSync(inputPath);
          const problem = parseFileProblem("yaml-parse-file", category, exists, exists && fs.statSync(inputPath).isDirectory(), c.input);
          if (problem) fail(c.id, problem);
          break;
        }
        const result = readYaml(fs.readFileSync(inputPath), validateDocument);
        if (!result.ok) {
          fail(c.id, `the YAML reader rejects the input (${result.fault}), so the case would not isolate the type check: ${result.detail}`);
          break;
        }
        expectNone(c, constraints.ofDocument(result.value));
        const mismatch = typeMismatch(c["document-type"], result.value as object);
        if (mismatch) fail(c.id, mismatch);
        break;
      }
      case "resolve-import":
      case "resolve-link":
      case "resolve-document-link": {
        if (resolutionProblem) break;
        const input = documentInput(c, validateDocument);
        if (!input) {
          fail(c.id, fs.statSync(inputPath).isFile() ? `input is not valid: ${ajv.errorsText(validateDocument.errors)}` : `input ${c.input} is not a file`);
          break;
        }
        expectNone(c, constraints.ofDocument(input.document));
        if (c.source) {
          const problem = sourceMismatch(c.source, fs.readFileSync(inputPath));
          if (problem) fail(c.id, problem);
        }
        for (const file of tableInputs(c.resolver)) {
          used.add(file);
          if (!fs.existsSync(path.join(ROOT, file))) fail(c.id, `the resolver table names ${file}, which does not exist`);
        }
        // A case with no yaml field runs with both values of the flag, and the runs must agree.
        const runs: Resolution[] = [];
        try {
          for (const yaml of c.yaml === undefined ? [false, true] : [c.yaml])
            runs.push((c.operation === "resolve-document-link" ? resolveDocumentLink : resolveReference)(input.document, c.reference as string, c["base-uri"], c.resolver as ResolverTable, yaml));
        } catch (error) {
          fail(c.id, `the reference resolver cannot run the case: ${(error as Error).message}`);
          break;
        }
        if (runs.length === 2) {
          const difference = yamlRunsDifference(runs[0], runs[1]);
          if (difference) fail(c.id, difference);
        }
        const resolution = runs[0];
        const mismatch = resolutionMismatch(c, resolution);
        if (mismatch) fail(c.id, mismatch);
        if (resolution.kind === "import" && c.expected !== undefined) {
          expectNone(c, constraints.ofDocument(resolution.target));
          used.add(c.expected);
          const canonical = canonicalize(resolution.json);
          const expectedPath = path.join(ROOT, c.expected);
          if (write && !jsonExpected.has(c.expected)) {
            fs.mkdirSync(path.dirname(expectedPath), { recursive: true });
            fs.writeFileSync(expectedPath, canonical);
          }
          if (!fs.existsSync(expectedPath) || fs.readFileSync(expectedPath, "utf8") !== canonical)
            fail(c.id, `${c.expected} is not the canonical form of the target. Run \`npm run corpus:write\`.`);
        }
        break;
      }
      case "check-remote-constraints": {
        if (resolutionProblem) break;
        const input = documentInput(c, validateDocument);
        if (!input) {
          fail(c.id, fs.statSync(inputPath).isFile() ? `input is not valid: ${ajv.errorsText(validateDocument.errors)}` : `input ${c.input} is not a file`);
          break;
        }
        // D1: the parse operation reads no other document, so the input meets the manifest without the remote keys.
        expectNone(c, constraints.ofDocument(input.document));
        if (c.source) {
          const problem = sourceMismatch(c.source, fs.readFileSync(inputPath));
          if (problem) fail(c.id, problem);
        }
        for (const file of tableInputs(c.resolver)) {
          used.add(file);
          if (!fs.existsSync(path.join(ROOT, file))) fail(c.id, `the resolver table names ${file}, which does not exist`);
        }
        const runs: Array<ReturnType<CorpusConstraints["ofDocumentRemote"]>> = [];
        try {
          for (const yaml of c.yaml === undefined ? [false, true] : [c.yaml])
            runs.push(constraints.ofDocumentRemote(input.document, c["base-uri"], c.resolver as ResolverTable, c.strict as boolean, yaml));
        } catch (error) {
          fail(c.id, `the evaluators cannot run the case: ${(error as Error).message}`);
          break;
        }
        const difference = remoteRunsDifference(runs[0], runs[1]) ?? (runs[1] ? remoteRunsDifference(runs[1]) : undefined);
        if (difference) fail(c.id, difference);
        const mismatch = remoteMismatch(c, runs[0].reference);
        if (mismatch) fail(c.id, mismatch);
        break;
      }
      case "resolve-profile": {
        if (resolutionProblem) break;
        const input = documentInput(c, validateDocument);
        if (!input) {
          fail(c.id, fs.statSync(inputPath).isFile() ? `input is not valid: ${ajv.errorsText(validateDocument.errors)}` : `input ${c.input} is not a file`);
          break;
        }
        expectNone(c, constraints.ofDocument(input.document));
        if (c.source) {
          const problem = sourceMismatch(c.source, fs.readFileSync(inputPath));
          if (problem) fail(c.id, problem);
        }
        for (const file of tableInputs(c.resolver)) {
          used.add(file);
          if (!fs.existsSync(path.join(ROOT, file))) fail(c.id, `the resolver table names ${file}, which does not exist`);
        }
        // A case with no yaml field runs with both values of the flag, and the runs must agree.
        const runs: ProfileResolution[] = [];
        try {
          for (const yaml of c.yaml === undefined ? [false, true] : [c.yaml])
            runs.push(
              resolveProfile(input.document, c["base-uri"], c.resolver as ResolverTable, c.timestamp as string, yaml, (file) =>
                fs.readFileSync(path.join(ROOT, file)),
              ),
            );
        } catch (error) {
          fail(c.id, `the profile resolver cannot run the case: ${(error as Error).message}`);
          break;
        }
        if (runs.length === 2) {
          const difference = profileYamlRunsDifference(runs[0], runs[1]);
          if (difference) fail(c.id, difference);
        }
        const resolution = runs[0];
        const mismatch = profileResolutionMismatch(c, resolution);
        if (mismatch) fail(c.id, mismatch);
        if (resolution.kind === "catalog" && c.expected !== undefined) {
          used.add(c.expected);
          // PRR-002: the target is schema-valid, and can fail the constraint manifest.
          if (!validateResolvedCatalog(resolution.catalog))
            fail(c.id, `the resolved catalog is not valid against the schema: ${ajv.errorsText(validateResolvedCatalog.errors)}`);
          const canonical = canonicalize(resolution.json);
          const expectedPath = path.join(ROOT, c.expected);
          if (write && !jsonExpected.has(c.expected)) {
            fs.mkdirSync(path.dirname(expectedPath), { recursive: true });
            fs.writeFileSync(expectedPath, canonical);
          }
          if (!fs.existsSync(expectedPath) || fs.readFileSync(expectedPath, "utf8") !== canonical)
            fail(c.id, `${c.expected} is not the canonical form of the resolved catalog. Run \`npm run corpus:write\`.`);
        }
        break;
      }
      case "yaml-parse": {
        const result = readYaml(fs.readFileSync(inputPath), validateDocument);
        if (result.ok) {
          fail(c.id, "the YAML reader accepts the input, so parsing it is not an error");
          break;
        }
        if (result.fault === "not-utf-8" && c["input-form"] !== "bytes")
          fail(c.id, 'input is not UTF-8, so input-form must be "bytes"');
        if (!c.notes?.includes(`\`${result.fault}\``))
          fail(c.id, `the notes do not name the fault code \`${result.fault}\` of the reader: ${result.detail}`);
        const min = c["expected-min-failures"];
        if (min !== undefined && result.locations.length < min)
          fail(c.id, `the reader reports ${result.locations.length} failing locations, fewer than ${min}`);
        break;
      }
    }
  }

  for (const category of index.categories) {
    if (!covered.has(category)) fail("cases.json", `category ${category} has no case`);
  }
  for (const file of corpusFiles()) {
    if (!used.has(file)) fail(file, "no case uses this file");
  }
  for (const message of uncoveredEntries(constraints.entries, coveredEntries)) fail("cases.json", message);
  // Check 19 (STO-005).
  const validDocuments = corpusFiles()
    .filter((file) => file.startsWith("documents/valid/") && file.endsWith(".json"))
    .map((file) => JSON.parse(fs.readFileSync(`${ROOT}/${file}`, "utf8")) as unknown);
  const required = (JSON.parse(fs.readFileSync(`${ROOT}/required-keys.json`, "utf8")) as { pairs: string[] }).pairs;
  for (const pair of unusedKeyPairs(required, validDocuments))
    fail("required-keys.json", `no JSON document in documents/valid/ uses the key pair ${pair} (STO-005)`);
  checkDocumentRegister(index.cases, write, fail);

  for (const failure of failures) console.error(failure);
  console.log(
    failures.length
      ? `\n${failures.length} corpus failure(s)`
      : `corpus: ok (${index.cases.length} cases, ${covered.size} error categories)`,
  );
  return failures.length ? 1 : 0;
}

/** The self-tests of check 25 (STO-117 to STO-120), on in-memory registers, cases and documents. */
function registerSelfTests(): Array<[string, () => boolean | string]> {
  const source = { repository: "https://github.com/usnistgov/oscal-content", commit: "c0ffee", path: "examples/catalog/json/basic_catalog.json", sha256: "ab12" };
  const entry = (more: Partial<RegisterEntry> = {}): RegisterEntry => ({ use: "Tests a thing.", origin: "written", ...more });
  const register = (documents: Record<string, RegisterEntry>, limits: Register["limits"] = []): Register => ({ limits, documents: new Map(Object.entries(documents)) });
  const generated = "documents/invalid/constraints/oscal-activity-values.json";
  const cases: IndexCase[] = [
    { id: "round-trip/catalog", input: "documents/valid/catalog.json", requirements: ["PRS-001"], source },
    { id: "parse/nested", input: "documents/invalid/nested-control-part-name.json", requirements: ["PRS-002"] },
    { id: "validate-element/hash-wrong-length", input: "elements/hash-wrong-length.json", requirements: ["ELV-001"], "expected-valid": false },
    { id: "parse/constraint/oscal-activity-values", input: generated, requirements: ["CNS-001"], "expected-constraints": [{ id: "oscal-activity-values", location: "$['catalog']" }] },
    { id: "resolve-import/basic", input: "documents/resolution/profile.json", requirements: ["REF-001"], resolver: { "https://example.org/rp-basic.json": { input: "documents/resolution/rp-basic.json" } } },
    { id: "resolve-import/other", input: "documents/resolution/profile.json", requirements: ["REF-002", "REF-001"], resolver: { "https://example.org/c.json": { input: "documents/resolution/rp-basic.json" } } },
  ];
  const documents = [
    "documents/valid/catalog.json",
    "documents/invalid/nested-control-part-name.json",
    "elements/hash-wrong-length.json",
    generated,
    "documents/resolution/profile.json",
    "documents/resolution/rp-basic.json",
  ];
  const complete = (): Record<string, RegisterEntry> => ({
    "documents/valid/catalog.json": entry({ origin: "copy" }),
    "documents/invalid/nested-control-part-name.json": entry({ fault: "A part name is nested." }),
    "elements/hash-wrong-length.json": entry({ fault: "The value is too short." }),
    "documents/resolution/profile.json": entry(),
    "documents/resolution/rp-basic.json": entry(),
  });
  const failuresOf = (documents_: Record<string, RegisterEntry>, files: string[] = documents, cs: IndexCase[] = cases) => checkRegister(register(documents_), files, cs);
  /** True when there is no failure, and the failure lines otherwise, for a self-test to print. */
  const noFailures = (failures: string[]) => failures.length === 0 || JSON.stringify(failures);
  /** True when exactly one failure names `path`, and no other failure exists. */
  const namesOnly = (failures: string[], path: string) => (failures.length === 1 && failures[0].startsWith(`${path}: `)) || JSON.stringify(failures);
  const sizes = (extra: Array<[string, number]> = []) => [...documents.map((path, n) => ({ path, size: 100 + n })), ...extra.map(([path, size]) => ({ path, size }))];
  const render = (r: Register = register(complete()), docs = sizes(), cs = cases) => renderIndex(r, docs, cs);
  return [
    ["extra: STO-117: a complete register has no failure", () => noFailures(failuresOf(complete()))],
    ["STO-117.01: a document without an entry", () => {
      const { "documents/valid/catalog.json": _gone, ...rest } = complete();
      void _gone;
      return namesOnly(failuresOf(rest), "documents/valid/catalog.json");
    }],
    ["STO-117.02: an entry of a removed document", () => namesOnly(failuresOf({ ...complete(), "documents/valid/gone.json": entry() }), "documents/valid/gone.json")],
    ["STO-117.03: an entry of a generated document", () => namesOnly(failuresOf({ ...complete(), [generated]: entry({ fault: "x" }) }), generated)],
    ["STO-117.04: a README file is not a document", () => {
      // The checker walks the corpus with isDocumentName, so a README.md needs no case and no entry.
      const readme = "documents/valid/README.md";
      const listed = [...documents, readme].filter((file) => isDocumentName(file.slice(file.lastIndexOf("/") + 1)));
      const failures = failuresOf(complete(), listed);
      return (!listed.includes(readme) && !failures.some((f) => f.includes(readme)) && failures.length === 0) || JSON.stringify([listed, failures]);
    }],
    ["STO-118.01: a copy without a source", () => {
      const docs = { ...complete(), "documents/valid/minimal-catalog.json": entry({ origin: "copy" }) };
      const cs = [...cases, { id: "round-trip/minimal", input: "documents/valid/minimal-catalog.json", requirements: [] }];
      return namesOnly(failuresOf(docs, [...documents, "documents/valid/minimal-catalog.json"], cs), "documents/valid/minimal-catalog.json");
    }],
    ["STO-118.02: a source without a copy", () => namesOnly(failuresOf({ ...complete(), "documents/valid/catalog.json": entry() }), "documents/valid/catalog.json")],
    ["STO-118.03: an extract that does not state what was removed", () =>
      namesOnly(failuresOf({ ...complete(), "documents/resolution/profile.json": entry({ origin: "extract" }) }), "documents/resolution/profile.json")],
    ["STO-118.04: an invalid document without a fault", () =>
      namesOnly(failuresOf({ ...complete(), "documents/invalid/nested-control-part-name.json": entry() }), "documents/invalid/nested-control-part-name.json")],
    ["STO-118.05: an invalid element without a fault", () => namesOnly(failuresOf({ ...complete(), "elements/hash-wrong-length.json": entry() }), "elements/hash-wrong-length.json")],
    ["STO-118.06: a valid document with a fault", () =>
      namesOnly(failuresOf({ ...complete(), "documents/valid/catalog.json": entry({ origin: "copy", fault: "x" }) }), "documents/valid/catalog.json")],
    ["extra: STO-118: a document of documents/resolution/ can state a fault, and an extract states what was removed", () => {
      const docs = { ...complete(), "documents/resolution/profile.json": entry({ origin: "extract", removed: "Removed the imports.", fault: "The href is empty." }) };
      return noFailures(failuresOf(docs));
    }],
    ["extra: STO-118: removed is allowed only for the origin extract", () =>
      namesOnly(failuresOf({ ...complete(), "documents/resolution/profile.json": entry({ removed: "x" }) }), "documents/resolution/profile.json")],
    ["extra: STO-117: a YAML error is one failure that names the register", () => {
      const out = parseRegister("limits: [\ndocuments: {}");
      return (out.register === undefined && out.failures.length === 1 && out.failures[0].startsWith(`${REGISTER_FILE}: `)) || JSON.stringify(out);
    }],
    ["extra: STO-117: a duplicate key is a failure of the register", () => {
      const out = parseRegister("limits: []\ndocuments:\n  a.json: {use: x, origin: written}\n  a.json: {use: y, origin: written}\n");
      return (out.register === undefined && out.failures.length === 1 && out.failures[0].startsWith(`${REGISTER_FILE}: `)) || JSON.stringify(out);
    }],
    ["extra: STO-117: an unknown member of the register or of an entry is a failure", () => {
      const root = parseRegister("limits: []\ndocuments: {}\nother: 1\n");
      const member = parseRegister("limits: []\ndocuments:\n  a.json: {use: x, origin: written, note: y}\n");
      return (
        (root.failures.length === 1 && root.failures[0].includes("other") && member.failures.length === 1 && member.failures[0].startsWith("a.json: ") && member.failures[0].includes("note")) ||
        JSON.stringify([root, member])
      );
    }],
    ["extra: STO-117: an empty use is a failure that names the path", () => {
      const out = parseRegister("limits: []\ndocuments:\n  a.json: {use: '  ', origin: written}\n");
      return (out.register === undefined && out.failures.length === 1 && out.failures[0].startsWith("a.json: ")) || JSON.stringify(out);
    }],
    ["extra: STO-117: a limit with a missing reason is a failure", () => {
      const out = parseRegister("limits:\n  - limit: a\ndocuments: {}\n");
      return (out.failures.length === 1 && out.failures[0].startsWith(`${REGISTER_FILE}: limits item 1`)) || JSON.stringify(out);
    }],
    ["extra: STO-117: a valid register parses, with trimmed text", () => {
      const out = parseRegister("limits:\n  - limit: ' a '\n    reason: b\ndocuments:\n  a.json: {use: ' x ', origin: written}\n");
      return (out.failures.length === 0 && out.register?.limits[0].limit === "a" && out.register.documents.get("a.json")?.use === "x") || JSON.stringify(out);
    }],
    ["extra: STO-117: a root of the wrong shape is a failure and no register", () => {
      const out = parseRegister("- one\n- two\n");
      return (out.register === undefined && out.failures.length === 1 && out.failures[0] === `${REGISTER_FILE}: the root is not a mapping`) || JSON.stringify(out);
    }],
    ["extra: STO-117: a missing root member or wrong member types are failures and no register", () => {
      const missing = parseRegister("limits: []\n");
      const wrong = parseRegister("limits: {}\ndocuments: []\n");
      return (
        (missing.register === undefined && missing.failures.length === 1 && missing.failures[0] === `${REGISTER_FILE}: the member documents is missing` &&
          wrong.register === undefined && wrong.failures.length === 2 && wrong.failures[0] === `${REGISTER_FILE}: limits is not a list` &&
          wrong.failures[1] === `${REGISTER_FILE}: documents is not a mapping`) || JSON.stringify([missing, wrong])
      );
    }],
    ["extra: STO-117: an entry with a bad origin, an empty removed or an empty fault is a failure that names the path", () => {
      const out = parseRegister("limits: []\ndocuments:\n  a.json: {use: x, origin: copied}\n  b.json: {use: x, origin: written, removed: ' ', fault: ' '}\n");
      return (
        (out.register === undefined && out.failures.length === 3 &&
          out.failures[0].startsWith("a.json: origin ") && out.failures[0].includes("copied") &&
          out.failures[1] === "b.json: removed has no text" && out.failures[2] === "b.json: fault has no text") || JSON.stringify(out)
      );
    }],
    ["extra: STO-117: a limits list with bad items reports each position and no register", () => {
      const out = parseRegister("limits:\n  - 1\n  - {limit: a, reason: b, extra: c}\n  - {reason: b}\ndocuments: {}\n");
      return (
        (out.register === undefined && out.failures.length === 3 &&
          out.failures[0] === `${REGISTER_FILE}: limits item 1 is not a mapping` &&
          out.failures[1] === `${REGISTER_FILE}: limits item 2 has the member extra, which is not allowed` &&
          out.failures[2] === `${REGISTER_FILE}: limits item 3 has no text in limit`) || JSON.stringify(out)
      );
    }],
    ["extra: STO-118: a source in a resolver table does not make a copy", () => {
      const target = "documents/resolution/rp-basic.json";
      const docs = { ...complete(), "documents/resolution/profile.json": entry({ origin: "copy" }) };
      const cs: IndexCase[] = [
        { id: "round-trip/catalog", input: "documents/valid/catalog.json", requirements: [], source },
        {
          id: "resolve-import/with-source",
          input: "documents/resolution/profile.json",
          requirements: [],
          source,
          resolver: { "https://example.org/rp-basic.json": { input: target } },
        },
      ];
      return noFailures(failuresOf(docs, documents, cs));
    }],
    ["extra: STO-118: a valid element may state a fault", () => {
      const path = "elements/valid-note.json";
      const r = register({ [path]: entry({ fault: "The note is absent by design." }) });
      const cs: IndexCase[] = [{ id: "validate-element/note", input: path, requirements: [], "expected-valid": true }];
      return noFailures(checkRegister(r, [path], cs));
    }],
    ["STO-119.01: a new case without a new index fails and names the file of the directory", () => {
      const committed = render();
      const more: IndexCase[] = [...cases, { id: "resolve-import/new", input: "documents/resolution/profile.json", requirements: ["REF-009"], resolver: { "https://example.org/n.json": { input: "documents/valid/catalog.json" } } }];
      const failures = indexFailures(render(register(complete()), sizes(), more), (file) => committed.get(file));
      return failures.some((f) => f.startsWith("documents/valid/README.md: ")) || JSON.stringify(failures);
    }],
    ["STO-119.02: an index edit by hand fails and names the file", () => {
      const committed = render();
      committed.set("documents/resolution/README.md", `${committed.get("documents/resolution/README.md")}edited by hand\n`);
      return namesOnly(indexFailures(render(), (file) => committed.get(file)), "documents/resolution/README.md");
    }],
    ["extra: STO-119: an index file that does not exist fails and names the file", () => {
      const committed = render();
      committed.delete("elements/README.md");
      return namesOnly(indexFailures(render(), (file) => committed.get(file)), "elements/README.md");
    }],
    ["STO-119.03: a document that only a resolver table names lists those cases and their requirements", () => {
      const text = render().get("documents/resolution/README.md") ?? "";
      const section = text.slice(text.indexOf("## `rp-basic.json`"));
      return (
        (section.includes("**Cases.** `resolve-import/basic` (resolver), `resolve-import/other` (resolver)") && section.includes("**Requirements.** `REF-001`, `REF-002`")) || section
      );
    }],
    ["STO-119.04: a copy gives the repository, the commit, the path and the sha256 of its source", () => {
      const text = render().get("documents/valid/README.md") ?? "";
      const ok = [source.repository, source.commit, source.path, source.sha256].every((value) => text.includes(value));
      return (ok && text.includes("**Origin.** A copy of `examples/catalog/json/basic_catalog.json`")) || text;
    }],
    ["STO-119.05: a generated document states its writer, lists its case and the items of expected-constraints", () => {
      const text = render().get("documents/invalid/constraints/README.md") ?? "";
      return (
        (text.includes("Written by `npm run corpus:cases`") &&
          text.includes("**Cases.** `parse/constraint/oscal-activity-values`") &&
          text.includes("1. `oscal-activity-values` at `$['catalog']`")) ||
        text
      );
    }],
    ["extra: STO-119: the index has a file for each directory, each ends with one line feed and links the corpus index", () => {
      const files = render();
      const names = [...files.keys()].sort().join();
      const ends = [...files.values()].every((text) => text.endsWith("\n") && !text.endsWith("\n\n"));
      const link = files.get("documents/invalid/constraints/README.md")?.includes("[The corpus index](../../README.md)");
      const none = !files.get("elements/README.md")?.includes("corpus index") && !files.get("documents/README.md")?.includes("corpus index");
      return (
        (names === "documents/README.md,documents/invalid/README.md,documents/invalid/constraints/README.md,documents/resolution/README.md,documents/valid/README.md,elements/README.md" &&
          ends &&
          link &&
          none) ||
        JSON.stringify([names, ends, link, none])
      );
    }],
    ["extra: STO-119: an extract states what was removed, and a written document states that it was written", () => {
      const docs = { ...complete(), "documents/resolution/profile.json": entry({ origin: "extract", removed: "Removed the back matter." }) };
      const text = render(register(docs)).get("documents/resolution/README.md") ?? "";
      return (text.includes("An extract of an upstream document. Removed the back matter.") && text.includes("Written for the corpus.")) || text;
    }],
    ["extra: STO-119: a case that names a document as input and in a resolver lists it once as input", () => {
      const path = "documents/resolution/rp-basic.json";
      const cs: IndexCase[] = [{
        id: "resolve-import/both",
        input: path,
        requirements: ["REF-001"],
        resolver: { "https://example.org/rp-basic.json": { input: path } },
      }];
      const text = render(register(complete()), sizes(), cs).get("documents/resolution/README.md") ?? "";
      const section = text.slice(text.indexOf("## `rp-basic.json`"));
      return (
        (section.includes("**Cases.** `resolve-import/both`") && !section.includes("(resolver)") && section.includes("**Requirements.** `REF-001`")) || section
      );
    }],
    ["extra: STO-119: a copy states each distinct source once", () => {
      const other = { ...source, sha256: "cd34" };
      const cs: IndexCase[] = [
        { id: "round-trip/a", input: "documents/valid/catalog.json", requirements: [], source },
        { id: "round-trip/b", input: "documents/valid/catalog.json", requirements: [], source: other },
        { id: "round-trip/c", input: "documents/valid/catalog.json", requirements: [], source },
      ];
      const text = render(register(complete()), sizes(), cs).get("documents/valid/README.md") ?? "";
      const sentence = (s: typeof source) => `A copy of \`${s.path}\` in ${s.repository} at commit \`${s.commit}\`. The SHA-256 of the file is \`${s.sha256}\`.`;
      const count = (part: string) => text.split(part).length - 1;
      return (count(sentence(source)) === 1 && count(sentence(other)) === 1) || text;
    }],
    ["extra: STO-119: the index does not depend on the order of cases", () => {
      const other = { ...source, sha256: "cd34" };
      const forward: IndexCase[] = [
        { id: "round-trip/a", input: "documents/valid/catalog.json", requirements: [], source },
        { id: "round-trip/b", input: "documents/valid/catalog.json", requirements: [], source: other },
      ];
      const first = render(register(complete()), sizes(), forward).get("documents/valid/README.md") ?? "";
      const second = render(register(complete()), sizes(), [...forward].reverse()).get("documents/valid/README.md") ?? "";
      const origin = (text: string) => text.match(/\*\*Origin\.\*\*.*$/m)?.[0];
      return first === second || JSON.stringify([origin(first), origin(second)]);
    }],
    ["extra: STO-119: the index lists documents in code-point order for any input order", () => {
      const docs = sizes();
      const first = [...render(register(complete()), docs, cases)];
      const second = [...render(register(complete()), [...docs].reverse(), cases)];
      return JSON.stringify(first) === JSON.stringify(second) || JSON.stringify([first.map(([file]) => file), second.map(([file]) => file)]);
    }],
    ["extra: STO-119: every index links to the corpus index at the right depth", () => {
      const files = render();
      const expected = new Map([
        ["documents/valid/README.md", "[The corpus index](../README.md)"],
        ["documents/invalid/README.md", "[The corpus index](../README.md)"],
        ["documents/invalid/constraints/README.md", "[The corpus index](../../README.md)"],
        ["documents/resolution/README.md", "[The corpus index](../README.md)"],
      ]);
      const wrong = [...expected].filter(([file, link]) => !files.get(file)?.includes(link)).map(([file]) => file);
      return (wrong.length === 0 && !files.get("documents/README.md")?.includes("The corpus index") && !files.get("elements/README.md")?.includes("The corpus index")) || JSON.stringify(wrong);
    }],
    ["STO-120.01: a limit of the register is stated with its reason", () => {
      const text = render(register(complete(), [{ limit: "No case has a larger document.", reason: "No rule needs one." }])).get("documents/README.md") ?? "";
      return (text.includes("## Limits of the corpus") && text.includes("No case has a larger document.") && text.includes("**Reason.** No rule needs one.")) || text;
    }],
    ["extra: STO-120: limits appear in register order with their reasons", () => {
      const text = render(register(complete(), [
        { limit: "No case has a larger document.", reason: "No rule needs one." },
        { limit: "The limit-exceeded category has no case.", reason: "Only a binding documents its own limit." },
      ])).get("documents/README.md") ?? "";
      const first = text.indexOf("No case has a larger document.");
      const second = text.indexOf("The limit-exceeded category has no case.");
      return (
        (first >= 0 && second > first && text.includes("**Reason.** No rule needs one.") && text.includes("**Reason.** Only a binding documents its own limit.") &&
          text.indexOf("The largest document") < first) || text
      );
    }],
    ["STO-120.02: a larger document is named with its size", () => {
      const text = render(register(complete()), sizes([["documents/valid/large-catalog.json", 30000]])).get("documents/README.md") ?? "";
      return text.includes("The largest document is `documents/valid/large-catalog.json`, with 30000 bytes.") || text;
    }],
    ["extra: STO-120: a tie of sizes goes to the first path in code-point order", () => {
      const text = render(register(complete()), [{ path: "documents/valid/b.json", size: 5 }, { path: "documents/valid/a.json", size: 5 }]).get("documents/README.md") ?? "";
      return text.includes("`documents/valid/a.json`, with 5 bytes") || text;
    }],
  ];
}

/** The self-tests of check 20: the fields of a resolve-import, resolve-link or resolve-document-link case, and the comparison with its resolution. */
function resolutionSelfTests(): Array<[string, () => boolean | string]> {
  const uri = "https://example.org/c/catalog.json";
  const base = { id: "t", requirements: [] as string[] };
  const imp = (more: Partial<Case> = {}): Case => ({
    ...base,
    operation: "resolve-import",
    input: "documents/resolution/profile.json",
    reference: "$['profile']['imports'][0]['href']",
    "base-uri": "https://example.org/p/profile.json",
    resolver: { [uri]: { input: "documents/valid/catalog.json" } },
    "expected-requests": [uri],
    "expected-category": "not-found",
    ...more,
  });
  const link = (more: Partial<Case> = {}): Case => ({ ...base, operation: "resolve-link", input: "documents/valid/catalog.json", reference: "$['catalog']['metadata']['links'][0]", "expected-category": "access-error", ...more });
  const docLink = (more: Partial<Case> = {}): Case => ({ ...imp(), operation: "resolve-document-link", reference: "$['system-security-plan']['system-implementation']['leveraged-authorizations'][0]['links'][0]", ...more });
  const prof = (more: Partial<Case> = {}): Case => ({
    ...base,
    operation: "resolve-profile",
    input: "documents/resolution/profile.json",
    "base-uri": "https://example.org/p/profile.json",
    resolver: { [uri]: { input: "documents/valid/catalog.json" } },
    timestamp: "2026-01-02T00:00:00Z",
    "expected-requests": [uri],
    "expected-category": "resolution-error",
    ...more,
  });
  const remote = (more: Partial<Case> = {}): Case => ({
    ...base,
    operation: "check-remote-constraints",
    input: "documents/resolution/ssp-provided-by.json",
    "base-uri": "https://example.org/p/ssp.json",
    resolver: { [uri]: { input: "documents/valid/catalog.json" } },
    strict: false,
    "expected-requests": [uri],
    "expected-constraints": [],
    ...more,
  });
  const bare = (more: Partial<Case> = {}): Case => remote({ "expected-requests": undefined, ...more });
  const problem = (c: Case) => resolutionCaseProblem(c) !== undefined;
  const fine = (c: Case) => resolutionCaseProblem(c) === undefined || String(resolutionCaseProblem(c));
  const { "expected-category": _category, ...importWithoutCategory } = imp();
  const error = (category: "not-found" | "reference-error", requests: string[] = []): Resolution => ({ kind: "error", category, message: "m", requests });
  const target = (baseUri: string | null, requests: string[] = []): Resolution => ({ kind: "import", target: {}, json: "{}", baseUri, requests });
  return [
    ["resolution: resolve-import, resolve-link and resolve-document-link are operations, and have no input-form", () => ["resolve-import", "resolve-link", "resolve-document-link"].every((o) => OPERATIONS.includes(o) && RESOLUTION_OPERATIONS.includes(o) && inputFormAllowed(o, undefined) && !inputFormAllowed(o, "bytes") && !inputFormAllowed(o, "path"))],
    ["resolution: a case with the fields of each operation meets the rules", () => fine(imp()) === true && fine(link()) === true && fine(docLink()) === true],
    ["remote: check-remote-constraints is a resolution operation, and has no input-form", () =>
      OPERATIONS.includes("check-remote-constraints") && RESOLUTION_OPERATIONS.includes("check-remote-constraints") && inputFormAllowed("check-remote-constraints", undefined) && !inputFormAllowed("check-remote-constraints", "bytes")],
    ["remote: a check-remote-constraints case with the fields of README meets the rules", () =>
      fine(remote()) === true && fine(remote({ "expected-constraints": undefined, "expected-category": "not-found", strict: true })) === true && fine(remote({ "expected-requests": undefined })) === true && fine(remote({ "base-uri": undefined, yaml: true })) === true],
    ["remote: a check-remote-constraints case needs strict, true or false", () => problem(remote({ strict: undefined })) && problem(remote({ strict: "no" as unknown as boolean }))],
    ["remote: a check-remote-constraints case has exactly one of expected-constraints and expected-category", () =>
      problem(remote({ "expected-category": "not-found" })) && problem(remote({ "expected-constraints": undefined }))],
    ["remote: a check-remote-constraints case has no reference, timestamp, expected or expected-base-uri", () =>
      problem(remote({ reference: "$['a']" })) && problem(remote({ timestamp: "2026-01-02T00:00:00Z" })) && problem(remote({ expected: "expected/x.json" })) && problem(remote({ "expected-base-uri": null }))],
    ["remote: the other fields of a check-remote-constraints case have their types", () =>
      problem(remote({ "base-uri": 1 as unknown as string })) && problem(remote({ yaml: "yes" as unknown as boolean })) && problem(remote({ resolver: undefined })) && problem(remote({ "expected-requests": [1 as unknown as string] }))],
    ["remote: only a check-remote-constraints case has strict", () => problem(imp({ strict: false })) && problem(docLink({ strict: false })) && problem(prof({ strict: false })) && problem(link({ strict: false }))],
    ["remote: expected-constraints of a check-remote-constraints case can be empty, and that of another case cannot", () =>
      expectedConstraintsProblem([], true) === undefined && expectedConstraintsProblem([]) !== undefined && expectedConstraintsProblem([{ id: "a", location: "$" }], true) === undefined && expectedConstraintsProblem([{ id: "a" }], true) !== undefined],
    ["remote: the failures of the run must equal expected-constraints", () => {
      const one: RemoteRun = { failures: [{ entry: 0, id: "a", location: "$['x']" }], requests: [] };
      const none: RemoteRun = { failures: [], requests: [] };
      return (
        remoteMismatch(bare(), none) === undefined && remoteMismatch(bare(), one) !== undefined &&
        remoteMismatch(bare({ "expected-constraints": [{ id: "a", location: "$['x']" }] }), one) === undefined && remoteMismatch(bare({ "expected-constraints": [{ id: "a", location: "$['y']" }] }), one) !== undefined &&
        remoteMismatch(bare({ "expected-constraints": [{ id: "b", location: "$['x']" }] }), one) !== undefined
      );
    }],
    ["remote: the category of the run must equal expected-category, and a category is not a failure list", () => {
      const cat = (category: string): RemoteRun => ({ category, requests: [] });
      const c = bare({ "expected-constraints": undefined, "expected-category": "not-found", strict: true });
      return remoteMismatch(c, cat("not-found")) === undefined && remoteMismatch(c, cat("read-error")) !== undefined && remoteMismatch(c, { failures: [], requests: [] }) !== undefined && remoteMismatch(bare(), cat("not-found")) !== undefined;
    }],
    ["remote: expected-requests, when present, must equal the requests of the resolver", () =>
      remoteMismatch(remote({ "expected-requests": [uri] }), { failures: [], requests: [uri] }) === undefined && remoteMismatch(remote({ "expected-requests": [uri] }), { failures: [], requests: [] }) !== undefined &&
      remoteMismatch(remote({ "expected-requests": [] }), { failures: [], requests: [uri] }) !== undefined && remoteMismatch(remote({ "expected-requests": undefined }), { failures: [], requests: [uri] }) === undefined],
    ["remote: the manifest evaluator and the reference evaluator must agree, and the two values of the YAML flag", () => {
      const f = (location: string, requests: string[] = []): RemoteRun => ({ failures: [{ entry: 0, id: "a", location }], requests });
      const same = { manifest: f("$['x']"), reference: f("$['x']") };
      return (
        remoteRunsDifference(same) === undefined && remoteRunsDifference({ manifest: f("$['x']"), reference: f("$['y']") }) !== undefined &&
        remoteRunsDifference({ manifest: f("$['x']"), reference: { category: "not-found", requests: [] } }) !== undefined && remoteRunsDifference({ manifest: f("$['x']", [uri]), reference: f("$['x']") }) !== undefined &&
        remoteRunsDifference(same, same) === undefined && remoteRunsDifference(same, { manifest: f("$['y']"), reference: f("$['y']") }) !== undefined
      );
    }],
    ["resolution: a case of another operation with a resolution field fails, and the yaml field is one of them", () =>
      RESOLUTION_FIELDS.every((name) => problem({ ...base, operation: "parse", input: "x", [name]: name === "yaml" ? true : "x" } as Case)) && !problem({ ...base, operation: "parse", input: "x" })],
    ["resolution: a reference that is not a Normalized Path, or that names the wrong node, fails", () =>
      problem(imp({ reference: "$.profile.imports[0].href" })) && problem(imp({ reference: "$['profile']['imports'][0]" })) && problem(link({ reference: "$['catalog']['metadata']['links'][0]['href']" })) && problem(imp({ reference: undefined }))],
    ["resolution: a yaml field that is not true or false fails", () => problem(imp({ yaml: "yes" as unknown as boolean })) && !problem(imp({ yaml: false })) && !problem(imp({ yaml: true })) && !problem(link({ yaml: true }))],
    ["resolution: a resolve-import case needs exactly one of expected and expected-category, and expected-requests", () =>
      problem(importWithoutCategory as Case) && problem(imp({ expected: "expected/x.json", "expected-base-uri": null })) && problem(imp({ "expected-requests": undefined })) && problem(imp({ "expected-requests": [1 as unknown as string] }))],
    ["resolution: expected needs expected-base-uri, a string or null, and a category has none", () => {
      const { "expected-category": _c, ...rest } = imp();
      const expected = { ...rest, expected: "expected/x.json" } as Case;
      return !problem({ ...expected, "expected-base-uri": null }) && !problem({ ...expected, "expected-base-uri": "https://example.org/x" }) && problem(expected) && problem({ ...expected, "expected-base-uri": 1 as unknown as string }) && problem(imp({ "expected-base-uri": null }));
    }],
    ["resolution: a resolve-import case has no expected-element, and a base-uri that is a string", () => problem(imp({ "expected-element": {} })) && problem(imp({ "base-uri": 1 as unknown as string })) && !problem(imp({ "base-uri": undefined }))],
    ["resolution: a resolve-link case has no field that reads a target", () =>
      problem(link({ resolver: {} })) && problem(link({ "base-uri": "https://example.org/" })) && problem(link({ "expected-requests": [] })) && problem(link({ "expected-base-uri": null })) && problem(link({ expected: "expected/x.json" })) && problem(link({ "expected-category": undefined }))],
    ["resolution: a resolve-link case can have expected-element, and a case of another operation cannot", () =>
      !problem(link({ "expected-category": undefined, "expected-element": { uuid: "u" } })) && problem(link({ "expected-element": {} })) && expectedElementAllowed("resolve-link") && expectedElementAllowed("build-hash") && !expectedElementAllowed("parse") && !expectedElementAllowed("resolve-import")],
    ["resolution: a resolve-document-link case names a link, and a resolve-import case does not", () =>
      problem(docLink({ reference: "$['system-security-plan']['system-implementation']['leveraged-authorizations'][0]['links'][0]['href']" })) && problem(imp({ reference: docLink().reference })) && problem(docLink({ reference: "$.a" })) && problem(link({ reference: imp().reference }))],
    ["resolution: a resolve-document-link case has the fields of a resolve-import case", () => {
      const { "expected-category": _c, ...rest } = docLink();
      const expected = { ...rest, expected: "expected/x.json", "expected-base-uri": null } as Case;
      return !problem(expected) && problem({ ...expected, "expected-category": "not-found" }) && problem(docLink({ "expected-category": undefined })) && problem(docLink({ "expected-requests": undefined })) &&
        problem(docLink({ "expected-requests": [1 as unknown as string] })) && problem(docLink({ resolver: undefined })) && problem(docLink({ "expected-element": {} })) && problem(docLink({ "base-uri": 1 as unknown as string })) &&
        !problem(docLink({ "base-uri": undefined })) && !problem(docLink({ yaml: true })) && problem(docLink({ yaml: "yes" as unknown as boolean })) && problem({ ...rest, expected: "expected/x.json" } as Case) && problem(docLink({ "expected-base-uri": null }));
    }],
    ["resolution: the requests of a resolve-document-link case must equal the requests of the resolver", () =>
      resolutionMismatch(docLink(), error("not-found", [uri])) === undefined && resolutionMismatch(docLink(), error("not-found")) !== undefined && resolutionMismatch(docLink({ "expected-requests": [] }), error("not-found")) === undefined &&
      resolutionMismatch(docLink({ "expected-category": undefined, expected: "e", "expected-base-uri": uri }), target(uri, [uri])) === undefined && resolutionMismatch(docLink({ "expected-category": undefined, expected: "e", "expected-base-uri": uri }), target(uri)) !== undefined],
    ["resolution: a resolver table has absolute URIs with no fragment, and an entry with input or a category", () =>
      resolverTableProblem({ [uri]: { input: "a.json" }, "https://example.org/b": { input: "a.json", "retrieval-uri": "https://example.org/c" }, "https://example.org/d": { category: "read-error" } }) === undefined &&
      resolverTableProblem({ "catalog.json": { input: "a.json" } }) !== undefined && resolverTableProblem({ [`${uri}#x`]: { input: "a.json" } }) !== undefined &&
      resolverTableProblem({ [uri]: { category: "limit-exceeded" } }) !== undefined && resolverTableProblem({ [uri]: { input: "a.json", category: "not-found" } }) !== undefined &&
      resolverTableProblem({ [uri]: { input: 1 } }) !== undefined && resolverTableProblem({ [uri]: "a.json" }) !== undefined && resolverTableProblem([]) !== undefined && resolverTableProblem(undefined) !== undefined],
    ["resolution: each input of a resolver table is a file that the case uses", () =>
      tableInputs({ a: { input: "x.json" }, b: { category: "not-found" }, c: { input: "y.json", "retrieval-uri": "z" } }).join() === "x.json,y.json" && tableInputs(undefined).length === 0],
    ["resolution: the runs for the two values of the YAML flag must agree in category, target, base URI and requests", () =>
      yamlRunsDifference(error("not-found"), error("not-found")) === undefined && yamlRunsDifference(error("not-found"), error("reference-error")) !== undefined &&
      yamlRunsDifference(error("not-found", [uri]), error("not-found")) !== undefined && yamlRunsDifference(target(uri, [uri]), target(uri, [uri])) === undefined &&
      yamlRunsDifference(target(uri), target(null)) !== undefined && yamlRunsDifference(target(uri), error("not-found")) !== undefined],
    ["resolution: the category, the requests and the base URI of the case must equal the resolution", () => {
      const c = (more: Partial<Case>) => imp({ "expected-category": undefined, ...more });
      return (
        resolutionMismatch(imp(), error("not-found", [uri])) === undefined && resolutionMismatch(imp(), error("reference-error", [uri])) !== undefined &&
        resolutionMismatch(imp(), error("not-found")) !== undefined && resolutionMismatch(imp(), target(uri, [uri])) !== undefined &&
        resolutionMismatch(c({ expected: "e", "expected-base-uri": uri }), target(uri, [uri])) === undefined && resolutionMismatch(c({ expected: "e", "expected-base-uri": null }), target(null, [uri])) === undefined &&
        resolutionMismatch(c({ expected: "e", "expected-base-uri": null }), target(uri, [uri])) !== undefined && resolutionMismatch(c({ expected: "e", "expected-base-uri": uri }), error("not-found", [uri])) !== undefined
      );
    }],
    ["resolution: the resource of a link equals expected-element, with the keys in any order", () => {
      const resource = { uuid: "u", title: "t" };
      const hit: Resolution = { kind: "link", resource, requests: [] };
      return (
        resolutionMismatch(link({ "expected-category": undefined, "expected-element": { title: "t", uuid: "u" } }), hit) === undefined &&
        resolutionMismatch(link({ "expected-category": undefined, "expected-element": { uuid: "v" } }), hit) !== undefined && resolutionMismatch(link(), hit) !== undefined &&
        resolutionMismatch(link(), { kind: "error", category: "not-found", message: "m", requests: [] }) !== undefined
      );
    }],
    ["resolution: the sha256 of a source must match the input", () => {
      const source = { repository: "r", commit: "c", path: "p", sha256: sha256(Buffer.from("x")) };
      return sourceMismatch(source, Buffer.from("x")) === undefined && sourceMismatch(source, Buffer.from("y")) !== undefined;
    }],
    ["resolution: only a resolve-profile case has a timestamp", () =>
      [imp(), link(), docLink()].every((c) => problem({ ...c, timestamp: "2026-01-02T00:00:00Z" }))],
    ["resolution: resolve-profile is an operation with no input-form", () =>
      OPERATIONS.includes("resolve-profile") && RESOLUTION_OPERATIONS.includes("resolve-profile") && inputFormAllowed("resolve-profile", undefined) && !inputFormAllowed("resolve-profile", "bytes") && !inputFormAllowed("resolve-profile", "path")],
    ["resolution: a resolve-profile case has a timestamp, a resolver, expected requests, and one expected result", () =>
      fine(prof()) === true && problem(prof({ timestamp: "2026-01-02T00:00:00" })) && problem(prof({ timestamp: undefined })) && problem(prof({ resolver: undefined })) &&
      problem(prof({ "expected-requests": undefined })) && problem(prof({ "expected-requests": [1 as unknown as string] })) &&
      problem(prof({ reference: "$['profile']['imports'][0]['href']" })) && problem(prof({ "expected-base-uri": null })) && problem(prof({ "expected-element": {} })) &&
      problem(prof({ "expected-category": undefined })) && problem(prof({ expected: "expected/x.json" }))],
    ["PRS-028: the timestamp guard accepts a leap day of 1904 to 1996 and rejects each other 29 February", () =>
      ["1904-02-29T00:00:00Z", "1996-02-29T00:00:00Z"].every((t) => fine(prof({ timestamp: t })) === true) &&
      ["1900-02-29T00:00:00Z", "1997-02-29T00:00:00Z", "2100-02-29T00:00:00Z"].every((t) => problem(prof({ timestamp: t })))],
    ["resolution: a resolve-profile case runs with each value of the YAML flag, and compares the category, the requests and the catalog", () => {
      const error = (category: "resolution-error" | "parse-error", requests: string[] = []): ProfileResolution => ({ kind: "error", category, message: "m", requests });
      const catalog = (json: string, requests: string[] = []): ProfileResolution => ({ kind: "catalog", catalog: {}, json, requests });
      return (
        profileYamlRunsDifference(error("resolution-error"), error("resolution-error")) === undefined &&
        profileYamlRunsDifference(error("resolution-error"), error("parse-error")) !== undefined &&
        profileYamlRunsDifference(catalog('{"a":1}'), catalog('{"a":1}')) === undefined &&
        profileYamlRunsDifference(catalog('{"a":1}'), catalog('{"a":2}')) !== undefined &&
        profileYamlRunsDifference(catalog("{}", [uri]), catalog("{}")) !== undefined
      );
    }],
    ["resolution: the category and the requests of a resolve-profile case must equal the resolution", () => {
      const error = (category: "resolution-error" | "parse-error", requests: string[] = []): ProfileResolution => ({ kind: "error", category, message: "m", requests });
      const catalog: ProfileResolution = { kind: "catalog", catalog: {}, json: "{}", requests: [uri] };
      return (
        profileResolutionMismatch(prof(), error("resolution-error", [uri])) === undefined &&
        profileResolutionMismatch(prof(), error("parse-error", [uri])) !== undefined &&
        profileResolutionMismatch(prof(), error("resolution-error")) !== undefined &&
        profileResolutionMismatch(prof({ "expected-category": undefined, expected: "expected/x.json" }), catalog) === undefined &&
        profileResolutionMismatch(prof({ "expected-category": undefined, expected: "expected/x.json" }), error("resolution-error", [uri])) !== undefined
      );
    }],
  ];
}

/** The rule scenarios of check 17 (STO-014). They run the reference evaluator on documents made for the test. */
function selfTest(): number {
  const constraints = CorpusConstraints.load(RELEASE);
  const { schema, ajv, validateDocument, asWritten } = loadSchema();
  const metadata = { title: "t", "last-modified": "2024-01-02T03:04:05Z", version: "1", "oscal-version": RELEASE };
  // Check 18 (PRS-021, PRS-022, ELV-006): documents with one kind of fault each, and the faults that the checker derives.
  const branches = rootKeyBranches(schema, ajv);
  const uuid = "00000000-0000-4000-8000-000000000001";
  const catalogOf = (members: object, meta: object = metadata) => ({ catalog: { uuid, metadata: meta, ...members } });
  const branchOf = (doc: object) => branches.get(Object.keys(doc)[0]) as ValidateFunction;
  const faultsOf = (doc: object) => {
    const validate = branchOf(doc);
    validate(doc);
    return schemaFaults(validate.errors ?? [], doc, "$");
  };
  const { title: _title, version: _version, ...withoutTitleAndVersion } = metadata;
  const { title: _t, ...withoutTitle } = metadata;
  const unionDocument = catalogOf({ params: [{ id: "p", select: { "how-many": "seven" } }] });
  const noTimezone = catalogOf({}, { ...metadata, "last-modified": "2024-01-02T03:04:05" });
  const lastModified = "$['catalog']['metadata']['last-modified']";
  const backMatter = ajv.getSchema(`${schema.$id}#/definitions/oscal-complete-oscal-metadata:back-matter`) as ValidateFunction;
  const emptyResources = { resources: [] };
  backMatter(emptyResources);
  const problemOf = (c: Parameters<typeof expectedLocationsProblem>[0], needed = true) => expectedLocationsProblem(c, needed);
  const catalog = (props: object[]) => ({ catalog: { uuid: "00000000-0000-4000-8000-000000000001", metadata, controls: [{ id: "c", title: "t", props, parts: [{ name: "statement" }] }] } });
  const bad = constraints.ofDocument(catalog([{ name: "bogus", value: "1" }]));
  const reportable = constraints.entries.map((e, i) => (e.reportable ? i : -1)).filter((i) => i >= 0);
  const hashFailures = constraints.ofElement("hash", { algorithm: "SHA-256", value: "abc" });
  const propName = "$['catalog']['controls'][0]['props'][0]['name']";
  const pair = (id: string, location = propName): ExpectedConstraint => ({ id, location });
  const both = [pair("oscal-metadata-prop-name-values"), pair("oscal-control-prop-name")];
  const twice = [{ entry: 0, id: "a", location: "$" }, { entry: 1, id: "a", location: "$" }];
  const messages: string[] = [];
  const { expectFailures, expectNone } = expectations((id, message) => messages.push(`${id}: ${message}`), new Set());
  const run = (check: (c: Case, f: EntryFailure[]) => void, c: Partial<Case>, failures: EntryFailure[]) => {
    messages.length = 0;
    check({ id: "t", operation: "parse", requirements: [], ...c }, failures);
    return messages.length;
  };
  const withVersion = (version: string, members: object = {}) => catalogOf(members, { ...metadata, "oscal-version": version });
  const withRevision = catalogOf({}, { ...metadata, revisions: [{ version: "0.9", "oscal-version": "2.0.0" }] });
  const versionText = (version: string, members: object = {}) => JSON.stringify(withVersion(version, members));
  const parseCase = (value: Case["expected-version-property"], extra: Partial<Case> = {}) => ({ operation: "parse", "expected-category": "parse-error", "expected-version-property": value, ...extra });
  const yamlParseCase = (value: Case["expected-version-property"], extra: Partial<Case> = {}) => ({ operation: "yaml-parse", "expected-category": "parse-error", "expected-version-property": value, ...extra });
  const declared2 = { declared: "2.0.0", release: RELEASE };
  const yamlVersionText = (version: string) =>
    `catalog:\n  uuid: ${uuid}\n  metadata:\n    title: t\n    last-modified: 2024-01-02T03:04:05Z\n    version: "1"\n    oscal-version: ${version}\n`;
  const yamlSyntaxText = `${yamlVersionText("2.0.0")}    props: [{name: a, value: x}\n`;
  // Check 24: the faults of the contract and of the schema as NIST writes it, for a document of one root key.
  const nistBranches = rootKeyBranches(asWritten.schema, asWritten.ajv);
  const departureOfEntry = (entry: number) => constraints.entries[entry].departure;
  const departuresOf = (doc: object, index: Map<string, string[]>, rules?: ContractRule[]) => {
    const key = Object.keys(doc)[0];
    const contract = branches.get(key) as ValidateFunction;
    const nist = nistBranches.get(key) as ValidateFunction;
    contract(doc);
    nist(doc);
    return schemaDepartures(contract.errors ?? [], nist.errors ?? [], doc, index, rules);
  };
  const twoDigitYear = catalogOf({}, { ...metadata, "last-modified": "19-02-29T00:00:00Z" });
  const leapDay1997 = catalogOf({}, { ...metadata, "last-modified": "1997-02-29T00:00:00Z" });
  const spaceHref = catalogOf({ "back-matter": { resources: [{ uuid, rlinks: [{ href: "a b" }] }] } });
  const emailDocument = catalogOf({}, { ...metadata, parties: [{ uuid, type: "person", "email-addresses": ["a@b\u0001.org"] }] });
  // The report cases share one expected document, as the JSON and YAML corpus cases do.
  const reportExpected = "expected/catalog-controls-without-statement.json";
  const report = (operation: string, more: Partial<Case> = {}): Case => ({
    id: "t",
    operation,
    input: "documents/invalid/catalog-controls-without-statement.json",
    requirements: [],
    expected: reportExpected,
    "expected-constraints": [{ id: "oscal-catalog-control-require-statement-when-appropriate", location: "$['catalog']['controls'][0]" }],
    ...more,
  });
  const reportTwins = new Set([reportExpected]);
  const reportProblem = (c: Case) => reportCaseProblem(c, reportTwins);
  const validReportCases = [
    report("parse-report"),
    report("parse-report-file"),
    report("parse-report-typed", { "document-type": "catalog" }),
    report("yaml-parse-report"),
    report("yaml-parse-report-file"),
    report("yaml-parse-report-typed", { "document-type": "catalog" }),
  ];
  const categoryReport = (operation: string, category: string, more: Partial<Case> = {}): Case =>
    report(operation, { "expected-constraints": undefined, expected: undefined, "expected-category": category, ...more });
  const validReportCategoryCases = [
    categoryReport("parse-report", "parse-error"),
    categoryReport("parse-report-file", "not-found"),
    categoryReport("parse-report-file", "read-error"),
    categoryReport("parse-report-typed", "document-type-mismatch", { "document-type": "catalog" }),
    categoryReport("yaml-parse-report", "parse-error"),
    categoryReport("yaml-parse-report-file", "not-found"),
    categoryReport("yaml-parse-report-typed", "document-type-mismatch", { "document-type": "catalog" }),
  ];
  const reportDocument = "documents/invalid/catalog-controls-without-statement.json";
  const yamlReportDocument = "documents/invalid/yaml-catalog-controls-without-statement.yaml";
  const listedReportFailures: ExpectedConstraint[] = [
    { id: "oscal-catalog-control-require-statement-when-appropriate", location: "$['catalog']['controls'][0]" },
  ];
  const reportInput = (operation: string, input: string, more: Partial<Case> = {}): Case => ({
    id: "t",
    operation,
    input,
    requirements: [],
    ...more,
  });
  const selectedReport = (operation: string, input: string) => {
    const selected = documentInput(reportInput(operation, input, { "expected-constraints": listedReportFailures }), validateDocument);
    return selected !== undefined && Object.hasOwn(selected.document as object, "catalog") && selected.expected === listedReportFailures;
  };
  const cases: Array<[string, () => boolean | string]> = [
    ["PRS-025.01: the major number of a value", () => ["1.0.0-rc2", "1.2", "2", "2.0.0-rc1", "10.0.0", "0.9.0"].map(majorNumber).join() === "1,1,2,2,10,0" || ["1.0.0-rc2", "1.2", "2", "2.0.0-rc1", "10.0.0", "0.9.0"].map(majorNumber).join()],
    ["PRS-025.01: the major number has no leading zero, and has no limit of digits", () => majorNumber("007.1") === "7" && majorNumber("0") === "0" && majorNumber("99999999999999999999.0.0") === "99999999999999999999"],
    ["PRS-025.02: a value with no major number", () => majorNumber("abc") === undefined && majorNumber("") === undefined && majorNumber("v1.0.0") === undefined],
    ["PRS-025.03: the declared version of a document with revisions", () => declaredVersion(withRevision, DOCUMENT_TYPES)?.value === "1.2.3" && declaredVersion(withRevision, DOCUMENT_TYPES)?.location === "$['catalog']['metadata']['oscal-version']"],
    ["PRS-025: no declared version for a value that is not a string, a document with no metadata, or two document types", () =>
      declaredVersion(catalogOf({}, { ...metadata, "oscal-version": 1 }), DOCUMENT_TYPES) === undefined && declaredVersion({ catalog: {} }, DOCUMENT_TYPES) === undefined &&
      declaredVersion({ ...withVersion("2.0.0"), profile: {} }, DOCUMENT_TYPES) === undefined && declaredVersion([], DOCUMENT_TYPES) === undefined && declaredVersion(null, DOCUMENT_TYPES) === undefined],
    ["PRS-026.06: a revision of another major version", () => validateDocument(withRevision) === true && versionFault(withRevision, DOCUMENT_TYPES, RELEASE) === undefined],
    ["PRS-026: the value 2 is a fault", () => {
      const document = withVersion("2");
      return validateDocument(document) === false && versionFault(document, DOCUMENT_TYPES, RELEASE) === "$['catalog']['metadata']['oscal-version']";
    }],
    ["PRS-026: the values 1.2 and 1.0.0-rc2 are not faults", () => ["1.2", "1.0.0-rc2", "1.3.0"].every((v) => validateDocument(withVersion(v)) === true && versionFault(withVersion(v), DOCUMENT_TYPES, RELEASE) === undefined)],
    ["PRS-026: the validity check returns true for a declared version with no major number", () => {
      const document = withVersion("abc");
      return validateDocument(document) === true && versionFault(document, DOCUMENT_TYPES, RELEASE) === undefined;
    }],
    ["PRS-026: every same-major value of the scenario is accepted", () =>
      ["1.0.0", "1.1.3", "1.0.0-rc2", "1.3.0", "1.0.0-milestone1", "1.2"].every((v) => {
        const document = withVersion(v);
        return validateDocument(document) === true && versionFault(document, DOCUMENT_TYPES, RELEASE) === undefined;
      })],
    ["PRS-026: major numbers above the safe integer range compare as digit strings", () => {
      const high = withVersion("9007199254740993.0.0");
      const leading = withVersion("01.2.3");
      return (
        majorNumber("9007199254740993.0.0") === "9007199254740993" &&
        majorNumber("01.2.3") === "1" &&
        versionFault(high, DOCUMENT_TYPES, RELEASE) === "$['catalog']['metadata']['oscal-version']" &&
        versionFault(leading, DOCUMENT_TYPES, RELEASE) === undefined &&
        validateDocument(leading) === true
      );
    }],
    ["PRS-026: the corpus README allows a declared version with no major number", () => {
      const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8").replace(/\s+/g, " ");
      return (
        readme.includes("its declared version has no major number, or has the major number of the active release") &&
        readme.includes("requirement-prs-026-a-document-of-another-oscal-major-version-is-a-parse-error")
      );
    }],
    ["PRS-026: the validator reports the fault at the value, with the errors of the schema", () => {
      const fine = validateDocument(withVersion("2.0.0", { "unknown-field": "x" }));
      const keywords = (validateDocument.errors ?? []).map((e) => `${e.keyword}@${e.instancePath}`);
      return fine === false && keywords.includes("oscal-version@/catalog/metadata/oscal-version") && keywords.some((k) => k.startsWith("additionalProperties@/catalog")) || keywords.join();
    }],
    ["PRS-027: expected-version-property applies only to a parse or yaml-parse case with expected-category", () =>
      expectedVersionPropertyProblem(parseCase(null), RELEASE, undefined) === undefined &&
      expectedVersionPropertyProblem(yamlParseCase(null), RELEASE, undefined, validateDocument) === undefined &&
      expectedVersionPropertyProblem(parseCase(null, { operation: "round-trip" }), RELEASE, undefined) !== undefined &&
      expectedVersionPropertyProblem(yamlParseCase(null, { operation: "yaml-round-trip" }), RELEASE, undefined, validateDocument) !== undefined &&
      expectedVersionPropertyProblem(parseCase(null, { "expected-category": undefined }), RELEASE, undefined) !== undefined &&
      expectedVersionPropertyProblem({ operation: "round-trip" }, RELEASE, undefined) === undefined],
    ["YML-005.06: a YAML document of another major version", () =>
      expectedVersionPropertyProblem(yamlParseCase(declared2), RELEASE, yamlVersionText("2.0.0"), validateDocument) === undefined &&
      expectedVersionPropertyProblem(yamlParseCase(null), RELEASE, yamlVersionText("2.0.0"), validateDocument)?.includes('"2.0.0"') === true],
    ["PRS-027: a YAML input that the reader rejects before the JSON text has no declared version", () =>
      expectedVersionPropertyProblem(yamlParseCase(null), RELEASE, yamlSyntaxText, validateDocument) === undefined &&
      expectedVersionPropertyProblem(yamlParseCase(declared2), RELEASE, yamlSyntaxText, validateDocument) !== undefined],
    ["extra: PRS-027: a YAML schema fault with another version carries the version property", () => {
      const text = yamlVersionText("2.0.0").replace('    version: "1"\n', '    version: "1"\n    colour: blue\n');
      return (
        expectedVersionPropertyProblem(yamlParseCase(declared2), RELEASE, text, validateDocument) === undefined &&
        expectedVersionPropertyProblem(yamlParseCase(null), RELEASE, text, validateDocument)?.includes('"2.0.0"') === true
      );
    }],
    ["extra: PRS-027: a YAML schema fault at the active release carries no version property", () => {
      const text = yamlVersionText(RELEASE).replace('    version: "1"\n', '    version: "1"\n    colour: blue\n');
      return (
        expectedVersionPropertyProblem(yamlParseCase(null), RELEASE, text, validateDocument) === undefined &&
        expectedVersionPropertyProblem(yamlParseCase(declared2), RELEASE, text, validateDocument) ===
          `expected-version-property has the declared version "2.0.0", but the input has no declared version that differs from ${RELEASE}`
      );
    }],
    ["extra: PRS-027: a YAML schema fault with no declared version carries no version property", () => {
      const text = yamlVersionText("2.0.0").replace("    oscal-version: 2.0.0\n", "");
      return (
        expectedVersionPropertyProblem(yamlParseCase(null), RELEASE, text, validateDocument) === undefined &&
        expectedVersionPropertyProblem(yamlParseCase(declared2), RELEASE, text, validateDocument) ===
          `expected-version-property has the declared version "2.0.0", but the input has no declared version that differs from ${RELEASE}`
      );
    }],
    ["extra: PRS-027: a YAML input with a wrong declared version reports the input version", () => {
      const listed = { declared: "3.0.0", release: RELEASE };
      return (
        expectedVersionPropertyProblem(yamlParseCase(listed), RELEASE, yamlVersionText("2.0.0"), validateDocument) ===
        'the declared version of expected-version-property is "3.0.0", but the declared version of the input is "2.0.0"'
      );
    }],
    ["extra: PRS-027: an undecodable YAML input has no declared version", () => {
      const bytes = fs.readFileSync(path.join(ROOT, "documents/invalid/yaml-utf-16.yaml"));
      let text: string | undefined;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      } catch {
        text = undefined;
      }
      return (
        text === undefined &&
        expectedVersionPropertyProblem(yamlParseCase(null), RELEASE, text, validateDocument) === undefined &&
        expectedVersionPropertyProblem(yamlParseCase(declared2), RELEASE, text, validateDocument) ===
          `expected-version-property has the declared version "2.0.0", but the input has no declared version that differs from ${RELEASE}`
      );
    }],
    ["PRS-027: a yaml-parse case needs the validator", () => {
      try {
        expectedVersionPropertyProblem(yamlParseCase(null), RELEASE, undefined);
      } catch (error) {
        return error instanceof Error && error.message === "validate is required for a yaml-parse case";
      }
      return false;
    }],
    ["PRS-027: expected-version-property is null or an object with declared and release", () =>
      expectedVersionPropertyProblem(parseCase(declared2), RELEASE, versionText("2.0.0")) === undefined &&
      [{ declared: "2.0.0" }, { release: RELEASE }, { ...declared2, extra: "x" }, { declared: 2, release: RELEASE }, [], "2.0.0"].every((v) =>
        expectedVersionPropertyProblem(parseCase(v as never), RELEASE, versionText("2.0.0")) === "expected-version-property is null or an object with declared and release")],
    ["PRS-027: the release of expected-version-property is the release of the index", () =>
      expectedVersionPropertyProblem(parseCase({ declared: "2.0.0", release: "1.2.2" }), RELEASE, versionText("2.0.0")) === `the release of expected-version-property is not ${RELEASE}`],
    ["PRS-027: expected-version-property is not null when the input has a declared version that is not the active release", () =>
      expectedVersionPropertyProblem(parseCase(null), RELEASE, versionText("2.0.0"))?.includes('"2.0.0"') === true &&
      expectedVersionPropertyProblem(parseCase(null), RELEASE, versionText("1.2.2", { "unknown-field": "x" })) !== undefined &&
      expectedVersionPropertyProblem(parseCase({ declared: "1.2.2", release: RELEASE }), RELEASE, versionText("1.2.2", { "unknown-field": "x" })) === undefined],
    ["PRS-027: a schema failure with no major number still carries the declared version", () => {
      const text = versionText("abc", { "unknown-field": "x" });
      const document = withVersion("abc", { "unknown-field": "x" });
      return (
        versionFault(document, DOCUMENT_TYPES, RELEASE) === undefined &&
        validateDocument(document) === false &&
        expectedVersionPropertyProblem(parseCase(null), RELEASE, text) !== undefined &&
        expectedVersionPropertyProblem(parseCase({ declared: "abc", release: RELEASE }), RELEASE, text) === undefined
      );
    }],
    ["PRS-027: expected-version-property names the declared version of the input when it differs", () =>
      expectedVersionPropertyProblem(parseCase({ declared: "3.0.0", release: RELEASE }), RELEASE, versionText("2.0.0"))?.includes('"2.0.0"') === true],
    ["PRS-027: expected-version-property is null for an input that is not JSON, has a duplicate key, or has a lone surrogate escape", () =>
      [undefined, "{", '{"catalog": {}, "catalog": {}}', versionText("2.0.0").replace('"title":"t"', '"title":"\\ud800"')].every((text) => expectedVersionPropertyProblem(parseCase(null), RELEASE, text) === undefined) &&
      expectedVersionPropertyProblem(parseCase(declared2), RELEASE, undefined) !== undefined &&
      expectedVersionPropertyProblem(parseCase(declared2), RELEASE, `{"catalog": {"metadata": {"oscal-version": "2.0.0"}}, "catalog": {}}`) !== undefined],
    ["PRS-027: expected-version-property is null for an input with no declared version, or the active release", () =>
      expectedVersionPropertyProblem(parseCase(null), RELEASE, JSON.stringify({ catalog: { metadata: {} } })) === undefined &&
      expectedVersionPropertyProblem(parseCase(null), RELEASE, versionText(RELEASE, { "unknown-field": "x" })) === undefined &&
      expectedVersionPropertyProblem(parseCase({ declared: RELEASE, release: RELEASE }), RELEASE, versionText(RELEASE, { "unknown-field": "x" })) !== undefined],
    ["input-form: a round-trip, yaml-round-trip, or facade case can have bytes or path", () => ["round-trip", "yaml-round-trip", "facade"].every((o) => inputFormAllowed(o, undefined) && inputFormAllowed(o, "bytes") && inputFormAllowed(o, "path"))],
    ["input-form: a parse or yaml-parse case can have bytes, and cannot have path", () => ["parse", "yaml-parse"].every((o) => inputFormAllowed(o, undefined) && inputFormAllowed(o, "bytes") && !inputFormAllowed(o, "path"))],
    ["input-form: a case of any other operation has no form", () => ["parse-typed", "parse-file", "yaml-parse-typed", "yaml-parse-file", "assessment-period", "validate-element", "element-types", "build-hash", "toString"].every((o) => inputFormAllowed(o, undefined) && !inputFormAllowed(o, "bytes") && !inputFormAllowed(o, "path"))],
    ["input-form: a value that is not bytes or path is not valid", () => !inputFormAllowed("round-trip", "text") && !inputFormAllowed("facade", "")],
    ["input-form: parse-report and yaml-parse-report accept bytes, and the other report operations accept no form", () =>
      ["parse-report", "yaml-parse-report"].every((o) => inputFormAllowed(o, undefined) && inputFormAllowed(o, "bytes") && !inputFormAllowed(o, "path")) &&
      ["parse-report-file", "parse-report-typed", "yaml-parse-report-file", "yaml-parse-report-typed"].every((o) => inputFormAllowed(o, undefined) && !inputFormAllowed(o, "bytes") && !inputFormAllowed(o, "path")) &&
      REPORT_OPERATIONS.every((o) => OPERATIONS.includes(o))],
    ["report: a case needs exactly one of expected-constraints and expected-category", () =>
      reportProblem(report("parse-report", { "expected-category": "parse-error" })) !== undefined &&
      reportProblem(report("parse-report", { "expected-constraints": undefined })) !== undefined],
    ["report: expected-constraints needs expected, and expected-category has none", () =>
      reportProblem(report("parse-report", { expected: undefined })) !== undefined &&
      reportProblem(report("parse-report", { "expected-constraints": undefined, "expected-category": "parse-error" })) !== undefined],
    ["report: a typed case needs document-type, and another report case has none", () =>
      ["parse-report-typed", "yaml-parse-report-typed"].every((o) => reportProblem(report(o)) !== undefined) &&
      ["parse-report", "parse-report-file", "yaml-parse-report", "yaml-parse-report-file"].every((o) => reportProblem(report(o, { "document-type": "catalog" })) !== undefined)],
    ["report: a category is one that the operation accepts", () =>
      validReportCategoryCases.every((c) => reportProblem({ ...c, "expected-category": "bogus" }) !== undefined)],
    ["report: a category of another operation is not accepted", () =>
      reportProblem(categoryReport("parse-report", "not-found")) !== undefined &&
      reportProblem(categoryReport("parse-report-file", "parse-error")) !== undefined &&
      reportProblem(categoryReport("parse-report-typed", "not-found")) !== undefined &&
      reportProblem(categoryReport("yaml-parse-report", "not-found")) !== undefined &&
      reportProblem(categoryReport("yaml-parse-report-file", "read-error")) !== undefined &&
      reportProblem(categoryReport("yaml-parse-report-typed", "parse-error")) !== undefined],
    ["report: a YAML case names the expected file of a round-trip or JSON report case", () =>
      ["yaml-parse-report", "yaml-parse-report-file"].every((o) => reportProblem(report(o, { expected: "expected/other.json" })) !== undefined) &&
      reportProblem(report("yaml-parse-report-typed", { expected: "expected/other.json", "document-type": "catalog" })) !== undefined],
    ["report: a valid case of each operation and each category it accepts meets the field rules", () =>
      validReportCases.every((c) => reportProblem(c) === undefined) && validReportCategoryCases.every((c) => reportProblem(c) === undefined)],
    ["report: expected-constraints accepts an empty list and a departure", () =>
      expectedConstraintsProblem([], true, true) === undefined &&
      expectedConstraintsProblem([{ id: "a", location: "$", departure: "D-012" }], true, true) === undefined &&
      expectedConstraintsProblem([], false, true) !== undefined &&
      expectedConstraintsProblem([{ id: "a", location: "$", departure: "D-012" }], true, false) !== undefined],
    ["report: documentInput selects a JSON report case of each operation and keeps its expected failures", () =>
      ["parse-report", "parse-report-file", "parse-report-typed"].every((o) => selectedReport(o, reportDocument))],
    ["report: documentInput selects a YAML report case of each operation and keeps its expected failures", () =>
      ["yaml-parse-report", "yaml-parse-report-file", "yaml-parse-report-typed"].every((o) => selectedReport(o, yamlReportDocument))],
    ["report: documentInput gives an empty expected list when a report case lists none", () => {
      const selected = documentInput(reportInput("parse-report", "documents/valid/catalog.json", { "expected-constraints": [] }), validateDocument);
      return selected !== undefined && Array.isArray(selected.expected) && selected.expected.length === 0;
    }],
    ["report: documentInput skips a report case whose input the parse operation rejects", () =>
      documentInput(reportInput("parse-report", "documents/invalid/not-json.json"), validateDocument) === undefined &&
      documentInput(reportInput("parse-report", "documents/invalid/unknown-field-top.json"), validateDocument) === undefined &&
      documentInput(reportInput("parse-report", "documents/invalid/invalid-utf8.json", { "input-form": "bytes" }), validateDocument) === undefined &&
      documentInput(reportInput("parse-report-file", "documents/does-not-exist.json"), validateDocument) === undefined &&
      documentInput(reportInput("yaml-parse-report", "documents/invalid/yaml-unknown-field.yaml"), validateDocument) === undefined &&
      documentInput(reportInput("yaml-parse-report-file", "documents/does-not-exist.yaml"), validateDocument) === undefined],
    ["a document with an unknown property name fails two closed entries, each with its id", () => JSON.stringify(bad.map((f) => f.id).sort()) === '["oscal-control-prop-name","oscal-metadata-prop-name-values"]' || JSON.stringify(bad)],
    ["STO-003.01: a case with a known-defects field fails the check", () => caseBindingData({ id: "t", "known-defects": ["x"] }) !== undefined && caseBindingData({ id: "t" }) === undefined],
    ["STO-003.01: an index with a defect-twins field fails the check", () => indexBindingData({ "defect-twins": [] }) !== undefined && indexBindingData({ cases: [] }) === undefined],
    ["a valid document fails no entry", () => constraints.ofDocument(catalog([{ name: "label", value: "1" }])).length === 0],
    ["STO-014: the listed pairs equal the failures, and the location of each failure is the name of the property", () => constraintMismatch(both, bad) === undefined && bad.every((f) => f.location === propName) || JSON.stringify(bad)],
    ["STO-014.01: a reportable entry without a case fails the check, one message for each entry", () => uncoveredEntries(constraints.entries, new Set()).length === reportable.length && uncoveredEntries(constraints.entries, new Set(reportable)).length === 0 && uncoveredEntries(constraints.entries, new Set(reportable.slice(1))).length === 1],
    ["STO-014: an entry that is not reportable needs no case", () => reportable.length < constraints.entries.length && uncoveredEntries(constraints.entries, new Set(reportable)).length === 0],
    ["STO-014: a wrong identifier fails the check", () => constraintMismatch([pair("oscal-metadata-prop-name-values"), pair("oscal-control-prop-names")], bad) !== undefined],
    ["STO-014.03: a failure at another location than the case lists fails the check, and the order of the list does not matter", () =>
      constraintMismatch([pair("oscal-metadata-prop-name-values"), pair("oscal-control-prop-name", "$['catalog']['controls'][0]['props'][0]")], bad) !== undefined &&
      constraintMismatch([pair("oscal-control-prop-name"), pair("oscal-metadata-prop-name-values")], bad) === undefined],
    ["STO-014: a missing repeat of a pair fails the check", () => constraintMismatch([pair("oscal-control-prop-name")], bad) !== undefined && constraintMismatch([pair("oscal-control-prop-name"), pair("oscal-control-prop-name"), pair("oscal-metadata-prop-name-values")], bad) !== undefined],
    ["STO-014: a pair repeated for two failures passes", () => constraintMismatch([pair("a", "$"), pair("a", "$")], twice) === undefined && constraintMismatch([pair("a", "$")], twice) !== undefined],
    ["STO-014: two failures with the same id at two locations are two pairs", () => constraintMismatch([pair("a", "$"), pair("a", "$['x']")], [{ entry: 0, id: "a", location: "$['x']" }, { entry: 0, id: "a", location: "$" }]) === undefined],
    ["STO-014: an item that is a string, or lacks the location, is not an expected failure", () =>
      [["oscal-control-prop-name"], [{ id: "a" }], [{ id: "a", location: "$", entry: 0 }], []].every((listed) => expectedConstraintsProblem(listed) !== undefined) &&
      expectedConstraintsProblem([{ id: "a", location: "$" }]) === undefined],
    ["STO-014: a case with failures that lists none fails the check", () => constraintMismatch(undefined, bad) !== undefined],
    ["STO-014.02: a valid input that fails an entry fails the check", () => run(expectNone, {}, bad) === 1 && run(expectNone, {}, []) === 0],
    ["STO-014: a listed failure that does not occur fails the check", () => run(expectFailures, { "expected-constraints": [pair("oscal-control-prop-name")] }, []) === 1],
    ["STO-112: a report case compares the departure of each failure", () => {
      const entry = constraints.entries.findIndex((e) => e.departure === "D-012");
      if (entry < 0) return false;
      const id = constraints.entries[entry].id;
      if (id === null) return false;
      const failure = { entry, id, location: "$" };
      const departureMessages: string[] = [];
      const { expectFailures: expectWithDepartures } = expectations(
        (caseId, message) => departureMessages.push(`${caseId}: ${message}`),
        new Set(),
        constraints.entries,
      );
      const runReport = (operation: string, departure: string) => {
        departureMessages.length = 0;
        expectWithDepartures(
          { id: "t", operation, requirements: [], "expected-constraints": [{ id, location: "$", departure }] },
          [failure],
        );
        return departureMessages.length;
      };
      return (
        runReport("parse", "D-012") === 0 &&
        runReport("parse", "D-008") === 1 &&
        ["parse-report", "parse-report-file", "parse-report-typed", "yaml-parse-report", "yaml-parse-report-file", "yaml-parse-report-typed"].every(
          (o) => runReport(o, "D-012") === 0 && runReport(o, "D-008") === 1,
        ) &&
        runReport("parse-typed", "D-008") === 0
      );
    }],
    ["CNS-018.02: a hash element with a short value fails the entry of its algorithm", () => hashFailures.map((f) => f.id).join() === "oscal-check-hash-length-SHA2-3-256" || JSON.stringify(hashFailures)],
    ["FAC-005: an Assessment Plan with only at-frequency timing has empty bounds", () => {
      const plan = { "assessment-plan": { tasks: [{ timing: { "at-frequency": { period: 1, unit: "days" } }, tasks: [{ timing: { "at-frequency": { period: 2, unit: "days" } } }] }] } };
      const period = assessmentPeriod(plan);
      return period.start === undefined && period.end === undefined;
    }],
    ["FAC-005: a nested within-date-range and an on-date give the earliest start and the latest end", () => {
      const plan = { "assessment-plan": { tasks: [{ timing: { "on-date": { date: "2026-01-15T08:00:00Z" } } }, { timing: { "within-date-range": { start: "2026-02-01T00:00:00Z", end: "2026-02-28T00:00:00Z" } }, tasks: [{ timing: { "within-date-range": { start: "2026-03-01T00:00:00Z", end: "2026-03-31T23:59:59Z" } } }] }] } };
      const period = assessmentPeriod(plan);
      return period.start === "2026-01-15T08:00:00Z" && period.end === "2026-03-31T23:59:59Z";
    }],
    ["FAC-006: a result with no end gives an empty end, and closed results give the latest end", () => {
      const result = (start: string, end?: string) => ({ start, ...(end === undefined ? {} : { end }) });
      const results = (...items: object[]) => ({ "assessment-results": { results: items } });
      const openFirst = assessmentPeriod(results(result("2026-03-01T09:00:00Z"), result("2026-03-01T10:00:00Z", "2026-03-01T11:00:00Z")));
      const openLast = assessmentPeriod(results(result("2026-03-01T09:00:00Z", "2026-03-01T10:00:00Z"), result("2026-03-01T11:00:00Z")));
      const closed = assessmentPeriod(results(result("2026-03-01T09:00:00Z", "2026-03-01T09:30:00Z"), result("2026-03-01T10:00:00Z", "2026-03-01T11:00:00Z")));
      return (
        openFirst.start === "2026-03-01T09:00:00Z" && openFirst.end === undefined &&
        openLast.start === "2026-03-01T09:00:00Z" && openLast.end === undefined &&
        closed.start === "2026-03-01T09:00:00Z" && closed.end === "2026-03-01T11:00:00Z"
      );
    }],
    ["FAC-006: every position of an open result keeps the end empty", () => {
      const result = (start: string, end?: string) => ({ start, ...(end === undefined ? {} : { end }) });
      const open = result("2026-03-01T10:00:00Z");
      const closedBefore = result("2026-03-01T08:00:00Z", "2026-03-01T09:00:00Z");
      const closedAfter = result("2026-03-01T11:00:00Z", "2026-03-01T12:00:00Z");
      const orders = [
        [open, closedBefore, closedAfter],
        [closedBefore, open, closedAfter],
        [closedBefore, closedAfter, open],
      ];
      return orders.every((items) => {
        const period = assessmentPeriod({ "assessment-results": { results: items } });
        return period.start === "2026-03-01T08:00:00Z" && period.end === undefined;
      });
    }],
    ["FAC-006: one or more open results keep the end empty without a closed result", () => {
      const result = (start: string) => ({ start });
      const oneOpen = assessmentPeriod({ "assessment-results": { results: [result("2026-03-01T09:00:00Z")] } });
      const twoOpen = assessmentPeriod({ "assessment-results": { results: [result("2026-03-01T11:00:00Z"), result("2026-03-01T09:00:00Z")] } });
      return (
        oneOpen.start === "2026-03-01T09:00:00Z" && oneOpen.end === undefined &&
        twoOpen.start === "2026-03-01T09:00:00Z" && twoOpen.end === undefined
      );
    }],
    ["FAC-006: an open period and a closed period reject each other's end", () => {
      const result = (start: string, end?: string) => ({ start, ...(end === undefined ? {} : { end }) });
      const open = assessmentPeriod({ "assessment-results": { results: [result("2026-03-01T09:00:00Z"), result("2026-03-01T10:00:00Z", "2026-03-01T11:00:00Z")] } });
      const closed = assessmentPeriod({ "assessment-results": { results: [result("2026-03-01T09:00:00Z", "2026-03-01T11:00:00Z"), result("2026-03-01T10:00:00Z", "2026-03-01T10:30:00Z")] } });
      const openAsClosed = periodMismatches({ start: "2026-03-01T09:00:00Z", end: "2026-03-01T11:00:00Z" }, open);
      const closedAsOpen = periodMismatches({ start: "2026-03-01T09:00:00Z", end: null }, closed);
      return (
        open.end === undefined && closed.end === "2026-03-01T11:00:00Z" &&
        openAsClosed.length === 1 && openAsClosed[0].includes("end") &&
        closedAsOpen.length === 1 && closedAsOpen[0].includes("end")
      );
    }],
    ["FAC-005: a null bound in expected-period matches an empty bound only", () =>
      periodMismatches({ start: null, end: null }, {}).length === 0 &&
      periodMismatches({ start: null, end: null }, { start: "2026-01-01T00:00:00Z", end: "2026-01-01T00:00:00Z" }).length === 2 &&
      periodMismatches({ start: "2026-01-01T00:00:00Z", end: "2026-01-01T00:00:00Z" }, {}).length === 2 &&
      periodMismatches({ start: "2026-01-01T00:00:00Z", end: null }, { start: "2026-01-01T00:00:00+00:00" }).length === 0],
    ["YML-006: a yaml-round-trip case and a facade case can have input-form path, and a parse case cannot", () =>
      inputFormAllowed("yaml-round-trip", "path") && inputFormAllowed("facade", "path") && !inputFormAllowed("parse", "path") && !inputFormAllowed("yaml-parse", "path") &&
      inputFormAllowed("yaml-parse", "bytes") && inputFormAllowed("parse", undefined) && !inputFormAllowed("parse", "text")],
    ["YML-006: a yaml-parse-file case and a yaml-parse-typed case have no input-form", () =>
      !inputFormAllowed("yaml-parse-file", "bytes") && !inputFormAllowed("yaml-parse-file", "path") && !inputFormAllowed("yaml-parse-typed", "bytes") &&
      inputFormAllowed("yaml-parse-file", undefined) && inputFormAllowed("yaml-parse-typed", undefined) && !inputFormAllowed("parse-typed", "bytes")],
    ["YML-006.02: a yaml-parse-file case has the category not-found only, and a parse-file case can have read-error", () =>
      parseFileProblem("yaml-parse-file", "not-found", false, false, "x") === undefined && parseFileProblem("yaml-parse-file", "not-found", true, false, "x") !== undefined &&
      parseFileProblem("yaml-parse-file", "read-error", true, true, "x") !== undefined && parseFileProblem("parse-file", "read-error", true, true, "x") === undefined &&
      parseFileProblem("parse-file", "read-error", true, false, "x") !== undefined && parseFileProblem("parse-file", undefined, false, false, "x") !== undefined],
    ["YML-008.03: expected-absent-keys finds a key at any depth", () =>
      keysPresent({ a: { b: [{ c: 1 }] } }, ["c", "z"]).join() === "c" && keysPresent({ a: 1 }, ["b"]).length === 0 && keysPresent({ a: null }, ["a"]).join() === "a"],
    ["YML-007: a typed parse case needs an OSCAL type that is not the root key of the input", () =>
      typeMismatch("catalog", { profile: {} }) === undefined && typeMismatch("catalog", { catalog: {} }) !== undefined && typeMismatch("book", { profile: {} }) !== undefined && typeMismatch(undefined, { profile: {} }) !== undefined],
    ["PRS-020: readJsonInput throws for a duplicate key, including an escaped one, and returns the value otherwise", () => {
      const throwsFor = (text: string) => {
        try {
          readJsonInput(text);
          return false;
        } catch {
          return true;
        }
      };
      return throwsFor('{"a":1,"a":2}') && throwsFor('{"a":1,"\\u0061":2}') && JSON.stringify(readJsonInput('{"a":1,"b":{"a":2}}')) === '{"a":1,"b":{"a":2}}';
    }],
    ["PRS-020: a valid document with a duplicate key has no problem", () => {
      const text = JSON.stringify(catalog([{ name: "label", value: "1" }])).replace('"title":"t","last-modified"', '"title":"x","title":"t","last-modified"');
      return text.includes('"title":"x","title":"t"') && duplicateKeyCaseProblem(text, validateDocument as (d: unknown) => boolean) === undefined;
    }],
    ["PRS-020: a duplicate-key case with a syntax error has a problem", () => duplicateKeyCaseProblem('{"a":1,"a":2', () => true) !== undefined],
    ["PRS-020: a duplicate-key case with no duplicate key has a problem", () => duplicateKeyCaseProblem(JSON.stringify(catalog([])), () => true) !== undefined],
    ["PRS-020: a duplicate-key case that is not valid when read with the last value has a problem", () => duplicateKeyCaseProblem('{"a":1,"a":2}', () => false) !== undefined],
    ["PRS-023: parseStrict rejects a lone surrogate escape and accepts a pair", () => {
      const throwsFor = (text: string) => {
        try {
          parseStrict(text);
          return false;
        } catch {
          return true;
        }
      };
      return throwsFor('"\\ud800"') && throwsFor('"\\udc00"') && !throwsFor('"\\ud83d\\ude00"') && !throwsFor('"\\\\ud800"');
    }],
    ["PRS-023: a conformant document with a lone surrogate escape has no problem", () => {
      const text = JSON.stringify(catalog([{ name: "label", value: "1" }])).replace('"title":"t"', '"title":"\\ud800"');
      return text.includes('\\ud800') && loneSurrogateCaseProblem(text, (d) => (validateDocument(d) as boolean) && constraints.ofDocument(d).length === 0) === undefined;
    }],
    ["PRS-023: a lone-surrogate case with a syntax error has a problem", () => loneSurrogateCaseProblem('{"a":"\\ud800"', () => true) !== undefined],
    ["PRS-023: a lone-surrogate case with no lone surrogate escape has a problem", () => loneSurrogateCaseProblem(JSON.stringify(catalog([])), () => true) !== undefined],
    ["PRS-023: a lone-surrogate case with a duplicate key has a problem", () => loneSurrogateCaseProblem('{"a":"\\ud800","a":1}', () => true) !== undefined],
    ["PRS-023: a lone-surrogate case that does not conform to the schema has a problem", () => loneSurrogateCaseProblem('{"a":"\\ud800"}', (d) => validateDocument(d) as boolean) !== undefined],
    ["PRS-023: a lone-surrogate case that fails a manifest entry has a problem", () => {
      const text = JSON.stringify(catalog([{ name: "bogus", value: "1" }])).replace('"title":"t"', '"title":"\\ud800"');
      return text.includes("\\ud800") && loneSurrogateCaseProblem(text, (d) => (validateDocument(d) as boolean) && constraints.ofDocument(d).length === 0) !== undefined;
    }],
    ["CNS-018: an element type without a definition gives no failure", () => constraints.ofElement("no-such-type", {}).length === 0],
    ["PRS-021.01: the fault of a rejected value is at the value", () => {
      const faults = faultsOf(catalogOf({}, { ...metadata, "last-modified": "2026-01-01T00:00:00z" }));
      return (faults.join() === lastModified && locationsMismatch([lastModified], faults) === undefined) || JSON.stringify(faults);
    }],
    ["PRS-021.02: the fault of a member that the schema does not define is at the object that holds it", () => faultsOf(catalogOf({ extra: 1 })).join() === "$['catalog']" || JSON.stringify(faultsOf(catalogOf({ extra: 1 })))],
    ["PRS-021.03: the fault of an absent required member is at the object that lacks it", () => faultsOf(catalogOf({}, withoutTitle)).join() === "$['catalog']['metadata']" || JSON.stringify(faultsOf(catalogOf({}, withoutTitle)))],
    ["PRS-021.04: a value that fails two keywords is one fault", () => {
      const validate = branchOf(noTimezone);
      validate(noTimezone);
      const faults = schemaFaults(validate.errors ?? [], noTimezone, "$");
      return ((validate.errors?.length ?? 0) >= 2 && faults.join() === lastModified) || `${validate.errors?.length} errors, faults ${JSON.stringify(faults)}`;
    }],
    ["PRS-022.01: two absent members of one object are two faults at one location, and the list repeats the location", () => {
      const faults = faultsOf(catalogOf({}, withoutTitleAndVersion));
      const here = "$['catalog']['metadata']";
      return (faults.length === 2 && locationsMismatch([here, here], faults) === undefined && locationsMismatch([here], faults) !== undefined) || JSON.stringify(faults);
    }],
    ["PRS-014.01: the fault of a selected branch is at the value, not at the object that holds it, and the unselected branch gives no fault", () => {
      const faults = faultsOf(unionDocument);
      const value = "$['catalog']['params'][0]['select']['how-many']";
      const holder = "$['catalog']['params'][0]";
      const validate = branchOf(unionDocument);
      validate(unionDocument);
      return (
        (validate.errors?.length ?? 0) > 1 && locationsMismatch([value], faults) === undefined && locationsMismatch([holder], faults) !== undefined && locationsMismatch([value, holder], faults) !== undefined
      ) || JSON.stringify(faults);
    }],
    ["PRS-021: a list that holds the root fails the check for a document with a fault elsewhere", () => locationsMismatch(["$"], faultsOf(noTimezone)) !== undefined],
    ["ELV-006.03: the location of a fault of an element starts with $[0]", () => {
      const faults = schemaFaults(backMatter.errors ?? [], emptyResources, "$[0]");
      return (faults.join() === "$[0]['resources']" && locationsMismatch(["$['resources']"], faults) !== undefined) || JSON.stringify(faults);
    }],
    ["PRS-021: a name with a quote, a slash or a control character is escaped as RFC 9535 states", () => {
      const root = { "a/b": { "c'd": [{ "e\u001f\\": 1 }] } };
      return normalizedPath("/a~1b/c'd/0/e\u001f\\", root, "$") === "$['a/b']['c\\'d'][0]['e\\u001f\\\\']" || normalizedPath("/a~1b/c'd/0/e\u001f\\", root, "$");
    }],
    ["PRS-021: a path that is not a Normalized Path fails the check, and an escaped name passes", () =>
      ["catalog", "$.catalog", "$['a']['b", '$["a"]', "$[01]", "$[-1]", "$['a\\x']", "$[*]", "$['a'] "].every((text) => !isNormalizedPath(text)) &&
      ["$", "$['a']", "$[0]['a\\'b'][12]", "$['\\u001f']", "$['\\\\']"].every((text) => isNormalizedPath(text))],
    ["PRS-021: a list with an item that is not a Normalized Path fails the case", () => problemOf({ "expected-locations": ["$.catalog"] }) !== undefined && problemOf({ "expected-locations": [] }) !== undefined && problemOf({ "expected-locations": ["$['a']"] }) === undefined],
    ["PRS-013: a list with more items than expected-max-failures, or fewer than expected-min-failures, fails the case", () =>
      problemOf({ "expected-locations": ["$['a']", "$['b']"], "expected-max-failures": 1 }) !== undefined &&
      problemOf({ "expected-locations": ["$['a']"], "expected-min-failures": 2, "expected-max-failures": 2 }) !== undefined &&
      problemOf({ "expected-locations": ["$['a']", "$['a']"], "expected-min-failures": 2, "expected-max-failures": 2 }) === undefined],
    ["PRS-015.02: a list with expected-constraints fails the case", () => problemOf({ "expected-locations": ["$['a']"], "expected-constraints": [{ id: "x", location: "$" }] }) !== undefined],
    ["STO-005.01: a listed key pair that no valid document uses fails the check, and a pair that a document uses passes", () => {
      const documents = [{ catalog: { controls: [{ id: "c", controls: [{ id: "d" }] }], metadata: { props: [] } } }];
      return (
        unusedKeyPairs(["controls>controls", "metadata>props", "catalog>controls"], documents).length === 0 &&
        unusedKeyPairs(["controls>controls", "metadata>links"], documents).join() === "metadata>links" &&
        unusedKeyPairs(["controls>controls"], [{ catalog: { controls: [{ id: "c" }] } }]).join() === "controls>controls"
      );
    }],
    ["PRS-021: a case that expects faults of the schema and has no list fails, and a list in a case that expects none fails", () =>
      problemOf({}) !== undefined && problemOf({}, false) === undefined && problemOf({ "expected-locations": ["$['a']"] }, false) !== undefined],
    // Check 24 (PRS-029, PRS-030, STO-112): the departures. The ledger ids of the fixtures start at D-901, so the tests prove
    // the rules and not the ledger of the repository.
    ["PRS-029.02: a failure of a manifest entry without a departure carries none", () => {
      const noDeparture = constraints.entries.filter((e) => e.id === "oscal-control-prop-name" || e.id === "oscal-metadata-prop-name-values");
      return (
        (noDeparture.length === 3 &&
          noDeparture.every((e) => e.departure === undefined) &&
          constraintMismatch(both, bad, departureOfEntry) === undefined &&
          constraintMismatch(both.map((x) => ({ ...x, departure: "D-901" })), bad, departureOfEntry) !== undefined) ||
        JSON.stringify(noDeparture.map((e) => e.departure))
      );
    }],
    ["PRS-029.03: a value that the pattern as written also rejects carries the departure of the manifest entry", () => {
      const id = "00000000-0000-4000-8000-000000000002";
      const document = { "component-definition": { uuid: id, metadata, components: [{ uuid: id, type: "software", title: "t", description: "d", props: [{ name: "release-date", value: "zz-invalid" }] }] } };
      const failures = constraints.ofDocument(document);
      const listed = failures.map((f) => ({ id: f.id as string, location: f.location, ...(departureOfEntry(f.entry) === undefined ? {} : { departure: departureOfEntry(f.entry) as string }) }));
      const dated = listed.filter((x) => x.id === "oscal-component-release-date-value-datatype");
      return (
        (validateDocument(document) === true &&
          dated.length === 1 &&
          dated[0].departure !== undefined &&
          constraintMismatch(listed, failures, departureOfEntry) === undefined &&
          constraintMismatch(listed.map(({ departure: _departure, ...rest }) => rest), failures, departureOfEntry) !== undefined) ||
        JSON.stringify([ajv.errorsText(validateDocument.errors), listed])
      );
    }],
    ["STO-112.03: a constraint failure without the departure of its manifest entry fails the check, and the departure passes it", () => {
      const withDeparture = () => "D-901";
      return (
        constraintMismatch(both, bad, withDeparture)?.includes("expected-constraints") === true &&
        constraintMismatch(both.map((x) => ({ ...x, departure: "D-901" })), bad, withDeparture) === undefined &&
        constraintMismatch(both.map((x) => ({ ...x, departure: "D-902" })), bad, withDeparture) !== undefined
      );
    }],
    ["PRS-030.03: a fault of a requirement without departures carries none", () => {
      const result = departuresOf(emailDocument, new Map([["PRS-017", ["D-901"]]]));
      return (result.departures.length === 0 && result.unexplained.length === 0) || JSON.stringify(result);
    }],
    ["PRS-030.06: two requirements with other departures give the first id", () => {
      const result = departuresOf(twoDigitYear, new Map([["PRS-019", ["D-902"]], ["PRS-028", ["D-901"]]]));
      return (JSON.stringify(result.departures) === JSON.stringify([{ location: lastModified, departure: "D-901" }]) && result.unexplained.length === 0) || JSON.stringify(result);
    }],
    ["PRS-030.07: one requirement with two departures gives the first id", () => {
      const result = departuresOf(twoDigitYear, new Map([["PRS-019", ["D-903", "D-904"]], ["PRS-028", ["D-905"]]]));
      return JSON.stringify(result.departures) === JSON.stringify([{ location: lastModified, departure: "D-903" }]) || JSON.stringify(result);
    }],
    ["extra: PRS-030: a value that the vendored schema as NIST writes it also rejects has no departure", () => {
      const result = departuresOf(leapDay1997, new Map([["PRS-019", ["D-901"]], ["PRS-028", ["D-901"]]]));
      return (result.departures.length === 0 && result.unexplained.length === 0) || JSON.stringify(result);
    }],
    ["extra: PRS-030: a reference with a space, and a major version of another release, give the departures of PRS-017 and PRS-026", () => {
      const reference = departuresOf(spaceHref, new Map([["PRS-017", ["D-901"]]]));
      const version = withVersion("2.0.0");
      const key = Object.keys(version)[0];
      const branch = branches.get(key) as ValidateFunction;
      branch(version);
      const nist = nistBranches.get(key) as ValidateFunction;
      nist(version);
      const location = "$['catalog']['metadata']['oscal-version']";
      const given = schemaDepartures([...(branch.errors ?? []), versionError(location)], nist.errors ?? [], version, new Map([["PRS-026", ["D-902"]]]));
      return (
        (JSON.stringify(reference.departures.map((x) => x.departure)) === '["D-901"]' &&
          JSON.stringify(given) === JSON.stringify({ departures: [{ location, departure: "D-902" }], unexplained: [] })) ||
        JSON.stringify([reference, given])
      );
    }],
    ["extra: PRS-030: a fault of the contract that no row of CONTRACT_RULES explains is reported with its location", () => {
      const result = departuresOf(twoDigitYear, new Map([["PRS-019", ["D-901"]]]), []);
      return (result.departures.length === 0 && result.unexplained.join() === lastModified) || JSON.stringify(result);
    }],
    ["extra: PRS-030: two faults at one location of the contract and one of NIST leave one candidate", () => {
      const error = (additionalProperty: string): ErrorObject => ({
        keyword: "additionalProperties",
        instancePath: "/catalog",
        schemaPath: "#/additionalProperties",
        params: { additionalProperty },
      });
      const rules = [{ requirement: "PRS-900", applies: (e: ErrorObject) => e.keyword === "additionalProperties" }];
      const result = schemaDepartures(
        [error("a"), error("b")],
        [error("a")],
        { catalog: {} },
        new Map([["PRS-900", ["D-901"]]]),
        rules,
      );
      const expected = { departures: [{ location: "$['catalog']", departure: "D-901" }], unexplained: [] };
      return JSON.stringify(result) === JSON.stringify(expected) || JSON.stringify(result);
    }],
    ["extra: PRS-030: two faults of a rule of the contract at two locations give one departure each", () => {
      const doc = { catalog: { ...twoDigitYear.catalog, metadata: { ...metadata, "last-modified": "19-02-29T00:00:00Z", revisions: [{ version: "1", "last-modified": "19-02-29T00:00:00Z" }] } } };
      const result = departuresOf(doc, new Map([["PRS-019", ["D-901"]]]));
      return (result.departures.length === 2 && new Set(result.departures.map((x) => x.location)).size === 2) || JSON.stringify(result);
    }],
    ["STO-112.01: a fault of the schema without its departure fails the check, and the departure passes it", () => {
      const given = departuresOf(spaceHref, new Map([["PRS-017", ["D-901"]]])).departures;
      const location = "$['catalog']['back-matter']['resources'][0]['rlinks'][0]['href']";
      return (
        given.length === 1 &&
        given[0].location === location &&
        departuresMismatch(undefined, given)?.includes("expected-departures") === true &&
        departuresMismatch([{ location, departure: "D-901" }], given) === undefined
      ) || JSON.stringify(given);
    }],
    ["STO-112.02: a departure for a value that the vendored schema also rejects fails the check", () => {
      const given = departuresOf(leapDay1997, new Map([["PRS-019", ["D-901"]], ["PRS-028", ["D-901"]]])).departures;
      return (given.length === 0 && departuresMismatch([{ location: lastModified, departure: "D-901" }], given) !== undefined) || JSON.stringify(given);
    }],
    ["STO-112.04: a ledger entry that a later change adds fails the check for each parse case that lacks its departure", () => {
      const before = departuresOf(emailDocument, new Map()).departures;
      const after = departuresOf(emailDocument, departuresIndex(JSON.stringify({ requirements: [{ id: "PRS-018", departures: ["D-901"] }, { id: "PRS-017" }] }))).departures;
      return (before.length === 0 && departuresMismatch(undefined, before) === undefined && after.length === 1 && departuresMismatch(undefined, after) !== undefined) || JSON.stringify([before, after]);
    }],
    ["extra: STO-112: expected-departures compares as a multiset, with each repeat", () => {
      const pair = { location: lastModified, departure: "D-901" };
      return (
        (departuresMismatch([pair, pair], [pair, pair]) === undefined &&
          departuresMismatch([pair], [pair, pair]) !== undefined &&
          departuresMismatch([pair, pair], [pair]) !== undefined &&
          departuresMismatch([{ ...pair, departure: "D-902" }], [pair]) !== undefined) ||
        "the list does not compare as a multiset"
      );
    }],
    ["extra: STO-112: the departures of the index are those of its entries, and a requirement without them is absent", () => {
      const read = departuresIndex(JSON.stringify({ format: 1, requirements: [{ id: "PRS-017", departures: ["D-001", "D-002"] }, { id: "PRS-018" }] }));
      return (read.size === 1 && read.get("PRS-017")?.join() === "D-001,D-002") || JSON.stringify([...read]);
    }],
    ["extra: STO-112: the committed index gives departures to the requirements of CONTRACT_RULES that the ledger names", () => {
      const read = departuresIndex(fs.readFileSync(REQUIREMENT_INDEX, "utf8"));
      return CONTRACT_RULES.every((rule) => /^PRS-\d{3}$/.test(rule.requirement)) && [...read.values()].every((ids) => ids.every((id) => DEPARTURE_ID.test(id)));
    }],
    ["extra: STO-112: expected-departures is on a parse case with expected-locations, as a list of locations and departures", () => {
      const ok = { operation: "parse", "expected-locations": [lastModified], "expected-departures": [{ location: lastModified, departure: "D-901" }] };
      const problem = (patch: object) => expectedDeparturesProblem({ ...ok, ...patch } as never);
      return (
        expectedDeparturesProblem({ operation: "parse" }) === undefined &&
        problem({}) === undefined &&
        problem({ operation: "validate-element" }) !== undefined &&
        problem({ "expected-locations": undefined }) !== undefined &&
        problem({ "expected-locations": {} }) !== undefined &&
        problem({ "expected-locations": null }) !== undefined &&
        problem({ "expected-locations": lastModified }) !== undefined &&
        problem({ "expected-departures": [] }) !== undefined &&
        problem({ "expected-departures": null }) !== undefined &&
        problem({ "expected-departures": { location: lastModified, departure: "D-901" } }) !== undefined &&
        problem({ "expected-departures": [{ location: lastModified }] }) !== undefined &&
        problem({ "expected-departures": [{ location: lastModified, departure: "D-1" }] }) !== undefined &&
        problem({ "expected-departures": [{ location: lastModified, departure: "D-901", extra: 1 }] }) !== undefined &&
        problem({ "expected-departures": [{ location: "$['other']", departure: "D-901" }] })?.includes("$['other']") === true
      );
    }],
    ["extra: STO-112: an object of expected-constraints has a departure in a parse case only, with the form D-nnn", () => {
      const item = { id: "a", location: "$", departure: "D-901" };
      return (
        expectedConstraintsProblem([item], false, true) === undefined &&
        expectedConstraintsProblem([item]) !== undefined &&
        expectedConstraintsProblem([{ ...item, departure: "D-9" }], false, true) !== undefined &&
        expectedConstraintsProblem([{ ...item, departure: 9 }], false, true) !== undefined &&
        expectedConstraintsProblem([{ id: "a", location: "$" }], false, true) === undefined
      );
    }],
    ["extra: STO-014: expected-constraints that is not a list of objects gives a mismatch, not an exception", () => {
      const outcomes = [{}, "x", 1, [null], [1]].map((listed) => {
        try {
          return constraintMismatch(listed as never, bad, departureOfEntry) !== undefined;
        } catch (error) {
          return `threw ${(error as Error).message}`;
        }
      });
      return outcomes.every((x) => x === true) || JSON.stringify(outcomes);
    }],
    ["extra: PRS-030: the other branch of a single-or-many union carries the departure of the fault under it", () => {
      type Mappings = { "mapping-collection": { mappings: Array<{ "source-resource": { href: string } }> } };
      const doc = JSON.parse(fs.readFileSync(`${ROOT}/documents/valid/mapping-collection.json`, "utf8")) as Mappings;
      doc["mapping-collection"].mappings[0]["source-resource"].href = "a b";
      const index = new Map([["PRS-017", ["D-901"]]]);
      const mappings = "$['mapping-collection']['mappings']";
      const href = `${mappings}[0]['source-resource']['href']`;
      const result = departuresOf(doc, index);
      const unruled = departuresOf(doc, index, []);
      return (
        (JSON.stringify(result) === JSON.stringify({ departures: [{ location: mappings, departure: "D-901" }, { location: href, departure: "D-901" }], unexplained: [] }) &&
          JSON.stringify(unruled.unexplained) === JSON.stringify([mappings, href])) ||
        JSON.stringify([result, unruled])
      );
    }],
    ["extra: STO-112: the departures of a parse input are derived also without expected-max-failures", () => {
      const index = new Map([["PRS-017", ["D-901"]]]);
      const location = "$['catalog']['back-matter']['resources'][0]['rlinks'][0]['href']";
      const without = parseInputFaults(spaceHref, undefined, branches, nistBranches, index);
      const withMax = parseInputFaults(spaceHref, 1, branches, nistBranches, index);
      return (
        (without.faults === undefined &&
          JSON.stringify(without.departures) === JSON.stringify([{ location, departure: "D-901" }]) &&
          without.failures.length === 0 &&
          JSON.stringify(withMax.faults) === JSON.stringify([location]) &&
          JSON.stringify(withMax.departures) === JSON.stringify(without.departures)) ||
        JSON.stringify([without, withMax])
      );
    }],
    ["extra: PRS-021: a declared version of another major version that also fails the schema is one fault", () => {
      const location = "$['catalog']['metadata']['oscal-version']";
      const out = parseInputFaults(withVersion("2.0.0 "), 1, branches, nistBranches, new Map([["PRS-026", ["D-901"]]]));
      return (JSON.stringify(out.faults) === JSON.stringify([location]) && out.departures?.length === 0 && out.failures.length === 0) || JSON.stringify(out);
    }],
    ["extra: PRS-013: an input with two root keys fails only a case with expected-max-failures", () => {
      const two = { ...catalogOf({}), profile: {} };
      const withMax = parseInputFaults(two, 1, branches, nistBranches, new Map());
      const without = parseInputFaults(two, undefined, branches, nistBranches, new Map());
      return (withMax.failures.length === 1 && withMax.failures[0].includes("two or more root keys") && without.failures.length === 0 && without.departures === undefined) || JSON.stringify([withMax, without]);
    }],
    ...resolutionSelfTests(),
    ...registerSelfTests(),
  ];
  let failed = 0;
  for (const [name, fn] of cases) {
    let out: boolean | string;
    try {
      out = fn();
    } catch (error) {
      out = `threw ${(error as Error).stack}`;
    }
    if (out !== true) failed++;
    console.log(`${out === true ? "PASS" : "FAIL"}  ${name}${out === true || out === false ? "" : `\n      ${out}`}`);
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "check-corpus.ts") {
  process.exit(process.argv.includes("--self-test") ? selfTest() : main(process.argv.includes("--write")));
}
