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
 * The large document of STO-075: a catalog of a chosen size with a known list of planted failures. It checks that the
 * shipped evaluators stay near linear in the size of a document (task 1.2 of ship-verified-constraint-evaluator). No
 * large file is stored in the repository. This script builds the document on demand.
 *
 *   npm run evaluator:document:self-test                           run the self-test
 *   tsx scripts/evaluator-large-document.ts --bytes N --out FILE   write a document of at least N bytes (default 10 MB)
 *                                                                   to FILE, and the planted failures to FILE.failures.json
 *
 * The document repeats one group of the shape of corpus/<release>/documents/valid/catalog.json: a group with props, and
 * controls with props, parts and nested controls, three levels deep. A repeated group changes only its identifiers, so
 * the output is the same for the same size. The planted failures are of seven kinds:
 *
 * 1. Props and parts with a name that the manifest does not list. Each planted node fails the `allowed-values` entries
 *    that apply to it.
 * 2. Locations of the metadata that have none of `title`, `address`, `email-addresses` and `telephone-numbers`. Each
 *    planted location fails the `has-cardinality` entry LOCATION_ENTRY. The other locations have a title.
 *
 * 3. Props of the metadata that repeat the `name` and the `value` of an earlier prop of the metadata. Each planted prop
 *    fails the `is-unique` entry PROP_ENTRY. The names are listed by the manifest, so no planted prop fails an
 *    `allowed-values` entry.
 * 4. A control in every third group, from the second group, that repeats the `id` of the first control of the group
 *    before it. Each planted control fails the `index` entries CONTROL_ENTRIES.
 * 5. A back matter with one resource for each group, and a link with the `rel` `reference` and an `href` that names a
 *    resource, in the first control of each group. In every fourth group, from the second group, the third control has
 *    a link that names no resource. Each planted link fails the `index-has-key` entry LINK_ENTRY.
 * 6. The first reference link of each group has a `media-type` member. Its `href` starts with `#`, so it is a target node
 *    of the `expect` entry EXPECT_ENTRY, and the test of that entry selects no node of it. Each such link fails
 *    EXPECT_ENTRY. No other link has a `media-type` member.
 * 7. Each resource of the back matter has one `rlinks` item with one hash of the algorithm `SHA-256`. The value has 64
 *    hexadecimal digits. In every fourth group, from the third group, the value has 63 digits. Each such hash fails
 *    the `matches` entry MATCHES_ENTRY.
 *
 * The second control of each group has a link with the `rel` `reference` and an `href` with a scheme. The `matches`
 * entry of the `uri` datatype tests this value and gives no failure. Thus the document makes the evaluator test the
 * URI pattern one time for each group.
 *
 * The list names the identifier of each entry and the RFC 9535 Normalized Path of the node. The metadata holds
 * LOCATIONS_PER_GROUP locations and PROPS_PER_GROUP props for each group, so that the number of context nodes of the
 * `has-cardinality` entry and the number of target nodes of the `is-unique` entry grow with the size of the document. The
 * index of the control identifiers and the index of the back matter resources hold one member for each group or
 * control, so they grow with the size too.
 */
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { evaluateManifest } from "./constraints-manifest.js";
import type { Entry } from "./constraints-lib.js";

export interface PlantedFailure {
  id: string;
  location: string;
}

export interface LargeDocument {
  document: unknown;
  /** The failures that the document holds, in the order of the document. */
  failures: PlantedFailure[];
  /** The size of the compact JSON text of the document. */
  bytes: number;
}

export const DEFAULT_BYTES = 10 * 1024 * 1024;

const PROSE =
  "Allocation of information security responsibilities should be done in accordance with the information security policies. " +
  "Responsibilities for the protection of individual assets and for carrying out specific information security processes should be identified.";

/** The `has-cardinality` entry that each planted location fails. */
export const LOCATION_ENTRY = "oscal-metadata-location-title-address-email-address-telephone-cardinality";

/** The `is-unique` entry that each planted prop of the metadata fails. */
export const PROP_ENTRY = "oscal-unique-metadata-property";
/** The `index` entries that each planted control fails: the two indexes that hold the identifiers of the controls. */
export const CONTROL_ENTRIES = ["oscal-catalog-controls", "oscal-catalog-groups-controls-parts"] as const;
/** The `index-has-key` entry that each planted link fails. */
export const LINK_ENTRY = "oscal-metadata-link-reference-index-back-matter-resource";
/** The `expect` entry that the first reference link of each group fails. */
export const EXPECT_ENTRY = "oscal-metadata-link-uri-reference-no-media-type";
/** The `matches` entry that each planted hash of a back matter resource fails. */
export const MATCHES_ENTRY = "oscal-check-hash-length-SHA2-3-256";
/** A uuid of the back matter resource of the group `g`, and a uuid that no resource has. */
const resourceUuid = (g: number) => `10000000-0000-4000-8000-${g.toString(16).padStart(12, "0")}`;
const missingUuid = (g: number) => `20000000-0000-4000-8000-${g.toString(16).padStart(12, "0")}`;
/** The number of props that the metadata gets for each group: two props with one key each, and a repeat of the first. */
const PROPS_PER_GROUP = 3;
/** The number of locations that the metadata gets for each group. Every fifth location is planted. */
const LOCATIONS_PER_GROUP = 3;
const PLANTED_LOCATION_REMAINDER = 3;

/** The failing entries of a node with a name that the manifest does not list, for each kind of planted node. */
const FAILING = {
  controlProp: ["oscal-control-prop-name", "oscal-metadata-prop-name-values"],
  groupProp: ["oscal-group-prop-name", "oscal-metadata-prop-name-values"],
} as const;

/** One control, with `depth` levels of nested controls below it. */
function control(id: string, depth: number, path: string, plantProp: boolean, failures: PlantedFailure[]): unknown {
  const props = [{ name: plantProp ? "planted-prop" : "label", value: id }];
  if (plantProp) for (const entry of FAILING.controlProp) failures.push({ id: entry, location: `${path}['props'][0]['name']` });
  const out: Record<string, unknown> = {
    id,
    title: `Control ${id}`,
    params: [{ id: `${id}-prm1`, label: "a duration" }],
    props,
    parts: [
      { id: `${id}_ov`, name: "overview", prose: PROSE },
      { id: `${id}_stm`, name: "statement", prose: `${PROSE} {{ insert: param, ${id}-prm1 }}` },
      {
        id: `${id}_gdn`,
        name: "guidance",
        parts: [
          { id: `${id}_gdn.1`, name: "assessment-objective", prose: PROSE },
          { id: `${id}_gdn.2`, name: "assessment-objective", prose: PROSE },
        ],
      },
    ],
  };
  if (depth > 0) {
    // Two children at the first level and one below it. The first child of each second-level control carries the plant.
    const count = depth === 2 ? 2 : 1;
    out.controls = Array.from({ length: count }, (_, i) =>
      control(`${id}.${i + 1}`, depth - 1, `${path}['controls'][${i}]`, false, failures),
    );
  }
  return out;
}

/**
 * The planted failures of the `index`, `index-has-key` and `expect` kinds for the control `c` of the group `g`.
 * The first control of the groups 1, 4, 7 and so on repeats the `id` of the first control of the group before it. The
 * first control of each group links to the resource of its group, and the link has a `media-type` member. In the groups
 * 1, 5, 9 and so on, the third control links to a uuid that no resource has. The second control of each group has a
 * reference link whose `href` has a scheme. This link gives no failure.
 */
function plantIndex(tree: Record<string, unknown>, g: number, c: number, here: string, failures: PlantedFailure[]): void {
  if (c === 0 && g % 3 === 1) {
    tree.id = `g${g - 1}.c0`;
    for (const entry of CONTROL_ENTRIES) failures.push({ id: entry, location: here });
  }
  if (c === 0) {
    tree.links = [{ href: `#${resourceUuid(g)}`, rel: "reference", "media-type": "application/json" }];
    failures.push({ id: EXPECT_ENTRY, location: `${here}['links'][0]` });
  }
  if (c === 1) tree.links = [{ href: `https://example.com/reference/${g}`, rel: "reference" }];
  if (c === 2 && g % 4 === 1) {
    tree.links = [{ href: `#${missingUuid(g)}`, rel: "reference" }];
    failures.push({ id: LINK_ENTRY, location: `${here}['links'][0]` });
  }
}

/** The group `g`. Every fifth group plants a prop in a nested control. Every seventh group plants a prop in the group. */
function group(g: number, path: string, failures: PlantedFailure[]): unknown {
  const plantGroup = g % 7 === 3;
  const plantControl = g % 5 === 2;
  if (plantGroup) for (const entry of FAILING.groupProp) failures.push({ id: entry, location: `${path}['props'][0]['name']` });
  const controls = [0, 1, 2].map((c) => {
    const here = `${path}['controls'][${c}]`;
    // The planted prop sits in the second control, in its first child, so that the failure is in a nested control.
    const plant = plantControl && c === 1;
    const id = `g${g}.c${c}`;
    const tree = control(id, 2, here, false, failures) as { controls: Array<Record<string, unknown>> } & Record<string, unknown>;
    if (plant) {
      const child = tree.controls[0] as { props: Array<{ name: string }> };
      child.props[0].name = "planted-prop";
      for (const entry of FAILING.controlProp) failures.push({ id: entry, location: `${here}['controls'][0]['props'][0]['name']` });
    }
    plantIndex(tree, g, c, here, failures);
    return tree;
  });
  return {
    id: `g${g}`,
    title: `Group ${g}`,
    props: [{ name: plantGroup ? "planted-prop" : "label", value: String(g) }],
    controls,
  };
}

/** The location `n` of the metadata. A planted location has a `uuid` only, and so holds no target node of LOCATION_ENTRY. */
function location(n: number, failures: PlantedFailure[]): unknown {
  const uuid = `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
  if (n % 5 === PLANTED_LOCATION_REMAINDER) {
    failures.push({ id: LOCATION_ENTRY, location: `$['catalog']['metadata']['locations'][${n}]` });
    return { uuid };
  }
  return { uuid, title: `Location ${n}` };
}

/**
 * The props of the metadata for the group `g`. The third prop repeats the name and the value of the first prop, and
 * so fails PROP_ENTRY. The name `resolution-tool` is listed for the props of the metadata of a catalog.
 */
function metadataProps(g: number, failures: PlantedFailure[]): unknown[] {
  const first = { name: "resolution-tool", value: `tool-${g}-a` };
  const second = { name: "resolution-tool", value: `tool-${g}-b` };
  failures.push({ id: PROP_ENTRY, location: `$['catalog']['metadata']['props'][${g * PROPS_PER_GROUP + 2}]` });
  return [first, second, { ...first }];
}
/**
 * The resource `g` of the back matter. Its hash has 64 hexadecimal digits. In the groups 2, 6, 10 and so on, the hash
 * has 63 digits, and so fails MATCHES_ENTRY.
 */
function resource(g: number, failures: PlantedFailure[]): unknown {
  const planted = g % 4 === 2;
  const value = g.toString(16).padStart(planted ? 63 : 64, "0");
  if (planted) failures.push({ id: MATCHES_ENTRY, location: `$['catalog']['back-matter']['resources'][${g}]['rlinks'][0]['hashes'][0]['value']` });
  return { uuid: resourceUuid(g), title: `Resource ${g}`, rlinks: [{ href: `https://example.com/resource/${g}`, hashes: [{ algorithm: "SHA-256", value }] }] };
}

/**
 * The document with `groups` groups, and its planted failures. The failures follow the order of the document: the
 * locations of the metadata, then its props, then the groups in their order, then the resources of the back matter.
 */
export function build(groups: number): { document: unknown; failures: PlantedFailure[] } {
  const failures: PlantedFailure[] = [];
  const locations = Array.from({ length: groups * LOCATIONS_PER_GROUP }, (_, n) => location(n, failures));
  const props = Array.from({ length: groups }, (_, g) => metadataProps(g, failures)).flat();
  const list = Array.from({ length: groups }, (_, g) => {
    // Failures of one group come in the order of the group, group prop first, then controls. Keep that order.
    const own: PlantedFailure[] = [];
    const node = group(g, `$['catalog']['groups'][${g}]`, own);
    failures.push(...own);
    return node;
  });
  const resources = Array.from({ length: groups }, (_, g) => resource(g, failures));
  return {
    document: {
      catalog: {
        uuid: "04c02d87-5c63-4dc3-a935-1cd66ff38c92",
        metadata: {
          title: "Large catalog for the evaluator time check",
          "last-modified": "2026-05-12T09:16:10.00000-00:00",
          version: "1.0.0",
          "oscal-version": "1.2.3",
          locations,
          props,
        },
        groups: list,
        "back-matter": { resources },
      },
    },
    failures,
  };
}

/** A document of at least `bytes` bytes of compact JSON. It grows by whole groups. */
export function largeDocument(bytes: number = DEFAULT_BYTES): LargeDocument {
  const unit = JSON.stringify(build(1).document).length - JSON.stringify(build(0).document).length;
  let groups = Math.max(1, Math.ceil(bytes / unit));
  for (;;) {
    const built = build(groups);
    const size = JSON.stringify(built.document).length;
    if (size >= bytes) return { ...built, bytes: size };
    groups += Math.max(1, Math.ceil((bytes - size) / unit));
  }
}

const key = (f: PlantedFailure) => `${f.id}\t${f.location}`;
const sameFailures = (a: PlantedFailure[], b: PlantedFailure[]) => {
  const x = a.map(key).sort();
  const y = b.map(key).sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

function selfTest(): number {
  const release = fs.readFileSync("VERSION", "utf8").trim().split("+oscal.")[1];
  const entries = (JSON.parse(fs.readFileSync(`manifest/${release}/constraints.json`, "utf8")) as { entries: Entry[] }).entries;
  let failed = 0;
  const check = (name: string, ok: boolean, detail = "") => {
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${detail}`}`);
  };

  // The size is at least the size that the parameter gives.
  const small = largeDocument(300_000);
  check("the document is at least the requested size", small.bytes >= 300_000 && small.bytes < 340_000, String(small.bytes));
  const sizeOf = largeDocument(1_000_000).bytes;
  check("a larger request gives a larger document", sizeOf >= 1_000_000 && sizeOf > small.bytes, String(sizeOf));
  const tenMb = largeDocument();
  check("the default size is at least 10 MB", tenMb.bytes >= 10 * 1024 * 1024, String(tenMb.bytes));

  // The output is the same on each run.
  const again = largeDocument(300_000);
  check(
    "the output is deterministic",
    JSON.stringify(small.document) === JSON.stringify(again.document) && JSON.stringify(small.failures) === JSON.stringify(again.failures),
  );

  // The nesting reaches three levels of controls, and the document holds planted failures of both kinds.
  const text = JSON.stringify(small.document);
  check("the document nests controls three levels deep", text.includes("\"id\":\"g0.c0.1.1\""));
  check(
    "the document plants both kinds of failure",
    small.failures.some((f) => f.id === "oscal-group-prop-name") && small.failures.some((f) => f.id === "oscal-control-prop-name"),
  );
  const locationFailures = small.failures.filter((f) => f.id === LOCATION_ENTRY).length;
  check(
    "the document plants a has-cardinality failure, and the locations grow with its size",
    locationFailures > 0 && largeDocument(1_000_000).failures.filter((f) => f.id === LOCATION_ENTRY).length > locationFailures,
    String(locationFailures),
  );

  const propFailures = small.failures.filter((f) => f.id === PROP_ENTRY).length;
  check(
    "the document plants an is-unique failure, and the props grow with its size",
    propFailures > 0 && largeDocument(1_000_000).failures.filter((f) => f.id === PROP_ENTRY).length > propFailures,
    String(propFailures),
  );
  const controlFailures = small.failures.filter((f) => f.id === CONTROL_ENTRIES[0]).length;
  check(
    "the document plants an index failure for both entries, and the controls grow with its size",
    controlFailures > 0 &&
      small.failures.filter((f) => f.id === CONTROL_ENTRIES[1]).length === controlFailures &&
      largeDocument(1_000_000).failures.filter((f) => f.id === CONTROL_ENTRIES[0]).length > controlFailures,
    String(controlFailures),
  );
  const linkFailures = small.failures.filter((f) => f.id === LINK_ENTRY).length;
  check(
    "the document plants an index-has-key failure, and the links grow with its size",
    linkFailures > 0 && largeDocument(1_000_000).failures.filter((f) => f.id === LINK_ENTRY).length > linkFailures,
    String(linkFailures),
  );
  const expectFailures = small.failures.filter((f) => f.id === EXPECT_ENTRY).length;
  check(
    "the document plants an expect failure, and the links grow with its size",
    expectFailures > 0 && largeDocument(1_000_000).failures.filter((f) => f.id === EXPECT_ENTRY).length > expectFailures,
    String(expectFailures),
  );
  const matchesFailures = small.failures.filter((f) => f.id === MATCHES_ENTRY).length;
  check(
    "the document plants a matches failure, and the hashes grow with its size",
    matchesFailures > 0 && largeDocument(1_000_000).failures.filter((f) => f.id === MATCHES_ENTRY).length > matchesFailures,
    String(matchesFailures),
  );
  check(
    "the second control of each group has a reference link with a scheme",
    text.includes("\"href\":\"https://example.com/reference/0\",\"rel\":\"reference\""),
  );
  // The manifest evaluator in TypeScript reports exactly the planted failures.
  for (const bytes of [60_000, 300_000]) {
    const doc = largeDocument(bytes);
    const reported = evaluateManifest(entries, doc.document, { document: true }).map((f) => ({ id: f.id ?? "<null-id>", location: f.location }));
    check(
      `the manifest evaluator reports exactly the planted failures (${bytes} bytes)`,
      doc.failures.length > 0 && sameFailures(reported, doc.failures),
      `planted ${doc.failures.length}, reported ${reported.length}`,
    );
  }
  return failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes("--self-test")) {
    process.exit(selfTest());
  } else {
    const arg = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
    const out = arg("--out");
    if (!out) {
      console.error("usage: tsx scripts/evaluator-large-document.ts [--bytes N] --out FILE");
      process.exit(2);
    }
    const bytes = arg("--bytes") === undefined ? DEFAULT_BYTES : Number(arg("--bytes"));
    if (!Number.isSafeInteger(bytes) || bytes <= 0) {
      console.error("--bytes is not a positive integer");
      process.exit(2);
    }
    const doc = largeDocument(bytes);
    fs.writeFileSync(out, JSON.stringify(doc.document));
    fs.writeFileSync(`${out}.failures.json`, JSON.stringify(doc.failures));
    console.log(`${out}: ${doc.bytes} bytes, ${doc.failures.length} planted failures`);
  }
}
