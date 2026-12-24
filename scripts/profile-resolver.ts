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
 * The reference profile resolver of the store (profile-resolution capability, PRR-001 to PRR-052; design.md of the
 * add-profile-resolution change, D6). The corpus checker uses it to prove each `resolve-profile` case without a
 * binding. The contract does not require a binding to resolve a profile this way, and the archive does not ship this
 * file.
 *
 * `resolveProfile` takes the parsed profile, the base URI or `undefined`, the resolver table, the timestamp, and the
 * YAML flag. It runs the NIST phases in order: import, merge, modify, then back-matter, metadata, and pruning. It
 * writes no file and reads no clock. `read` gives the bytes of a corpus file for an entry of the resolver table.
 *
 * Choices of this reference that the spec leaves open:
 *
 * 1. The resolver table is the one of `reference-resolver.ts` (REF-001, REF-010). The reference uses that resolver for
 *    each import, so the request URIs of a resolution are the URIs that it gives to the resolver, in order.
 * 2. The result is a `catalog` JSON value, or an error category of ERR-001 with the resolution-error category.
 * 3. The result, and the catalog of each imported profile, must conform to the schema. A duplicate identifier does not
 *    make a catalog invalid, so each can fail the constraint manifest (PRR-002).
 *
 *   npm run profile-resolver:self-test     run the self-test
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { Ajv } from "ajv";

import { canonicalize } from "./canonical-json.js";
import { addDatatypeFormats, correctDatePatterns, xsdRegExp } from "./datatype-rules.js";
import { compareNames } from "./location-order.js";
import { majorNumber } from "./oscal-version.js";
import { isUri, resolveReference, type Category, type Resolution, type ResolverTable } from "./reference-resolver.js";

const RELEASE = fs.readFileSync("VERSION", "utf8").trim().split("+oscal.")[1];
const CORPUS = `corpus/${RELEASE}`;
const ACTIVE_MAJOR = majorNumber(RELEASE);
const OSCAL_NS = "http://csrc.nist.gov/ns/oscal";
const RESOLVED_CATALOG_NAMESPACE = "97163b2a-fc30-5474-beff-01068438979c";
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

/** PRR-041: true when `text` has a major number that differs from the active release. */
const hasOtherMajor = (text: string | undefined): boolean => {
  const major = text === undefined ? undefined : majorNumber(text);
  return major !== undefined && major !== ACTIVE_MAJOR;
};

export type ProfileCategory = Category | "resolution-error";

export type ProfileResolution =
  | { kind: "catalog"; catalog: unknown; json: string; requests: string[] }
  | { kind: "error"; category: ProfileCategory; message: string; requests: string[] };

type Obj = Record<string, unknown>;

const isObj = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const asObj = (value: unknown): Obj | undefined => (isObj(value) ? value : undefined);
const list = <T = unknown>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
const str = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);
const clone = <T>(value: T): T => structuredClone(value);

function fail<T>(category: ProfileCategory, message: string): Outcome<T> {
  return { ok: false, category, message };
}

interface Failure {
  ok: false;
  category: ProfileCategory;
  message: string;
}
interface Success<T> {
  ok: true;
  value: T;
}
type Outcome<T> = Success<T> | Failure;

interface Context {
  table: ResolverTable;
  timestamp: string;
  yaml: boolean;
  read: (input: string) => Uint8Array;
  requests: string[];
}

interface ChainEntry {
  uuid: string | undefined;
  uris: Set<string>;
}

/** One loose param of an imported catalog, with the group that holds it, when it has one. */
interface PoolParam {
  param: Obj;
  group: Obj | undefined;
  importIndex: number;
}

interface Imported {
  catalog: Obj;
  selection: Selection;
  loose: PoolParam[];
  groups: Obj[];
  /** The `oscal-version` of the imported document, and of each document in its profile chain. */
  versions: string[];
}

interface Merged {
  body: Obj;
  /** Params that a custom group puts in the result. The custom section references them, so they are roots (PRR-046). */
  customParams: Set<Obj>;
  /** Params that modify adds or targets. The modify section references them, so they are roots (PRR-046). */
  modifyParams: Set<Obj>;
}

// ---------------------------------------------------------------------------------------------------------------
// Small helpers

/** A glob over the whole identifier: `*` is zero or more characters, `?` is one character, and each other character is literal. */
function glob(pattern: string, id: string): boolean {
  let source = "^";
  for (const char of Array.from(pattern)) {
    if (char === "*") source += "[\\s\\S]*";
    else if (char === "?") source += "[\\s\\S]";
    else source += char.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
  }
  return new RegExp(`${source}$`, "u").test(id);
}

function descendants(control: Obj): Obj[] {
  const out: Obj[] = [];
  for (const child of list<Obj>(control.controls)) {
    out.push(child, ...descendants(child));
  }
  return out;
}

function keepAlways(object: Obj): boolean {
  return list<Obj>(object.props).some((prop) => prop.name === "keep" && prop.value === "always");
}

function collectGroups(catalog: Obj): Obj[] {
  const out: Obj[] = [];
  const walk = (group: Obj) => {
    out.push(group);
    for (const child of list<Obj>(group.groups)) walk(child);
  };
  for (const group of list<Obj>(catalog.groups)) walk(group);
  return out;
}

function collectLoose(catalog: Obj, importIndex: number): PoolParam[] {
  const out: PoolParam[] = [];
  for (const param of list<Obj>(catalog.params)) out.push({ param, group: undefined, importIndex });
  const walk = (group: Obj) => {
    for (const param of list<Obj>(group.params)) out.push({ param, group, importIndex });
    for (const child of list<Obj>(group.groups)) walk(child);
  };
  for (const group of list<Obj>(catalog.groups)) walk(group);
  return out;
}

/** The selection of one import (PRR-005 to PRR-011). */
class Selection {
  readonly included = new Set<Obj>();
  readonly excluded = new Set<Obj>();
  readonly parentControl = new Map<Obj, Obj | undefined>();
  readonly groups: Obj[] = [];
  private readonly controls: Obj[] = [];

  constructor(readonly catalog: Obj, node: Obj) {
    const walkControl = (control: Obj, parent: Obj | undefined) => {
      this.parentControl.set(control, parent);
      this.controls.push(control);
      for (const child of list<Obj>(control.controls)) walkControl(child, control);
    };
    const walkGroup = (group: Obj) => {
      this.groups.push(group);
      for (const control of list<Obj>(group.controls)) walkControl(control, undefined);
      for (const child of list<Obj>(group.groups)) walkGroup(child);
    };
    for (const control of list<Obj>(catalog.controls)) walkControl(control, undefined);
    for (const group of list<Obj>(catalog.groups)) walkGroup(group);

    const included = new Set<Obj>();
    if (node["include-all"] !== undefined) for (const control of this.controls) included.add(control);
    for (const selector of list<Obj>(node["include-controls"])) for (const control of this.select(selector)) included.add(control);
    const excluded = new Set<Obj>();
    for (const selector of list<Obj>(node["exclude-controls"])) for (const control of this.select(selector)) excluded.add(control);
    for (const control of excluded) this.excluded.add(control);
    for (const control of included) if (!excluded.has(control)) this.included.add(control);
    // PRR-010: the inclusion of a control includes each ancestor control, unless an exclusion names it.
    // oxlint-disable-next-line no-useless-spread -- the loop adds to this.included, so it iterates over a copy
    for (const control of [...this.included]) {
      let parent = this.parentControl.get(control);
      while (parent !== undefined) {
        if (!excluded.has(parent)) this.included.add(parent);
        parent = this.parentControl.get(parent);
      }
    }
  }

  /** The controls of one `with-ids`/`matching` selector, and their descendants when `with-child-controls` is `yes`. */
  private select(selector: Obj): Obj[] {
    const ids = new Set(list<string>(selector["with-ids"]).filter((id) => typeof id === "string"));
    const patterns = list<Obj>(selector.matching)
      .map((entry) => str(entry.pattern))
      .filter((pattern): pattern is string => pattern !== undefined);
    const base = this.controls.filter((control) => {
      const id = str(control.id);
      return id !== undefined && (ids.has(id) || patterns.some((pattern) => glob(pattern, id)));
    });
    if (selector["with-child-controls"] !== "yes") return base;
    const out = new Set(base);
    for (const control of base) for (const descendant of descendants(control)) out.add(descendant);
    return [...out];
  }

  /** The controls that an `insert-controls` selector names, from the included controls only (PRR-016). */
  selectIncluded(selector: Obj): Obj[] {
    return this.select(selector).filter((control) => this.included.has(control));
  }

  /** PRR-005, PRR-014, PRR-032: the group holds an included control, at any depth. */
  groupIncluded(group: Obj): boolean {
    for (const control of list<Obj>(group.controls)) {
      if (this.included.has(control)) return true;
      for (const descendant of descendants(control)) if (this.included.has(descendant)) return true;
    }
    for (const child of list<Obj>(group.groups)) if (this.groupIncluded(child)) return true;
    return false;
  }

  /** The depth-first position of each control, for the `keep` order of `insert-controls`. */
  orderIndex(): Map<Obj, number> {
    return new Map(this.controls.map((control, index) => [control, index]));
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Import phase

function resolveImport(
  node: Obj,
  index: number,
  profile: Obj,
  base: string | undefined,
  ctx: Context,
  chain: ChainEntry[],
): Outcome<Imported> {
  if (str(node.href) === undefined) return fail("reference-error", "the import has no href");
  const resolution: Resolution = resolveReference(
    { profile },
    `$['profile']['imports'][${index}]['href']`,
    base,
    ctx.table,
    ctx.yaml,
    ctx.read,
  );
  // PRR-042: a tracked URI reports a resolution error, and the operation does not call the resolver. The URI comes from
  // the `href`, or from an `rlink` for a `#` reference. The reference resolver reads a fixed table, so to drop its
  // request and its result is the same as no call.
  const tracked = resolution.requests.find((uri) => chain.some((entry) => entry.uris.has(uri)));
  if (tracked !== undefined) return fail("resolution-error", `the import URI ${tracked} is on the profile chain`);
  ctx.requests.push(...resolution.requests);
  if (resolution.kind === "error") {
    // PRR-041: a target of another major version is a resolution error, also when its parse fails. The version property
    // of PRS-027 gives the declared version. A value with no major number is not another major version.
    if (resolution.category === "parse-error" && hasOtherMajor(resolution.version))
      return fail("resolution-error", `the target has the oscal-version ${JSON.stringify(resolution.version)}, and its major number differs from the active release`);
    return fail(resolution.category, resolution.message);
  }
  if (resolution.kind !== "import") return fail("reference-error", "the import did not give a document");
  const target = resolution.target;
  const rootKey = isObj(target) ? Object.keys(target).find((key) => DOCUMENT_TYPES.includes(key)) : undefined;
  const body = rootKey === undefined ? undefined : asObj((target as Obj)[rootKey]);
  if (rootKey === undefined || body === undefined) return fail("parse-error", "the target has no OSCAL document");

  if (rootKey === "catalog") {
    const version = str(asObj(body.metadata)?.["oscal-version"]);
    return {
      ok: true,
      value: {
        catalog: body,
        selection: new Selection(body, node),
        loose: collectLoose(body, index),
        groups: collectGroups(body),
        versions: version === undefined ? [] : [version],
      },
    };
  }
  if (rootKey !== "profile") return fail("document-type-mismatch", `the target is a ${rootKey}`);

  const targetUuid = str(body.uuid);
  // PRR-040: the uuid or the retrieval URI of a target profile is already on the chain.
  if (targetUuid !== undefined && chain.some((entry) => entry.uuid === targetUuid)) {
    return fail("resolution-error", `the profile ${targetUuid} is already on the import chain`);
  }
  const targetBase = resolution.baseUri === null ? undefined : resolution.baseUri.replace(/#.*$/s, "");
  // A `base64` target has no request and no retrieval URI. Its base URI is that of the importing profile (REF-010),
  // which the chain already tracks.
  const requestUri = resolution.requests.at(-1);
  const retrieval = requestUri === undefined ? undefined : targetBase;
  if (retrieval !== undefined && chain.some((entry) => entry.uris.has(retrieval))) {
    return fail("resolution-error", `the retrieval URI ${retrieval} is on the import chain`);
  }
  const entry: ChainEntry = { uuid: targetUuid, uris: new Set<string>() };
  if (requestUri !== undefined) entry.uris.add(requestUri);
  if (retrieval !== undefined) entry.uris.add(retrieval);
  chain.push(entry);
  const child = resolveProfileBody(body, targetBase, ctx, chain);
  chain.pop();
  if (!child.ok) return child;
  const checked = assemble(child.value.body);
  if (!checked.ok) return checked;
  const version = str(asObj(body.metadata)?.["oscal-version"]);
  return {
    ok: true,
    value: {
      catalog: child.value.body,
      selection: new Selection(child.value.body, node),
      loose: collectLoose(child.value.body, index),
      groups: collectGroups(child.value.body),
      versions: [...(version === undefined ? [] : [version]), ...child.value.versions],
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Merge phase

/** PRR-013: the flat list of the included controls of one container. An excluded parent leaves its included children in the container. */
function emitFlatControls(controls: Obj[], selection: Selection, out: Obj[]): void {
  for (const control of controls) {
    if (selection.included.has(control)) {
      const copy = clone(control);
      delete copy.controls;
      const children: Obj[] = [];
      emitFlatControls(list<Obj>(control.controls), selection, children);
      if (children.length) copy.controls = children;
      out.push(copy);
    } else {
      emitFlatControls(list<Obj>(control.controls), selection, out);
    }
  }
}

function emitFlatFromGroup(group: Obj, selection: Selection, out: Obj[]): void {
  emitFlatControls(list<Obj>(group.controls), selection, out);
  for (const child of list<Obj>(group.groups)) emitFlatFromGroup(child, selection, out);
}

/** PRR-014: the included controls of one container of an `as-is` result. An included child of an excluded parent moves up. */
function emitAsIsControls(controls: Obj[], selection: Selection, out: Obj[]): void {
  for (const control of controls) {
    if (selection.included.has(control)) {
      const copy = clone(control);
      delete copy.controls;
      const children: Obj[] = [];
      emitAsIsControls(list<Obj>(control.controls), selection, children);
      if (children.length) copy.controls = children;
      out.push(copy);
    } else {
      emitAsIsControls(list<Obj>(control.controls), selection, out);
    }
  }
}

function buildAsIsGroup(group: Obj, imported: Imported, held: Set<PoolParam>): Obj | undefined {
  const { selection } = imported;
  const groups: Obj[] = [];
  for (const child of list<Obj>(group.groups)) {
    const built = buildAsIsGroup(child, imported, held);
    if (built !== undefined) groups.push(built);
  }
  // PRR-014: a child group that appears, also one with only `keep` `always`, makes its parent appear.
  if (!groups.length && !selection.groupIncluded(group) && !keepAlways(group)) return undefined;
  for (const entry of imported.loose) if (entry.group === group) held.add(entry);
  const copy = clone(group);
  delete copy.controls;
  delete copy.groups;
  const controls: Obj[] = [];
  emitAsIsControls(list<Obj>(group.controls), selection, controls);
  if (controls.length) copy.controls = controls;
  else delete copy.controls;
  if (groups.length) copy.groups = groups;
  else delete copy.groups;
  return copy;
}

/** PRR-033: the order of two controls by the code points of their `id` values. */
function compareIds(a: Obj, b: Obj): number {
  return compareNames(str(a.id) ?? "", str(b.id) ?? "");
}

/** PRR-016, PRR-033, PRR-047: the controls of one `insert-controls`, at one location of a custom result. */
function runInsertControls(node: Obj, imported: Imported[]): Obj[] {
  const order = str(node.order) ?? "keep";
  const byId = order === "descending" ? (a: Obj, b: Obj) => compareIds(b, a) : compareIds;
  const out: Obj[] = [];
  for (const item of imported) {
    const { selection } = item;
    const selected = new Set<Obj>();
    if (node["include-all"] !== undefined) for (const control of selection.included) selected.add(control);
    for (const selector of list<Obj>(node["include-controls"])) for (const control of selection.selectIncluded(selector)) selected.add(control);
    for (const selector of list<Obj>(node["exclude-controls"])) for (const control of selection.selectIncluded(selector)) selected.delete(control);
    if (selected.size === 0) continue;
    const index = selection.orderIndex();
    const nearestSelectedAncestor = (control: Obj): Obj | undefined => {
      let parent = selection.parentControl.get(control);
      while (parent !== undefined) {
        if (selected.has(parent)) return parent;
        parent = selection.parentControl.get(parent);
      }
      return undefined;
    };
    // PRR-033: `selected` holds the controls in the order that the selectors added them. Sort into `keep` order first,
    // so that the stable sort by `id` leaves controls with equal `id` values in that order.
    const sort = (controls: Obj[]): Obj[] => {
      controls.sort((a, b) => (index.get(a) ?? 0) - (index.get(b) ?? 0));
      return order === "keep" ? controls : controls.sort(byId);
    };
    const build = (control: Obj): Obj => {
      const copy = clone(control);
      delete copy.controls;
      const children = sort([...selected].filter((candidate) => nearestSelectedAncestor(candidate) === control));
      if (children.length) copy.controls = children.map(build);
      return copy;
    };
    const top = sort([...selected].filter((control) => nearestSelectedAncestor(control) === undefined));
    out.push(...top.map(build));
  }
  // PRR-033: `keep` is the order of the imports. The other orders sort the controls of all imports together.
  return order === "keep" ? out : out.sort(byId);
}

/**
 * Builds one custom group of the result from its declaration (PRR-015, PRR-032).
 *
 * When the `id` of the declaration equals the `id` of included groups, the members of each such group are copied
 * into the group in turn, in import order and then in the order of `item.groups`. The last copied `title` and
 * `class` win, and the copied array items follow those of the declaration. Each copied group holds its loose params
 * in `held`. Each param of the built group joins `customParams`.
 */
function buildCustomGroup(
  declaration: Obj,
  imported: Imported[],
  held: Set<PoolParam>,
  customParams: Set<Obj>,
): Obj {
  const copy = clone(declaration);
  delete copy.groups;
  delete copy["insert-controls"];
  const id = str(declaration.id);
  if (id !== undefined) {
    for (const item of imported) {
      for (const sourceGroup of item.groups) {
        if (str(sourceGroup.id) !== id || !item.selection.groupIncluded(sourceGroup)) continue;
        // PRR-032: a copied group gives its title and class to the custom group, and its array items follow the
        // items so far.
        if (sourceGroup.title !== undefined) copy.title = clone(sourceGroup.title);
        if (sourceGroup.class !== undefined) copy.class = clone(sourceGroup.class);
        for (const key of ["params", "props", "links", "parts"]) {
          const own = list<Obj>(copy[key]);
          const theirs = clone(list<Obj>(sourceGroup[key]));
          if (theirs.length) copy[key] = [...own, ...theirs];
        }
        for (const entry of item.loose) if (entry.group === sourceGroup) held.add(entry);
      }
    }
  }
  for (const param of list<Obj>(copy.params)) customParams.add(param);
  const groups: Obj[] = [];
  for (const child of list<Obj>(declaration.groups)) groups.push(buildCustomGroup(child, imported, held, customParams));
  if (groups.length) copy.groups = groups;
  const controls: Obj[] = [];
  for (const node of list<Obj>(declaration["insert-controls"])) controls.push(...runInsertControls(node, imported));
  if (controls.length) copy.controls = controls;
  return copy;
}

function merge(profile: Obj, imported: Imported[]): Merged {
  const held = new Set<PoolParam>();
  const customParams = new Set<Obj>();
  const modifyParams = new Set<Obj>();
  const mergeNode = asObj(profile.merge);
  let controls: Obj[] = [];
  let groups: Obj[] = [];

  if (mergeNode !== undefined && mergeNode.custom !== undefined) {
    // PRR-015 to PRR-017, PRR-032, PRR-033, PRR-047
    const custom = asObj(mergeNode.custom) ?? {};
    for (const declaration of list<Obj>(custom.groups)) groups.push(buildCustomGroup(declaration, imported, held, customParams));
    for (const node of list<Obj>(custom["insert-controls"])) controls.push(...runInsertControls(node, imported));
  } else if (mergeNode?.["as-is"] === true) {
    // PRR-014, PRR-008, PRR-044
    for (const item of imported) {
      emitAsIsControls(list<Obj>(item.catalog.controls), item.selection, controls);
      for (const group of list<Obj>(item.catalog.groups)) {
        const built = buildAsIsGroup(group, item, held);
        if (built !== undefined) groups.push(built);
      }
    }
  } else {
    // PRR-012, PRR-013, PRR-017: no merge, `flat`, or `as-is` false. `combine` has no effect.
    for (const item of imported) {
      emitFlatControls(list<Obj>(item.catalog.controls), item.selection, controls);
      for (const group of list<Obj>(item.catalog.groups)) emitFlatFromGroup(group, item.selection, controls);
    }
  }

  const params: Obj[] = [];
  for (const item of imported) for (const entry of item.loose) if (!held.has(entry)) params.push(clone(entry.param));
  const body: Obj = {};
  if (params.length) body.params = params;
  if (controls.length) body.controls = controls;
  if (groups.length) body.groups = groups;
  return { body, customParams, modifyParams };
}

// ---------------------------------------------------------------------------------------------------------------
// Modify phase

/** PRR-045: the params in document order: the loose params, then the controls, then the groups. */
function paramsInOrder(body: Obj): Obj[] {
  const out: Obj[] = [];
  for (const param of list<Obj>(body.params)) out.push(param);
  const controlParams = (control: Obj) => {
    for (const param of list<Obj>(control.params)) out.push(param);
    for (const child of list<Obj>(control.controls)) controlParams(child);
  };
  for (const control of list<Obj>(body.controls)) controlParams(control);
  const groupParams = (group: Obj) => {
    for (const param of list<Obj>(group.params)) out.push(param);
    for (const control of list<Obj>(group.controls)) controlParams(control);
    for (const child of list<Obj>(group.groups)) groupParams(child);
  };
  for (const group of list<Obj>(body.groups)) groupParams(group);
  return out;
}

function controlsInOrder(body: Obj): Obj[] {
  const out: Obj[] = [];
  const control = (item: Obj) => {
    out.push(item);
    for (const child of list<Obj>(item.controls)) control(child);
  };
  for (const item of list<Obj>(body.controls)) control(item);
  const group = (item: Obj) => {
    for (const child of list<Obj>(item.controls)) control(child);
    for (const nested of list<Obj>(item.groups)) group(nested);
  };
  for (const item of list<Obj>(body.groups)) group(item);
  return out;
}

function setParameter(body: Obj, setting: Obj, modifyParams: Set<Obj>): void {
  const paramId = str(setting["param-id"]);
  if (paramId === undefined) return;
  const target = paramsInOrder(body).find((param) => param.id === paramId);
  // PRR-018: no target is not an error.
  if (target === undefined) return;
  modifyParams.add(target);
  for (const key of ["class", "depends-on", "label", "usage", "values", "select"]) {
    if (setting[key] !== undefined) target[key] = clone(setting[key]);
  }
  // PRR-019, PRR-037: props with a uuid replace, links add, and an emptied array goes.
  const props = list<Obj>(setting.props);
  if (props.length) {
    const uuids = new Set(props.map((prop) => str(prop.uuid)).filter((uuid): uuid is string => uuid !== undefined));
    const kept = list<Obj>(target.props).filter((prop) => {
      const uuid = str(prop.uuid);
      return uuid === undefined || !uuids.has(uuid);
    });
    target.props = [...kept, ...clone(props)];
  }
  for (const [key, plural] of [
    ["links", "links"],
    ["constraints", "constraints"],
    ["guidelines", "guidelines"],
  ] as const) {
    const added = list<Obj>(setting[key]);
    if (added.length) target[plural] = [...list<Obj>(target[plural]), ...clone(added)];
  }
}

interface Found {
  object: Obj;
  parent: Obj;
  key: string;
  index: number;
}

/** PRR-023, PRR-020: the first object with the id inside the control, in document order, and not the control itself. */
function findInControl(control: Obj, id: string): Found | undefined {
  const inArray = (holder: Obj, key: string): Found | undefined => {
    const items = list<Obj>(holder[key]);
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      if (item.id === id) return { object: item, parent: holder, key, index };
      if (key === "parts") {
        const nested = findInPart(item);
        if (nested !== undefined) return nested;
      }
    }
    return undefined;
  };
  const findInPart = (part: Obj): Found | undefined => {
    for (const key of ["props", "links"]) {
      const found = inArray(part, key);
      if (found !== undefined) return found;
    }
    return inArray(part, "parts");
  };
  for (const key of ["params", "props", "links"]) {
    const found = inArray(control, key);
    if (found !== undefined) return found;
  }
  const parts = inArray(control, "parts");
  if (parts !== undefined) return parts;
  for (const child of list<Obj>(control.controls)) {
    if (child.id === id) return { object: child, parent: control, key: "controls", index: list<Obj>(control.controls).indexOf(child) };
    const nested = findInControl(child, id);
    if (nested !== undefined) return nested;
  }
  return undefined;
}

function removeFromControl(control: Obj, removal: Obj): void {
  const id = str(removal["by-id"]);
  const name = str(removal["by-name"]);
  const ns = str(removal["by-ns"]);
  const className = str(removal["by-class"]);
  const itemName = str(removal["by-item-name"]);
  // PRR-025: a remove with no criterion is inoperative.
  if (id === undefined && name === undefined && ns === undefined && className === undefined && itemName === undefined) return;
  const matches = (object: Obj, kind: string): boolean => {
    if (id !== undefined && object.id !== id) return false;
    if (name !== undefined && object.name !== name) return false;
    if (ns !== undefined) {
      // PRR-049: by-ns applies to a part and a prop only, and an absent ns is the OSCAL namespace.
      if (kind !== "part" && kind !== "prop") return false;
      if ((str(object.ns) ?? OSCAL_NS) !== ns) return false;
    }
    if (className !== undefined && object.class !== className) return false;
    if (itemName !== undefined && kind !== itemName) return false;
    return true;
  };
  const filter = (holder: Obj, key: string, kind: string) => {
    const kept = list<Obj>(holder[key]).filter((item) => !matches(item, kind));
    if (kept.length) holder[key] = kept;
    else delete holder[key];
  };
  // PRR-025: each object at any depth, so also the props and links of a param.
  for (const param of list<Obj>(control.params)) {
    filter(param, "props", "prop");
    filter(param, "links", "link");
  }
  filter(control, "params", "param");
  filter(control, "props", "prop");
  filter(control, "links", "link");
  const filterParts = (holder: Obj) => {
    const kept: Obj[] = [];
    for (const part of list<Obj>(holder.parts)) {
      filter(part, "props", "prop");
      filter(part, "links", "link");
      filterParts(part);
      if (!matches(part, "part")) kept.push(part);
    }
    if (kept.length) holder.parts = kept;
    else delete holder.parts;
  };
  filterParts(control);
}

/**
 * Applies one `add` of an alter to the control. Params of the `add` join `modifyParams`.
 *
 * An explicit `add` (with `by-id`) with `starting` or `ending` also sets the `title` of the target when the target
 * is a part or a nested control, the only kinds with a `title` that `findInControl` returns (PRR-052). The `title`
 * does not apply to a param, and does not apply for `before` or `after`.
 */
function addToControl(control: Obj, add: Obj, modifyParams: Set<Obj>): void {
  const byId = str(add["by-id"]);
  const rawPosition = str(add.position) ?? "ending";
  // PRR-021: an implicit add maps before/after to starting/ending. PRR-023 and PRR-048 keep the two apart for an
  // explicit add: starting/ending are inside the target, and before/after are outside it.
  const implicitPosition = rawPosition === "before" ? "starting" : rawPosition === "after" ? "ending" : rawPosition;
  const content: Record<string, Obj[]> = {
    params: clone(list<Obj>(add.params)),
    props: clone(list<Obj>(add.props)),
    links: clone(list<Obj>(add.links)),
    parts: clone(list<Obj>(add.parts)),
  };
  for (const param of content.params) modifyParams.add(param);

  if (byId === undefined) {
    // PRR-021: an implicit add applies to the control.
    if (add.title !== undefined) control.title = clone(add.title);
    for (const key of ["params", "props", "links", "parts"]) {
      if (content[key].length === 0) continue;
      const existing = list<Obj>(control[key]);
      control[key] = implicitPosition === "starting" ? [...content[key], ...existing] : [...existing, ...content[key]];
    }
    return;
  }

  const found = findInControl(control, byId);
  // PRR-023: a by-id with no match is inoperative.
  if (found === undefined) return;
  if (rawPosition === "starting" || rawPosition === "ending") {
    // PRR-052: the title replaces the title of the target, or gives the target one.
    if (add.title !== undefined && (found.key === "parts" || found.key === "controls")) found.object.title = clone(add.title);
    // PRR-034: the contents go in the array of the target that holds objects of their kind.
    for (const key of ["params", "props", "links", "parts"]) {
      if (content[key].length === 0) continue;
      const existing = list<Obj>(found.object[key]);
      found.object[key] = rawPosition === "starting" ? [...content[key], ...existing] : [...existing, ...content[key]];
    }
    return;
  }
  // PRR-048: before and after. Content of the kind of the target goes beside it, and other content goes to the
  // array of the parent. JSON objects have no member order, so the contract uses the start or the end of the array.
  const before = rawPosition === "before";
  for (const key of ["params", "props", "links", "parts"]) {
    if (content[key].length === 0) continue;
    if (key === found.key) {
      const items = list<Obj>(found.parent[key]);
      items.splice(before ? found.index : found.index + 1, 0, ...content[key]);
      found.parent[key] = items;
    } else {
      const items = list<Obj>(found.parent[key]);
      found.parent[key] = before ? [...content[key], ...items] : [...items, ...content[key]];
    }
  }
}

function applyModify(body: Obj, modify: unknown, modifyParams: Set<Obj>): void {
  const node = asObj(modify);
  if (node === undefined) return;
  for (const setting of list<Obj>(node["set-parameters"])) setParameter(body, setting, modifyParams);
  // PRR-039: the alters apply in document order.
  for (const alter of list<Obj>(node.alters)) {
    const controlId = str(alter["control-id"]);
    if (controlId === undefined) continue;
    const control = controlsInOrder(body).find((candidate) => candidate.id === controlId);
    // PRR-020: an alter with no target is ignored.
    if (control === undefined) continue;
    // PRR-039: each remove comes before each add of one alter.
    for (const removal of list<Obj>(alter.removes)) removeFromControl(control, removal);
    for (const add of list<Obj>(alter.adds)) addToControl(control, add, modifyParams);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Final assembly

function mergeResources(profile: Obj, imported: Imported[]): Obj[] {
  const all: Obj[] = [];
  for (const item of imported) for (const resource of list<Obj>(asObj(item.catalog["back-matter"])?.resources)) all.push(resource);
  for (const resource of list<Obj>(asObj(profile["back-matter"])?.resources)) all.push(resource);
  const out: Obj[] = [];
  for (const resource of all) {
    const uuid = str(resource.uuid);
    const index = uuid === undefined ? -1 : out.findIndex((earlier) => earlier.uuid === uuid);
    if (index < 0) {
      out.push(clone(resource));
      continue;
    }
    const earlier = out[index];
    // PRR-029: a keep-always resource is not replaced, unless the later resource also has keep always.
    if (keepAlways(earlier) && !keepAlways(resource)) continue;
    out[index] = clone(resource);
  }
  return out;
}

/**
 * A comparable `oscal-version` (PRR-027). Each number is a digit string with no leading zero, so the digits fit no
 * limit and the value has one text.
 */
interface Version {
  major: string;
  minor: string;
  patch: string;
}

/** PRR-027: the parts of a value of three decimal numbers with no leading zero, or `undefined` for any other value. */
function parseVersion(text: string): Version | undefined {
  const match = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.exec(text);
  return match === null ? undefined : { major: match[1], minor: match[2], patch: match[3] };
}

/** Orders two numbers without a leading zero: the number with more digits is larger, and equal lengths compare as text. */
const compareNumbers = (a: string, b: string): number => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);
const compareVersions = (a: Version, b: Version): number =>
  compareNumbers(a.major, b.major) || compareNumbers(a.minor, b.minor) || compareNumbers(a.patch, b.patch);
const versionText = (v: Version): string => `${v.major}.${v.minor}.${v.patch}`;

function buildMetadata(
  profile: Obj,
  imported: Imported[],
  timestamp: string,
  base: string | undefined,
): Outcome<Obj> {
  const profileMetadata = asObj(profile.metadata) ?? {};
  const own = str(profileMetadata["oscal-version"]);
  const versions = [...(own === undefined ? [] : [own]), ...imported.flatMap((item) => item.versions)];
  const active = parseVersion(RELEASE);
  if (active === undefined) return fail("resolution-error", `the active release ${RELEASE} is not MAJOR.MINOR.PATCH`);
  // PRR-041: a value with another major number than the active release is a resolution error, also when the value is
  // not comparable. A value with no major number is not.
  for (const text of versions) {
    if (hasOtherMajor(text)) {
      return fail("resolution-error", `the major number of the oscal-version ${JSON.stringify(text)} differs from the active release`);
    }
  }
  // PRR-027: a value that is not comparable takes no part, and it is no error.
  const parsed = versions.flatMap((text) => parseVersion(text) ?? []);
  let highest = parsed[0] ?? active;
  for (const version of parsed) if (compareVersions(version, highest) > 0) highest = version;
  const result = compareVersions(highest, active) > 0 ? active : highest;

  const metadata: Obj = {
    title: clone(profileMetadata.title),
    "last-modified": timestamp,
    version: clone(profileMetadata.version),
    "oscal-version": versionText(result),
  };
  // PRR-035: the model holds a source-profile link, and a source-profile-uuid prop when there is no base URI.
  if (base !== undefined) metadata.links = [{ href: base, rel: "source-profile" }];
  else metadata.props = [{ name: "source-profile-uuid", value: str(profile.uuid) ?? "" }];
  const roles: Obj[] = [];
  const parties: Obj[] = [];
  for (const item of imported) {
    const source = asObj(item.catalog.metadata);
    for (const role of list<Obj>(source?.roles)) if (keepAlways(role)) roles.push(clone(role));
    for (const party of list<Obj>(source?.parties)) if (keepAlways(party)) parties.push(clone(party));
  }
  if (roles.length) metadata.roles = roles;
  if (parties.length) metadata.parties = parties;
  return { ok: true, value: metadata };
}

// ---------------------------------------------------------------------------------------------------------------
// Pruning

interface Prunable {
  object: Obj;
  kind: "param" | "resource";
  ids: string[];
}

function collectPrunables(body: Obj): Prunable[] {
  const out: Prunable[] = [];
  const param = (object: Obj) => {
    const id = str(object.id);
    out.push({ object, kind: "param", ids: id === undefined ? [] : [id] });
  };
  for (const object of list<Obj>(body.params)) param(object);
  const group = (item: Obj) => {
    for (const object of list<Obj>(item.params)) param(object);
    for (const child of list<Obj>(item.groups)) group(child);
  };
  for (const item of list<Obj>(body.groups)) group(item);
  for (const object of list<Obj>(asObj(body["back-matter"])?.resources)) {
    const uuid = str(object.uuid);
    out.push({ object, kind: "resource", ids: uuid === undefined ? [] : [uuid] });
  }
  return out;
}

/** The definition of the vendored schema from which `markupMembersOf` starts its walk. */
const CATALOG_DEFINITION = "oscal-complete-oscal-catalog:catalog";

/** The definitions of the vendored schema that give a string the OSCAL type `MarkupLine` or `MarkupMultiline`. */
const MARKUP_DEFINITIONS = new Set(["#/definitions/MarkupLineDatatype", "#/definitions/MarkupMultilineDatatype"]);

/**
 * The member names of the catalog model whose OSCAL type is `MarkupLine` or `MarkupMultiline` (PRR-038).
 *
 * `schema` is the parsed complete JSON schema of one OSCAL release. The walk starts at the catalog definition and
 * follows `$ref` (into `#/definitions/`), `allOf`, `anyOf`, `oneOf`, `items` and `properties`. A member is
 * markup-typed when its schema reaches a markup definition through `$ref` chains, `allOf` and `items`.
 *
 * The result is a set of names, not paths, so it is correct only while no member name is markup-typed in one
 * definition and of another type in a second definition. The function throws an `Error` that names the member when
 * a name has both types, and an `Error` that names the definition when the schema has no catalog definition or
 * a `$ref` has no target. A wrong result would prune without any visible failure, so each case is fatal.
 */
function markupMembersOf(schema: unknown): Set<string> {
  const definitions = asObj(asObj(schema)?.definitions) ?? {};
  const start = definitions[CATALOG_DEFINITION];
  if (!isObj(start)) throw new Error(`the schema has no definition ${CATALOG_DEFINITION}`);
  const target = (ref: string): Obj => {
    const name = ref.startsWith("#/definitions/") ? ref.slice("#/definitions/".length) : undefined;
    const found = name === undefined ? undefined : definitions[name];
    if (!isObj(found)) throw new Error(`the schema has no definition for the reference ${ref}`);
    return found;
  };
  // Whether a schema is a markup string, with `seen` as the guard against a `$ref` cycle.
  const isMarkup = (node: Obj, seen: Set<Obj>): boolean => {
    if (seen.has(node)) return false;
    seen.add(node);
    const ref = str(node.$ref);
    if (ref !== undefined) return MARKUP_DEFINITIONS.has(ref) || isMarkup(target(ref), seen);
    return list(node.allOf).some((part) => isObj(part) && isMarkup(part, seen)) || (isObj(node.items) && isMarkup(node.items, seen));
  };
  const markup = new Set<string>();
  const other = new Set<string>();
  const visited = new Set<Obj>();
  const walk = (node: Obj): void => {
    if (visited.has(node)) return;
    visited.add(node);
    const ref = str(node.$ref);
    if (ref !== undefined && !MARKUP_DEFINITIONS.has(ref)) walk(target(ref));
    for (const key of ["allOf", "anyOf", "oneOf"]) for (const part of list(node[key])) if (isObj(part)) walk(part);
    if (isObj(node.items)) walk(node.items);
    for (const [name, member] of Object.entries(asObj(node.properties) ?? {})) {
      if (!isObj(member)) continue;
      (isMarkup(member, new Set()) ? markup : other).add(name);
      walk(member);
    }
  };
  walk(start);
  for (const name of markup) if (other.has(name)) throw new Error(`the member ${name} is markup-typed in one definition and not in another`);
  return markup;
}

let markupNames: Set<string> | undefined;

/** The markup-typed member names of the vendored schema of `RELEASE`, read once (`markupMembersOf`). */
function markupMembers(): Set<string> {
  if (markupNames === undefined) {
    markupNames = markupMembersOf(JSON.parse(fs.readFileSync(`schemas/${RELEASE}/oscal_complete_schema.json`, "utf8")));
  }
  return markupNames;
}

/** A string of an object, and whether it is a markup value (PRR-038). */
interface PrunableString {
  text: string;
  markup: boolean;
}

/**
 * Each string of an object, with the boundaries of the objects that pruning covers (PRR-046, PRR-030). A string is
 * markup when the member that holds it, or the member that holds its array, has a name in `markupMembers()`.
 */
function stringsOf(object: Obj, kind: "control" | "group" | "other", out: PrunableString[]): void {
  const skip = new Set(kind === "control" ? ["controls"] : kind === "group" ? ["params", "controls", "groups"] : []);
  const markup = markupMembers();
  // `inMarkup` is the markup flag of the member that holds `value`. An array passes the flag of its member to its items.
  const walk = (value: unknown, inMarkup: boolean) => {
    if (typeof value === "string") out.push({ text: value, markup: inMarkup });
    else if (Array.isArray(value)) for (const item of value) walk(item, inMarkup);
    else if (isObj(value)) for (const [key, child] of Object.entries(value)) if (!skip.has(key)) walk(child, markup.has(key));
  };
  // The skip leaves out the nested controls and groups, which are separate roots. A param of a control is content of
  // the control.
  walk(object, false);
}

/** An insert marker of PRR-038. `prune` matches it in markup values only. */
const INSERT_MARKER = /\{\{\s*insert\s*:\s*param\s*,\s*([^\s}]+?)\s*\}\}/g;

function prune(body: Obj, merged: Merged): void {
  const prunables = collectPrunables(body);
  const byId = new Map<string, Prunable[]>();
  for (const prunable of prunables) {
    for (const id of prunable.ids) {
      const hits = byId.get(id) ?? [];
      hits.push(prunable);
      byId.set(id, hits);
    }
  }
  // PRR-038: each identifier of the result takes part in the longest match, also the identifier of an object that
  // pruning does not cover.
  const allIds = new Set<string>();
  const seen = new Set<unknown>();
  const collectIds = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) collectIds(item);
      return;
    }
    if (!isObj(value) || seen.has(value)) return;
    seen.add(value);
    if (typeof value.id === "string") allIds.add(value.id);
    if (typeof value.uuid === "string") allIds.add(value.uuid);
    for (const child of Object.values(value)) collectIds(child);
  };
  collectIds(body);
  const ids = [...allIds];

  const used = new Set<Prunable>();
  const usedObjects = new Set<Obj>();
  const queue: Array<{ object: Obj; kind: "control" | "group" | "other" }> = [];
  const root = (object: Obj, kind: "control" | "group" | "other") => queue.push({ object, kind });
  const controlRoots = (control: Obj) => {
    root(control, "control");
    for (const child of list<Obj>(control.controls)) controlRoots(child);
  };
  for (const control of list<Obj>(body.controls)) controlRoots(control);
  const groupRoots = (group: Obj) => {
    root(group, "group");
    for (const control of list<Obj>(group.controls)) controlRoots(control);
    for (const child of list<Obj>(group.groups)) groupRoots(child);
  };
  for (const group of list<Obj>(body.groups)) groupRoots(group);
  for (const prunable of prunables) {
    if (keepAlways(prunable.object) || merged.customParams.has(prunable.object) || merged.modifyParams.has(prunable.object)) {
      used.add(prunable);
      usedObjects.add(prunable.object);
      root(prunable.object, "other");
    }
  }
  // PRR-046: a role or party with keep always is also an object whose references count.
  const metadata = asObj(body.metadata);
  for (const role of list<Obj>(metadata?.roles)) if (keepAlways(role)) root(role, "other");
  for (const party of list<Obj>(metadata?.parties)) if (keepAlways(party)) root(party, "other");

  const scanned = new Set<Obj>();
  while (queue.length) {
    const { object, kind } = queue.shift()!;
    if (scanned.has(object)) continue;
    scanned.add(object);
    const strings: PrunableString[] = [];
    stringsOf(object, kind, strings);
    for (const { text, markup } of strings) {
      // PRR-038: an insert marker counts in a markup value only, and a `#` reference counts in each string.
      if (markup) {
        for (const match of text.matchAll(INSERT_MARKER)) {
          for (const prunable of byId.get(match[1]) ?? []) {
            if (prunable.kind !== "param" || used.has(prunable)) continue;
            used.add(prunable);
            usedObjects.add(prunable.object);
            queue.push({ object: prunable.object, kind: "other" });
          }
        }
      }
      let at = text.indexOf("#");
      while (at >= 0) {
        let longest: string | undefined;
        for (const id of ids) {
          if (text.startsWith(id, at + 1) && (longest === undefined || id.length > longest.length)) longest = id;
        }
        if (longest !== undefined) {
          for (const prunable of byId.get(longest) ?? []) {
            if (used.has(prunable)) continue;
            used.add(prunable);
            usedObjects.add(prunable.object);
            queue.push({ object: prunable.object, kind: "other" });
          }
        }
        at = text.indexOf("#", at + 1);
      }
    }
  }

  const filterParams = (holder: Obj) => {
    const kept = list<Obj>(holder.params).filter((param) => usedObjects.has(param));
    if (kept.length) holder.params = kept;
    else delete holder.params;
  };
  filterParams(body);
  const filterGroups = (group: Obj) => {
    filterParams(group);
    for (const child of list<Obj>(group.groups)) filterGroups(child);
  };
  for (const group of list<Obj>(body.groups)) filterGroups(group);
  const backMatter = asObj(body["back-matter"]);
  if (backMatter !== undefined) {
    const kept = list<Obj>(backMatter.resources).filter((resource) => usedObjects.has(resource));
    if (kept.length) backMatter.resources = kept;
    else delete backMatter.resources;
    if (Object.keys(backMatter).length === 0) delete body["back-matter"];
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The operation

let validateCatalog: ((catalog: unknown) => string | undefined) | undefined;

/** PRR-002: the schema check of a resolved catalog. */
function schemaProblem(catalog: unknown): string | undefined {
  if (validateCatalog === undefined) {
    const schema = JSON.parse(fs.readFileSync(`schemas/${RELEASE}/oscal_complete_schema.json`, "utf8")) as { $id: string; definitions?: Record<string, unknown> };
    correctDatePatterns(schema);
    const ajv = new Ajv({ allErrors: true, strict: false, code: { regExp: xsdRegExp } });
    addDatatypeFormats(ajv);
    ajv.addSchema(schema);
    const validate = ajv.getSchema(`${schema.$id}#/definitions/oscal-complete-oscal-catalog:catalog`);
    if (validate === undefined) throw new Error("the vendored schema has no catalog definition");
    validateCatalog = (value) => (validate(value) ? undefined : ajv.errorsText(validate.errors));
  }
  return validateCatalog(catalog);
}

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

interface BodyResult {
  body: Obj;
  versions: string[];
}

function resolveProfileBody(profile: Obj, base: string | undefined, ctx: Context, chain: ChainEntry[]): Outcome<BodyResult> {
  const imported: Imported[] = [];
  const ownVersion = str(asObj(profile.metadata)?.["oscal-version"]);
  // PRR-041: the own version takes precedence over an import parse error.
  if (hasOtherMajor(ownVersion)) {
    return fail("resolution-error", `the major number of the oscal-version ${JSON.stringify(ownVersion)} differs from the active release`);
  }
  const versions = ownVersion === undefined ? [] : [ownVersion];
  const imports = list<Obj>(profile.imports);
  for (let index = 0; index < imports.length; index++) {
    const outcome = resolveImport(imports[index], index, profile, base, ctx, chain);
    if (!outcome.ok) return outcome;
    imported.push(outcome.value);
    versions.push(...outcome.value.versions);
  }

  const merged = merge(profile, imported);
  applyModify(merged.body, profile.modify, merged.modifyParams);
  const metadata = buildMetadata(profile, imported, ctx.timestamp, base);
  if (!metadata.ok) return metadata;
  const body: Obj = { metadata: metadata.value };
  if (merged.body.params !== undefined) body.params = merged.body.params;
  if (merged.body.controls !== undefined) body.controls = merged.body.controls;
  if (merged.body.groups !== undefined) body.groups = merged.body.groups;
  const resources = mergeResources(profile, imported);
  if (resources.length) body["back-matter"] = { resources };
  prune(body, merged);
  return { ok: true, value: { body, versions } };
}

/** The catalog of a resolved body, with its `uuid`. A catalog that is not schema-valid is a resolution error (PRR-002). */
function assemble(body: Obj): Outcome<Obj> {
  const canonical = canonicalize(JSON.stringify(body));
  const catalog = { uuid: uuidV5(RESOLVED_CATALOG_NAMESPACE, canonical), ...body };
  const problem = schemaProblem(catalog);
  if (problem !== undefined) return fail("resolution-error", `the resolved catalog is not schema-valid: ${problem}`);
  return { ok: true, value: catalog };
}

/**
 * Resolves a profile to a catalog (PRR-001). `document` is the parsed profile, `baseUri` the base URI of the caller or
 * `undefined`, `table` the resolver, `timestamp` the `last-modified` value, and `yaml` the YAML flag. `read` gives the
 * bytes of a corpus file for an `input` of the table.
 */
export function resolveProfile(
  document: unknown,
  baseUri: string | undefined,
  table: ResolverTable,
  timestamp: string,
  yaml: boolean,
  read: (input: string) => Uint8Array = (input) => fs.readFileSync(path.join(CORPUS, input)),
): ProfileResolution {
  const ctx: Context = { table, timestamp, yaml, read, requests: [] };
  const error = (category: ProfileCategory, message: string): ProfileResolution => ({ kind: "error", category, message, requests: ctx.requests });

  // PRR-001, REF-002: the check of the base URI comes first.
  let base: string | undefined;
  if (baseUri !== undefined) {
    if (!isUri(baseUri)) return error("reference-error", `the base URI ${JSON.stringify(baseUri)} is not a URI`);
    base = baseUri.replace(/#.*$/s, "");
  }
  if (!isObj(document) || !isObj(document.profile)) return error("access-error", "the input is not a profile");
  const profile = document.profile;
  const rootUri = new Set<string>();
  if (base !== undefined) rootUri.add(base);
  const chain: ChainEntry[] = [{ uuid: str(profile.uuid), uris: rootUri }];
  const result = resolveProfileBody(profile, base, ctx, chain);
  if (!result.ok) return error(result.category, result.message);
  const assembled = assemble(result.value.body);
  if (!assembled.ok) return error(assembled.category, assembled.message);
  const catalog = assembled.value;
  return { kind: "catalog", catalog, json: JSON.stringify(catalog), requests: ctx.requests };
}

// ---------------------------------------------------------------------------------------------------------------
// Self-test

function selfTest(): number {
  let failed = 0;
  const check = (name: string, problems: string[]) => {
    if (problems.length) failed++;
    console.log(`${problems.length ? "FAIL" : "PASS"}  ${name}${problems.map((p) => `\n      ${p}`).join("")}`);
  };
  const equal = (got: unknown, want: unknown): string[] =>
    Object.is(got, want) || JSON.stringify(got) === JSON.stringify(want) ? [] : [`want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`];

  const metadata = { title: "t", "last-modified": "2024-01-02T03:04:05Z", version: "1", "oscal-version": RELEASE };
  const catalog = (members: Obj = {}, meta: Obj = metadata): Obj => ({ uuid: "00000000-0000-4000-8000-000000000010", metadata: meta, ...members });
  const profile = (members: Obj = {}, meta: Obj = metadata): Obj => ({ uuid: "00000000-0000-4000-8000-000000000001", metadata: meta, imports: [{ href: "https://example.org/c.json", "include-all": {} }], ...members });
  const documents: Record<string, unknown> = {};
  const table: ResolverTable = {};
  const read = (input: string): Uint8Array => {
    const value = documents[input];
    if (value === undefined) throw new Error(`no test document ${input}`);
    return Buffer.from(typeof value === "string" ? value : JSON.stringify(value), "utf8");
  };
  const serve = (uri: string, input: string, value: unknown, retrieval?: string) => {
    const wrapped =
      isObj(value) && value.uuid !== undefined && value.profile === undefined && value.catalog === undefined
        ? value.imports !== undefined
          ? { profile: value }
          : { catalog: value }
        : value;
    documents[input] = wrapped;
    table[uri] = retrieval === undefined ? { input } : { input, "retrieval-uri": retrieval };
  };
  const run = (
    document: unknown,
    options: { base?: string; timestamp?: string; yaml?: boolean } = {},
  ): ProfileResolution => {
    const root =
      isObj(document) && document.profile === undefined && document.catalog === undefined && document.uuid !== undefined
        ? { profile: document }
        : document;
    return resolveProfile(root, options.base, table, options.timestamp ?? "2026-01-02T00:00:00Z", options.yaml ?? false, read);
  };

  // The basic resolution of PRR-001.01 and PRR-003.01.
  serve("https://example.org/c.json", "basic-catalog", catalog({ controls: [{ id: "ac-1", title: "AC-1" }] }));
  const basic = run(profile(), { base: "https://example.org/p.json" });
  check("PRR-001.01: a profile resolves", basic.kind === "catalog" ? [] : [`${basic.kind}: ${basic.category}`]);
  check("PRR-003.01: a catalog import", basic.kind === "catalog" && JSON.stringify((basic.catalog as Obj).controls) === JSON.stringify([{ id: "ac-1", title: "AC-1" }]) ? [] : [JSON.stringify(basic)]);
  check("PRR-001.02: a catalog input", (() => {
    const r = run({ catalog: catalog() }, { base: "https://example.org/p.json" });
    return r.kind === "error" && r.category === "access-error" ? [] : [JSON.stringify(r)];
  })());
  check("PRR-001.03: a relative base URI", (() => {
    const before = Object.keys(table).length;
    const r = run(profile(), { base: "p/profile.json" });
    return r.kind === "error" && r.category === "reference-error" && r.requests.length === 0 && Object.keys(table).length === before ? [] : [JSON.stringify(r)];
  })());

  // PRR-002: duplicate identifiers are schema-valid, and a schema-invalid result is a resolution error.
  serve("https://example.org/dup.json", "dup-catalog", catalog({ controls: [{ id: "ac-1", title: "AC-1" }] }));
  const duplicate = run(profile({ imports: [{ href: "https://example.org/dup.json", "include-all": {} }, { href: "https://example.org/dup.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-002.01: two controls with one id", duplicate.kind === "catalog" && list<Obj>((duplicate.catalog as Obj).controls).length === 2 ? [] : [JSON.stringify(duplicate)]);
  const invalidParam = profile({
    imports: [{ href: "https://example.org/c.json", "include-all": {} }],
    modify: { "set-parameters": [{ "param-id": "p", values: ["v"] }] },
  });
  serve("https://example.org/c.json", "select-catalog", catalog({ controls: [{ id: "ac-1", title: "AC-1", params: [{ id: "p", select: { choice: ["a"] } }] }] }));
  const invalid = run(invalidParam, { base: "https://example.org/p.json" });
  check("PRR-002.02: a set-parameter that gives a schema-invalid param", invalid.kind === "error" && invalid.category === "resolution-error" ? [] : [JSON.stringify(invalid)]);

  serve("https://example.org/invalid-child.json", "invalid-child", { profile: { ...invalidParam, uuid: "00000000-0000-4000-8000-0000000000b2" } });
  const excluding = run(profile({ imports: [{ href: "https://example.org/invalid-child.json", "include-all": {}, "exclude-controls": [{ "with-ids": ["ac-1"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-002.03: an invalid object that the import excludes", excluding.kind === "error" && excluding.category === "resolution-error" ? [] : [JSON.stringify(excluding)]);

  // PRS-028: the schema check of the resolved catalog uses the corrected date patterns.
  const leapDay = run(profile(), { base: "https://example.org/p.json", timestamp: "1996-02-29T00:00:00Z" });
  check("PRS-028: a resolved catalog with a leap day of 1996 in last-modified", leapDay.kind === "catalog" ? [] : [JSON.stringify(leapDay)]);
  const notLeapDay = run(profile(), { base: "https://example.org/p.json", timestamp: "1997-02-29T00:00:00Z" });
  check(
    "PRS-028: a resolved catalog with 29 February of 1997 in last-modified is a resolution error",
    notLeapDay.kind === "error" && notLeapDay.category === "resolution-error" && notLeapDay.message.includes("not schema-valid") ? [] : [JSON.stringify(notLeapDay)],
  );

  // PRS-007: the schema check of the resolved catalog uses the XSD reading of the patterns.
  const xsdVersion = run(profile({}, { ...metadata, version: " a" }), { base: "https://example.org/p.json" });
  check(
    "PRS-007: a resolved catalog with a leading no-break space in its version",
    xsdVersion.kind === "catalog" && asObj((xsdVersion.catalog as Obj).metadata)?.version === " a" ? [] : [JSON.stringify(xsdVersion)],
  );
  const crVersion = run(profile({}, { ...metadata, version: "a\rb" }), { base: "https://example.org/p.json" });
  check(
    "PRS-007: a resolved catalog with a carriage return in its version is a resolution error",
    crVersion.kind === "error" && crVersion.category === "resolution-error" && crVersion.message.includes("not schema-valid") ? [] : [JSON.stringify(crVersion)],
  );

  // PRR-003.02: profile chaining.
  serve("https://example.org/chain-catalog.json", "chain-catalog", catalog({ controls: [{ id: "ac-1", title: "AC-1" }] }));
  serve("https://example.org/b.json", "chain-b", { profile: profile({ uuid: "00000000-0000-4000-8000-0000000000b1", imports: [{ href: "https://example.org/chain-catalog.json", "include-all": {} }] }, { ...metadata, title: "B" }) });
  const chained = run(profile({ imports: [{ href: "https://example.org/b.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-003.02: a profile imports a profile", chained.kind === "catalog" && JSON.stringify((chained.catalog as Obj).controls) === JSON.stringify([{ id: "ac-1", title: "AC-1" }]) ? [] : [JSON.stringify(chained)]);

  // PRR-040, PRR-042: cycles.
  serve("https://example.org/self.json", "self-profile", { profile: profile({ imports: [{ href: "https://example.org/self.json", "include-all": {} }] }) });
  const self = run({ profile: profile({ imports: [{ href: "https://example.org/self.json", "include-all": {} }] }) }, { base: "https://example.org/self.json" });
  check("PRR-042.01: a profile imports itself", self.kind === "error" && self.category === "resolution-error" && self.requests.length === 0 ? [] : [JSON.stringify(self)]);
  const sameUuid = run(profile({ imports: [{ href: "https://example.org/other.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  serve("https://example.org/other.json", "other-profile", { profile: profile({ imports: [{ href: "https://example.org/c.json", "include-all": {} }] }) });
  const sameUuidAfter = run(profile({ imports: [{ href: "https://example.org/other.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-040.01: the same profile from another URI", sameUuidAfter.kind === "error" && sameUuidAfter.category === "resolution-error" ? [] : [JSON.stringify(sameUuidAfter)]);
  void sameUuid;
  const cycleA = profile({ imports: [{ href: "https://example.org/b-cycle.json", "include-all": {} }] });
  const cycleB = profile({ imports: [{ href: "https://example.org/a-cycle.json", "include-all": {} }] }, { ...metadata, title: "B" });
  serve("https://example.org/a-cycle.json", "cycle-a", { profile: cycleA });
  serve("https://example.org/b-cycle.json", "cycle-b", { profile: cycleB });
  const cycle = run({ profile: cycleA }, { base: "https://example.org/a-cycle.json" });
  check("PRR-042.03: a chain that comes back", cycle.kind === "error" && cycle.category === "resolution-error" ? [] : [JSON.stringify(cycle)]);
  const twice = run(profile({ imports: [{ href: "https://example.org/c.json", "include-all": {} }, { href: "https://example.org/c.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-040.03: one catalog in two imports", twice.kind === "catalog" ? [] : [JSON.stringify(twice)]);

  // PRR-005 to PRR-011: selection.
  const grouped = catalog({
    controls: [{ id: "top", title: "Top" }],
    groups: [
      {
        id: "g1",
        title: "G1",
        params: [{ id: "gp", label: "group param" }],
        controls: [
          { id: "ac-2", title: "AC-2", controls: [{ id: "ac-2.1", title: "AC-2.1" }] },
          { id: "ac-1", title: "AC-1", parts: [{ name: "statement", prose: "Use {{ insert: param, gp }}" }] },
        ],
      },
      { id: "empty", title: "Empty" },
    ],
  });
  serve("https://example.org/grouped.json", "grouped", grouped);
  const includeAll = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }], merge: { "as-is": true } }), { base: "https://example.org/p.json" });
  check("PRR-005.01: each control and each group with a control", includeAll.kind === "catalog" && list<Obj>((includeAll.catalog as Obj).groups).map((g) => g.id).join() === "g1" && list<Obj>(list<Obj>((includeAll.catalog as Obj).groups)[0].controls).length === 2 ? [] : [JSON.stringify(includeAll)]);
  const withIds = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-1"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-006.01: a control with the id", withIds.kind === "catalog" && list<Obj>((withIds.catalog as Obj).controls).map((c) => c.id).join() === "ac-1" ? [] : [JSON.stringify(withIds)]);
  const globbed = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ matching: [{ pattern: "ac-*" }] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-007.01: a glob pattern", globbed.kind === "catalog" && list<Obj>((globbed.catalog as Obj).controls).map((c) => c.id).sort().join() === "ac-1,ac-2" ? [] : [JSON.stringify(globbed)]);
  const noPattern = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ matching: [{}] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-007.02: no pattern", noPattern.kind === "catalog" && (noPattern.catalog as Obj).controls === undefined ? [] : [JSON.stringify(noPattern)]);
  const oneCharCatalog = catalog({ controls: [{ id: "ac-1", title: "AC-1" }, { id: "ac-10", title: "AC-10" }] });
  serve("https://example.org/one-char.json", "one-char", oneCharCatalog);
  const oneChar = run(profile({ imports: [{ href: "https://example.org/one-char.json", "include-controls": [{ matching: [{ pattern: "ac-?" }] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-007.03: one character", oneChar.kind === "catalog" && list<Obj>((oneChar.catalog as Obj).controls).map((c) => c.id).join() === "ac-1" ? [] : [JSON.stringify(oneChar)]);
  const withChildren = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-2"], "with-child-controls": "yes" }] }] }), { base: "https://example.org/p.json" });
  check("PRR-008.01: descendants included", withChildren.kind === "catalog" && JSON.stringify((withChildren.catalog as Obj).controls).includes("ac-2.1") ? [] : [JSON.stringify(withChildren)]);
  const withoutChildren = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-2"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-008.02: no with-child-controls", withoutChildren.kind === "catalog" && !JSON.stringify((withoutChildren.catalog as Obj).controls).includes("ac-2.1") ? [] : [JSON.stringify(withoutChildren)]);
  const excluded = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-1"] }], "exclude-controls": [{ matching: [{ pattern: "ac-*" }] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-009.01: exclusion wins", excluded.kind === "catalog" && (excluded.catalog as Obj).controls === undefined ? [] : [JSON.stringify(excluded)]);
  const excludedChild = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {}, "exclude-controls": [{ "with-ids": ["ac-2.1"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-009.02: an excluded child keeps its parent", excludedChild.kind === "catalog" && JSON.stringify((excludedChild.catalog as Obj).controls).includes("ac-2") && !JSON.stringify((excludedChild.catalog as Obj).controls).includes("ac-2.1") ? [] : [JSON.stringify(excludedChild)]);
  const twiceOne = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-1"] }, { matching: [{ pattern: "ac-*" }] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-010.01: two inclusions of one control", twiceOne.kind === "catalog" && JSON.stringify((twiceOne.catalog as Obj).controls).match(/ac-1/g)?.length === 1 ? [] : [JSON.stringify(twiceOne)]);
  const separate = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-1"] }] }, { href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-2"], "with-child-controls": "yes" }] }] }), { base: "https://example.org/p.json" });
  check("PRR-010.02: two imports of one catalog", separate.kind === "catalog" && list<Obj>((separate.catalog as Obj).controls).map((c) => c.id).join() === "ac-1,ac-2" ? [] : [JSON.stringify(separate)]);
  const ancestor = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-2.1"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-010.03: an ancestor of an included control", ancestor.kind === "catalog" && list<Obj>((ancestor.catalog as Obj).controls).map((c) => c.id).join() === "ac-2" && list<Obj>(list<Obj>((ancestor.catalog as Obj).controls)[0].controls).map((c) => c.id).join() === "ac-2.1" ? [] : [JSON.stringify(ancestor)]);
  serve("https://example.org/loose.json", "loose", catalog({ params: [{ id: "p1", label: "loose", props: [{ name: "keep", value: "always" }] }], controls: [{ id: "ac-1", title: "AC-1", parts: [{ name: "statement", prose: "{{ insert: param, p1 }}" }] }] }));
  const loose = run(profile({ imports: [{ href: "https://example.org/loose.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-011.01: a loose param of an imported catalog", loose.kind === "catalog" && list<Obj>((loose.catalog as Obj).params).map((p) => p.id).join() === "p1" ? [] : [JSON.stringify(loose)]);
  const loose2 = run(profile({ imports: [{ href: "https://example.org/loose.json", "include-all": {} }, { href: "https://example.org/loose.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-011.02: two loose params with one id", loose2.kind === "catalog" && list<Obj>((loose2.catalog as Obj).params).length === 2 ? [] : [JSON.stringify(loose2)]);
  const groupParam = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }], merge: { "as-is": true } }), { base: "https://example.org/p.json" });
  check("PRR-011.03: a param of a group", groupParam.kind === "catalog" && (groupParam.catalog as Obj).params === undefined && JSON.stringify(list<Obj>((groupParam.catalog as Obj).groups)[0].params).includes("gp") ? [] : [JSON.stringify(groupParam)]);
  const discardedParam = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-011.04: a param of a discarded group", discardedParam.kind === "catalog" && list<Obj>((discardedParam.catalog as Obj).params).map((p) => p.id).join() === "gp" ? [] : [JSON.stringify(discardedParam)]);

  // PRR-012 to PRR-017: merge.
  const keep = run(profile({ imports: [{ href: "https://example.org/dup.json", "include-all": {} }, { href: "https://example.org/dup.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-012.01: two imports hold one control", keep.kind === "catalog" && list<Obj>((keep.catalog as Obj).controls).length === 2 ? [] : [JSON.stringify(keep)]);
  const combine = run(profile({ imports: [{ href: "https://example.org/combine.json", "include-all": {} }], merge: { combine: {}, flat: {} } }), { base: "https://example.org/p.json" });
  serve("https://example.org/combine.json", "combine", catalog({ controls: [{ id: "ac-1", title: "AC-1" }] }));
  const combine2 = run(profile({ imports: [{ href: "https://example.org/combine.json", "include-all": {} }], merge: { combine: {}, flat: {} } }), { base: "https://example.org/p.json" });
  check("PRR-012.02: a combine object", combine2.kind === "catalog" && JSON.stringify((combine2.catalog as Obj).controls) === JSON.stringify((basic.kind === "catalog" ? (basic.catalog as Obj).controls : [])) ? [] : [JSON.stringify(combine2)]);
  void combine;
  const flat = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }], merge: { flat: {} } }), { base: "https://example.org/p.json" });
  check("PRR-013.01: a grouped catalog becomes flat", flat.kind === "catalog" && (flat.catalog as Obj).groups === undefined && list<Obj>((flat.catalog as Obj).controls).length === 3 ? [] : [JSON.stringify(flat)]);
  check("PRR-013.02: a nested control stays nested", flat.kind === "catalog" && JSON.stringify(list<Obj>((flat.catalog as Obj).controls).find((c) => c.id === "ac-2")?.controls).includes("ac-2.1") ? [] : [JSON.stringify(flat)]);
  const asIs = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }], merge: { "as-is": true } }), { base: "https://example.org/p.json" });
  check("PRR-014.01: groups stay", asIs.kind === "catalog" && list<Obj>((asIs.catalog as Obj).groups).map((g) => g.id).join() === "g1" ? [] : [JSON.stringify(asIs)]);
  const moved = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-2.1"] }], "exclude-controls": [{ "with-ids": ["ac-2"] }] }], merge: { "as-is": true } }), { base: "https://example.org/p.json" });
  check("PRR-014.02: a control moves up", moved.kind === "catalog" && JSON.stringify(list<Obj>((moved.catalog as Obj).groups)[0].controls).includes("ac-2.1") ? [] : [JSON.stringify(moved)]);
  const asIsFalse = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }], merge: { "as-is": false } }), { base: "https://example.org/p.json" });
  check("PRR-014.03: as-is false", asIsFalse.kind === "catalog" && (asIsFalse.catalog as Obj).groups === undefined ? [] : [JSON.stringify(asIsFalse)]);
  const emptyGroup = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {}, "exclude-controls": [{ "with-ids": ["ac-1", "ac-2", "ac-2.1"] }] }], merge: { "as-is": true } }), { base: "https://example.org/p.json" });
  check("PRR-014.04: a group with no included control", emptyGroup.kind === "catalog" && (emptyGroup.catalog as Obj).groups === undefined ? [] : [JSON.stringify(emptyGroup)]);
  const emptySub = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }], merge: { "as-is": true } }), { base: "https://example.org/p.json" });
  check("PRR-014.05: an empty subgroup", emptySub.kind === "catalog" && !JSON.stringify((emptySub.catalog as Obj).groups).includes("empty") ? [] : [JSON.stringify(emptySub)]);
  const notIncluded = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-controls": [{ "with-ids": ["ac-2"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-008.03: a child that is not included", notIncluded.kind === "catalog" && !JSON.stringify((notIncluded.catalog as Obj).controls).includes("ac-2.1") ? [] : [JSON.stringify(notIncluded)]);
  const duplicateGroup = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }, { href: "https://example.org/grouped.json", "include-all": {} }], merge: { "as-is": true } }), { base: "https://example.org/p.json" });
  check("PRR-044.01: one group in two imports", duplicateGroup.kind === "catalog" && list<Obj>((duplicateGroup.catalog as Obj).groups).length === 2 ? [] : [JSON.stringify(duplicateGroup)]);

  const customProfile = (custom: Obj) => profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }], merge: { custom } });
  const custom = run(customProfile({ groups: [{ id: "cg", title: "Custom", "insert-controls": [{ "include-all": {} }] }] }), { base: "https://example.org/p.json" });
  check("PRR-015.01: a custom group", custom.kind === "catalog" && list<Obj>((custom.catalog as Obj).groups).map((g) => g.id).join() === "cg" && list<Obj>(list<Obj>((custom.catalog as Obj).groups)[0].controls).length === 3 ? [] : [JSON.stringify(custom)]);
  const customTitle = run(customProfile({ groups: [{ id: "g1", title: "Custom", "insert-controls": [{ "include-controls": [{ "with-ids": ["ac-1"] }] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-032.01: the title of the included group", customTitle.kind === "catalog" && list<Obj>((customTitle.catalog as Obj).groups)[0].title === "G1" ? [] : [JSON.stringify(customTitle)]);
  const customProps = run(customProfile({ groups: [{ id: "g1", title: "Custom", props: [{ name: "p1", value: "1" }], "insert-controls": [{ "include-controls": [{ "with-ids": ["ac-1"] }] }] }] }), { base: "https://example.org/p.json" });
  const sourceWithProps = catalog({ groups: [{ id: "g1", title: "G1", props: [{ name: "p2", value: "2" }], controls: [{ id: "ac-1", title: "AC-1" }] }] });
  serve("https://example.org/custom-props.json", "custom-props", sourceWithProps);
  const customProps2 = run(profile({ imports: [{ href: "https://example.org/custom-props.json", "include-all": {} }], merge: { custom: { groups: [{ id: "g1", title: "Custom", props: [{ name: "p1", value: "1" }], "insert-controls": [{ "include-all": {} }] }] } } }), { base: "https://example.org/p.json" });
  check("PRR-032.02: the props of the two groups", customProps2.kind === "catalog" && list<Obj>(list<Obj>((customProps2.catalog as Obj).groups)[0].props).map((p) => p.name).join() === "p1,p2" ? [] : [JSON.stringify(customProps2)]);
  void customProps;
  serve("https://example.org/custom-two-a.json", "custom-two-a", catalog({ groups: [{ id: "g1", title: "S1", class: "c1", props: [{ name: "p-a", value: "a" }], controls: [{ id: "ac-1", title: "AC-1" }] }] }));
  serve("https://example.org/custom-two-b.json", "custom-two-b", catalog({ groups: [{ id: "g1", title: "S2", props: [{ name: "p-b", value: "b" }], controls: [{ id: "ac-9", title: "AC-9" }] }] }));
  const customTwo = run(profile({ imports: [{ href: "https://example.org/custom-two-a.json", "include-all": {} }, { href: "https://example.org/custom-two-b.json", "include-all": {} }], merge: { custom: { groups: [{ id: "g1", title: "Custom", props: [{ name: "p-c", value: "c" }], "insert-controls": [{ "include-all": {} }] }] } } }), { base: "https://example.org/p.json" });
  const customTwoGroup = customTwo.kind === "catalog" ? list<Obj>((customTwo.catalog as Obj).groups) : [];
  check("PRR-032.03: two included groups with the id", customTwoGroup.length === 1 && customTwoGroup[0].title === "S2" && customTwoGroup[0].class === "c1" && list<Obj>(customTwoGroup[0].props).map((p) => p.name).join() === "p-c,p-a,p-b" ? [] : [JSON.stringify(customTwo)]);
  serve("https://example.org/custom-members-a.json", "custom-members-a", catalog({ groups: [{ id: "g1", title: "S1", class: "c1", params: [{ id: "pa", label: "A" }], props: [{ name: "p-a", value: "a" }], links: [{ href: "https://example.org/a", rel: "reference" }], parts: [{ name: "statement", prose: "A" }], controls: [{ id: "ac-1", title: "AC-1" }] }] }));
  serve("https://example.org/custom-members-b.json", "custom-members-b", catalog({ groups: [{ id: "g1", title: "S2", class: "c2", params: [{ id: "pb", label: "B" }], props: [{ name: "p-b", value: "b" }], links: [{ href: "https://example.org/b", rel: "reference" }], parts: [{ name: "statement", prose: "B" }], controls: [{ id: "ac-9", title: "AC-9" }] }] }));
  const customMembers = run(profile({ imports: [{ href: "https://example.org/custom-members-a.json", "include-all": {} }, { href: "https://example.org/custom-members-b.json", "include-all": {} }], merge: { custom: { groups: [{ id: "g1", title: "Custom", class: "cc", params: [{ id: "pc", label: "C" }], props: [{ name: "p-c", value: "c" }], links: [{ href: "https://example.org/c", rel: "reference" }], parts: [{ name: "statement", prose: "C" }], "insert-controls": [{ "include-all": {} }] }] } } }), { base: "https://example.org/p.json" });
  const customMembersGroup = customMembers.kind === "catalog" ? list<Obj>((customMembers.catalog as Obj).groups)[0] : {};
  check("PRR-032: the members of each included group", customMembers.kind === "catalog" && (customMembers.catalog as Obj).params === undefined && customMembersGroup.title === "S2" && customMembersGroup.class === "c2" && list<Obj>(customMembersGroup.params).map((p) => p.id).join() === "pc,pa,pb" && list<Obj>(customMembersGroup.props).map((p) => p.name).join() === "p-c,p-a,p-b" && list<Obj>(customMembersGroup.links).map((l) => l.href).join() === "https://example.org/c,https://example.org/a,https://example.org/b" && list<Obj>(customMembersGroup.parts).map((p) => p.prose).join() === "C,A,B" && list<Obj>(customMembersGroup.controls).map((c) => c.id).join() === "ac-1,ac-9" ? [] : [JSON.stringify(customMembers)]);
  serve("https://example.org/custom-excluded.json", "custom-excluded", catalog({ groups: [{ id: "g1", title: "Included", class: "c1", props: [{ name: "p-in", value: "1" }], controls: [{ id: "ac-1", title: "AC-1" }] }, { id: "g1", title: "Excluded", class: "c2", props: [{ name: "p-out", value: "2" }], controls: [{ id: "au-1", title: "AU-1" }] }] }));
  const customExcluded = run(profile({ imports: [{ href: "https://example.org/custom-excluded.json", "include-controls": [{ "with-ids": ["ac-1"] }] }], merge: { custom: { groups: [{ id: "g1", title: "Custom", "insert-controls": [{ "include-all": {} }] }] } } }), { base: "https://example.org/p.json" });
  const customExcludedGroups = customExcluded.kind === "catalog" ? list<Obj>((customExcluded.catalog as Obj).groups) : [];
  check("PRR-032: a group with the id that is not included", customExcludedGroups.length === 1 && customExcludedGroups[0].title === "Included" && customExcludedGroups[0].class === "c1" && list<Obj>(customExcludedGroups[0].props).map((p) => p.name).join() === "p-in" && list<Obj>(customExcludedGroups[0].controls).map((c) => c.id).join() === "ac-1" ? [] : [JSON.stringify(customExcluded)]);
  const noMatch = run(customProfile({ "insert-controls": [{ "include-controls": [{ "with-ids": ["xx-1"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-016.01: a selection with no match", noMatch.kind === "catalog" && (noMatch.catalog as Obj).controls === undefined ? [] : [JSON.stringify(noMatch)]);
  const childOnly = run(customProfile({ "insert-controls": [{ "include-controls": [{ "with-ids": ["ac-2.1"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-016.02: a selected child has no ancestor", childOnly.kind === "catalog" && list<Obj>((childOnly.catalog as Obj).controls).map((c) => c.id).join() === "ac-2.1" ? [] : [JSON.stringify(childOnly)]);
  const parentChild = run(customProfile({ "insert-controls": [{ "include-controls": [{ "with-ids": ["ac-2", "ac-2.1"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-047.01: a selected parent and child", parentChild.kind === "catalog" && JSON.stringify(list<Obj>((parentChild.catalog as Obj).controls)[0].controls).includes("ac-2.1") ? [] : [JSON.stringify(parentChild)]);
  const twiceSelected = run(customProfile({ "insert-controls": [{ "include-controls": [{ "with-ids": ["ac-1"] }] }, { "include-controls": [{ "with-ids": ["ac-1"] }] }] }), { base: "https://example.org/p.json" });
  check("PRR-047.02: two insert-controls select one control", twiceSelected.kind === "catalog" && list<Obj>((twiceSelected.catalog as Obj).controls).length === 2 ? [] : [JSON.stringify(twiceSelected)]);
  const ascending = run(customProfile({ "insert-controls": [{ "include-all": {}, order: "ascending" }] }), { base: "https://example.org/p.json" });
  check("PRR-033.01: ascending order", ascending.kind === "catalog" && list<Obj>((ascending.catalog as Obj).controls).map((c) => c.id).join() === "ac-1,ac-2,top" ? [] : [JSON.stringify(ascending)]);
  const caseOrder = run(profile({ imports: [{ href: "https://example.org/case.json", "include-all": {} }], merge: { custom: { "insert-controls": [{ "include-all": {}, order: "ascending" }] } } }), { base: "https://example.org/p.json" });
  serve("https://example.org/case.json", "case", catalog({ controls: [{ id: "ac-1", title: "a" }, { id: "AC-1", title: "A" }] }));
  const caseOrder2 = run(profile({ imports: [{ href: "https://example.org/case.json", "include-all": {} }], merge: { custom: { "insert-controls": [{ "include-all": {}, order: "ascending" }] } } }), { base: "https://example.org/p.json" });
  check("PRR-033.02: code point order", caseOrder2.kind === "catalog" && list<Obj>((caseOrder2.catalog as Obj).controls).map((c) => c.id).join() === "AC-1,ac-1" ? [] : [JSON.stringify(caseOrder2)]);
  void caseOrder;
  const noMerge = run(profile({ imports: [{ href: "https://example.org/grouped.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-017.01: no merge", noMerge.kind === "catalog" && (noMerge.catalog as Obj).groups === undefined && list<Obj>((noMerge.catalog as Obj).controls).length === 3 ? [] : [JSON.stringify(noMerge)]);

  // PRR-045 and PRR-018 to PRR-025: modify.
  const modifyCatalog = catalog({
    params: [{ id: "p1", label: "loose" }],
    controls: [
      {
        id: "ac-2",
        title: "AC-2",
        params: [{ id: "p1", label: "control" }],
        props: [{ name: "label", value: "x" }],
        links: [{ href: "#x", rel: "reference" }],
        parts: [{ id: "ac-2_smt", name: "statement", props: [{ name: "label", value: "y" }], prose: "old" }],
        controls: [{ id: "ac-2.1", title: "AC-2.1", props: [{ name: "label", value: "z" }] }],
      },
      { id: "ac-1", title: "AC-1", params: [{ id: "ac-1_prm_1", label: "one" }, { id: "p1", label: "other" }] },
    ],
  });
  serve("https://example.org/modify.json", "modify", modifyCatalog);
  const setLoose = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "p1", label: "changed" }] } }), { base: "https://example.org/p.json" });
  check("PRR-045.01: a loose param before a control param", setLoose.kind === "catalog" && list<Obj>((setLoose.catalog as Obj).params)[0].label === "changed" ? [] : [JSON.stringify(setLoose)]);
  const setControl = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "ac-1_prm_1", label: "changed" }] } }), { base: "https://example.org/p.json" });
  check("PRR-018.01: a param of a control", setControl.kind === "catalog" && JSON.stringify((setControl.catalog as Obj).controls).includes("changed") ? [] : [JSON.stringify(setControl)]);
  const setMissing = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "nope", label: "changed" }] } }), { base: "https://example.org/p.json" });
  check("PRR-018.02: no param with the id", setMissing.kind === "catalog" ? [] : [JSON.stringify(setMissing)]);
  const setFirst = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "p1", label: "changed" }] } }), { base: "https://example.org/p.json" });
  check("PRR-018.03: two params with one id", setFirst.kind === "catalog" && JSON.stringify(list<Obj>((setFirst.catalog as Obj).controls).find((c) => c.id === "ac-2")?.params).includes("control") ? [] : [JSON.stringify(setFirst)]);
  const replaceValues = run(profile({ imports: [{ href: "https://example.org/values.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "p", values: ["new"] }] } }), { base: "https://example.org/p.json" });
  serve("https://example.org/values.json", "values", catalog({ controls: [{ id: "ac-1", title: "AC-1", params: [{ id: "p", values: ["a", "b"] }] }] }));
  const replaceValues2 = run(profile({ imports: [{ href: "https://example.org/values.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "p", values: ["new"] }] } }), { base: "https://example.org/p.json" });
  check("PRR-019.01: a value replaces the values", replaceValues2.kind === "catalog" && JSON.stringify(list<Obj>(list<Obj>((replaceValues2.catalog as Obj).controls)[0].params)[0].values) === '["new"]' ? [] : [JSON.stringify(replaceValues2)]);
  void replaceValues;
  const propReplace = run(profile({ imports: [{ href: "https://example.org/props.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "p", props: [{ name: "x", value: "new", uuid: "u1" }] }] } }), { base: "https://example.org/p.json" });
  serve("https://example.org/props.json", "props", catalog({ controls: [{ id: "ac-1", title: "AC-1", params: [{ id: "p", props: [{ name: "x", value: "old", uuid: "00000000-0000-4000-8000-0000000000a1" }] }] }] }));
  const propReplace2 = run(profile({ imports: [{ href: "https://example.org/props.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "p", props: [{ name: "x", value: "new", uuid: "00000000-0000-4000-8000-0000000000a1" }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-019.02: a prop with the same uuid", propReplace2.kind === "catalog" && list<Obj>(list<Obj>(list<Obj>((propReplace2.catalog as Obj).controls)[0].params)[0].props).length === 1 ? [] : [JSON.stringify(propReplace2)]);
  void propReplace;
  const linkAdd = run(profile({ imports: [{ href: "https://example.org/links.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "p", links: [{ href: "#b", rel: "reference" }] }] } }), { base: "https://example.org/p.json" });
  serve("https://example.org/links.json", "links", catalog({ controls: [{ id: "ac-1", title: "AC-1", params: [{ id: "p", links: [{ href: "#a", rel: "reference" }] }] }] }));
  const linkAdd2 = run(profile({ imports: [{ href: "https://example.org/links.json", "include-all": {} }], modify: { "set-parameters": [{ "param-id": "p", links: [{ href: "#b", rel: "reference" }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-019.03: links add", linkAdd2.kind === "catalog" && list<Obj>(list<Obj>(list<Obj>((linkAdd2.catalog as Obj).controls)[0].params)[0].links).length === 2 ? [] : [JSON.stringify(linkAdd2)]);
  void linkAdd;
  const alter = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-1", adds: [{ links: [{ href: "#n", rel: "reference" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-020.01: an included control", alter.kind === "catalog" && JSON.stringify((alter.catalog as Obj).controls).includes("#n") ? [] : [JSON.stringify(alter)]);
  const alterMissing = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-9", adds: [{ links: [{ href: "#n" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-020.02: no included control with the id", alterMissing.kind === "catalog" ? [] : [JSON.stringify(alterMissing)]);
  const alterFirst = run(profile({ imports: [{ href: "https://example.org/dup.json", "include-all": {} }, { href: "https://example.org/dup.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-1", adds: [{ title: "first" }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-020.03: two controls with one id", alterFirst.kind === "catalog" && list<Obj>((alterFirst.catalog as Obj).controls).map((c) => c.title).join() === "first,AC-1" ? [] : [JSON.stringify(alterFirst)]);
  const starting = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ position: "starting", links: [{ href: "#new", rel: "reference" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-021.01: starting", starting.kind === "catalog" && list<Obj>(list<Obj>((starting.catalog as Obj).controls)[0].links).map((l) => l.href).join() === "#new,#x" ? [] : [JSON.stringify(starting)]);
  const ending = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ props: [{ name: "new", value: "1" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-021.02: no position", ending.kind === "catalog" && list<Obj>(list<Obj>((ending.catalog as Obj).controls)[0].props).map((p) => p.name).join() === "label,new" ? [] : [JSON.stringify(ending)]);
  const before = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ position: "before", parts: [{ name: "note", prose: "n" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-021.03: before", before.kind === "catalog" && list<Obj>(list<Obj>((before.catalog as Obj).controls)[0].parts)[0].name === "note" ? [] : [JSON.stringify(before)]);
  const partStart = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ position: "starting", parts: [{ name: "note", prose: "n" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-021.04: a part at the start", partStart.kind === "catalog" && list<Obj>(list<Obj>((partStart.catalog as Obj).controls)[0].parts)[0].name === "note" ? [] : [JSON.stringify(partStart)]);
  const inside = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2_smt", position: "starting", parts: [{ name: "note", prose: "n" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-023.01: inside the target", inside.kind === "catalog" && list<Obj>(list<Obj>(list<Obj>((inside.catalog as Obj).controls)[0].parts)[0].parts)[0].name === "note" ? [] : [JSON.stringify(inside)]);
  const noTarget = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "nope", parts: [{ name: "note" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-023.02: no object with the id", noTarget.kind === "catalog" && !JSON.stringify((noTarget.catalog as Obj).controls).includes("nope") ? [] : [JSON.stringify(noTarget)]);
  const duplicatePart = catalog({ controls: [{ id: "ac-1", title: "AC-1", parts: [{ id: "p1", name: "one" }, { id: "p1", name: "two" }] }] });
  serve("https://example.org/dup-part.json", "dup-part", duplicatePart);
  const duplicateTarget = run(profile({ imports: [{ href: "https://example.org/dup-part.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-1", adds: [{ "by-id": "p1", position: "starting", props: [{ name: "new", value: "1" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-023.03: two objects with one id", duplicateTarget.kind === "catalog" && list<Obj>(list<Obj>((duplicateTarget.catalog as Obj).controls)[0].parts)[0].props !== undefined && list<Obj>(list<Obj>((duplicateTarget.catalog as Obj).controls)[0].parts)[1].props === undefined ? [] : [JSON.stringify(duplicateTarget)]);
  const propStart = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2_smt", position: "starting", props: [{ name: "new", value: "1" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-034.01: a prop at the start of a part", propStart.kind === "catalog" && list<Obj>(list<Obj>(list<Obj>((propStart.catalog as Obj).controls)[0].parts)[0].props).map((p) => p.name).join() === "new,label" ? [] : [JSON.stringify(propStart)]);
  const afterPart = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2_smt", position: "after", parts: [{ name: "note", prose: "n" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-048.01: after the target", afterPart.kind === "catalog" && list<Obj>(list<Obj>((afterPart.catalog as Obj).controls)[0].parts).map((p) => p.name).join() === "statement,note" ? [] : [JSON.stringify(afterPart)]);
  const propAfter = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2_smt", position: "after", props: [{ name: "new", value: "1" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-048.02: a prop after a part", propAfter.kind === "catalog" && list<Obj>(list<Obj>((propAfter.catalog as Obj).controls)[0].props).map((p) => p.name).join() === "label,new" ? [] : [JSON.stringify(propAfter)]);
  const titleInside = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2_smt", position: "starting", title: "New" }] }] } }), { base: "https://example.org/p.json" });
  const titleInsideControl = titleInside.kind === "catalog" ? list<Obj>((titleInside.catalog as Obj).controls)[0] : {};
  check("PRR-052.01: a title inside a part", titleInsideControl.title === "AC-2" && list<Obj>(titleInsideControl.parts)[0].title === "New" ? [] : [JSON.stringify(titleInside)]);
  const titleParam = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "p1", position: "starting", title: "New", props: [{ name: "label", value: "1" }] }] }] } }), { base: "https://example.org/p.json" });
  const titleParamControl = titleParam.kind === "catalog" ? list<Obj>((titleParam.catalog as Obj).controls)[0] : {};
  check("PRR-052.02: a title for a param", titleParam.kind === "catalog" && titleParamControl.title === "AC-2" && list<Obj>(titleParamControl.params)[0].title === undefined && list<Obj>(list<Obj>(titleParamControl.params)[0].props).length === 1 ? [] : [JSON.stringify(titleParam)]);
  const titleAfter = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2_smt", position: "after", title: "New", parts: [{ name: "note", prose: "n" }] }] }] } }), { base: "https://example.org/p.json" });
  const titleAfterControl = titleAfter.kind === "catalog" ? list<Obj>((titleAfter.catalog as Obj).controls)[0] : {};
  check("PRR-052.03: a title after a part", titleAfterControl.title === "AC-2" && list<Obj>(titleAfterControl.parts).map((p) => p.name).join() === "statement,note" && list<Obj>(titleAfterControl.parts).every((p) => p.title === undefined) ? [] : [JSON.stringify(titleAfter)]);
  const titleEnding = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2_smt", position: "ending", title: "New", props: [{ name: "added", value: "1" }] }] }] } }), { base: "https://example.org/p.json" });
  const titleEndingControl = titleEnding.kind === "catalog" ? list<Obj>((titleEnding.catalog as Obj).controls)[0] : {};
  check("PRR-052: a title at the end of a part", titleEnding.kind === "catalog" && titleEndingControl.title === "AC-2" && list<Obj>(titleEndingControl.parts)[0].title === "New" && list<Obj>(list<Obj>(titleEndingControl.parts)[0].props).map((p) => p.name).join() === "label,added" ? [] : [JSON.stringify(titleEnding)]);
  const titleNested = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2.1", position: "starting", title: "New" }] }] } }), { base: "https://example.org/p.json" });
  const titleNestedControl = titleNested.kind === "catalog" ? list<Obj>((titleNested.catalog as Obj).controls)[0] : {};
  check("PRR-023.04: an add by id on a nested control", titleNested.kind === "catalog" && titleNestedControl.title === "AC-2" && list<Obj>(titleNestedControl.controls)[0].title === "New" ? [] : [JSON.stringify(titleNested)]);
  // PRR-023: the by-id of an add also names an object inside a nested control.
  const nestedPart = catalog({
    controls: [
      {
        id: "ac-2",
        title: "AC-2",
        controls: [
          {
            id: "ac-2.1",
            title: "AC-2.1",
            parts: [{ id: "ac-2.1_smt", name: "statement", prose: "old" }],
          },
        ],
      },
    ],
  });
  serve("https://example.org/nested-part.json", "nested-part", nestedPart);
  const nestedPartAdd = run(profile({ imports: [{ href: "https://example.org/nested-part.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2.1_smt", props: [{ name: "new", value: "1" }] }] }] } }), { base: "https://example.org/p.json" });
  const nestedPartControl = nestedPartAdd.kind === "catalog" ? list<Obj>((nestedPartAdd.catalog as Obj).controls)[0] : undefined;
  const nestedPartChild = list<Obj>(nestedPartControl?.controls)[0];
  const nestedPartTarget = list<Obj>(list<Obj>(nestedPartChild?.parts)[0]?.props);
  check(
    "PRR-023.04: an add by id to an object inside a nested control",
    nestedPartAdd.kind === "catalog" &&
      nestedPartControl?.title === "AC-2" &&
      list<Obj>(nestedPartChild?.props).length === 0 &&
      nestedPartTarget.map((p) => p.name).join() === "new"
      ? []
      : [JSON.stringify(nestedPartAdd)],
  );
  const nestedPartMissing = run(profile({ imports: [{ href: "https://example.org/nested-part.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", adds: [{ "by-id": "ac-2.1_smt_missing", props: [{ name: "new", value: "1" }] }] }] } }), { base: "https://example.org/p.json" });
  const nestedPartMissingChild =
    nestedPartMissing.kind === "catalog" ? list<Obj>(list<Obj>((nestedPartMissing.catalog as Obj).controls)[0]?.controls)[0] : undefined;
  check(
    "PRR-023.02: no object inside a nested control",
    nestedPartMissing.kind === "catalog" &&
      list<Obj>(nestedPartMissingChild?.props).length === 0 &&
      list<Obj>(list<Obj>(nestedPartMissingChild?.parts)[0]?.props).length === 0
      ? []
      : [JSON.stringify(nestedPartMissing)],
  );
  const nestedAlter = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2.1", adds: [{ props: [{ name: "new", value: "1" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-020.04: an alter of a nested control", nestedAlter.kind === "catalog" && JSON.stringify(list<Obj>(list<Obj>((nestedAlter.catalog as Obj).controls)[0].controls)[0].props).includes("new") ? [] : [JSON.stringify(nestedAlter)]);
  const nsRemove = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", removes: [{ "by-ns": OSCAL_NS, "by-item-name": "prop" }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-049.01: the default namespace", nsRemove.kind === "catalog" && list<Obj>((nsRemove.catalog as Obj).controls)[0].props === undefined ? [] : [JSON.stringify(nsRemove)]);
  const twoCriteria = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", removes: [{ "by-item-name": "prop", "by-class": "test" }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-049.02: two criteria", twoCriteria.kind === "catalog" && JSON.stringify((twoCriteria.catalog as Obj).controls).includes("label") ? [] : [JSON.stringify(twoCriteria)]);
  const removeProps = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", removes: [{ "by-item-name": "prop" }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-025.01: all props", removeProps.kind === "catalog" && list<Obj>((removeProps.catalog as Obj).controls)[0].props === undefined ? [] : [JSON.stringify(removeProps)]);
  const removeNone = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", removes: [{}] }] } }), { base: "https://example.org/p.json" });
  check("PRR-025.02: no criterion", removeNone.kind === "catalog" && JSON.stringify((removeNone.catalog as Obj).controls).includes("label") ? [] : [JSON.stringify(removeNone)]);
  const removeNested = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", removes: [{ "by-item-name": "prop" }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-025.03: a nested control", removeNested.kind === "catalog" && JSON.stringify(list<Obj>(list<Obj>((removeNested.catalog as Obj).controls)[0].controls)[0].props).includes("label") ? [] : [JSON.stringify(removeNested)]);
  const removeThenAdd = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", removes: [{ "by-id": "ac-2_smt" }], adds: [{ parts: [{ id: "ac-2_smt", name: "new" }] }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-039.01: a remove before an add", removeThenAdd.kind === "catalog" && list<Obj>(list<Obj>((removeThenAdd.catalog as Obj).controls)[0].parts).map((p) => p.name).join() === "new" ? [] : [JSON.stringify(removeThenAdd)]);

  // PRR-026 to PRR-030: metadata, back-matter, and pruning.
  const smallCatalog = catalog({ controls: [{ id: "ac-1", title: "AC-1" }] });
  serve("https://example.org/small.json", "small", smallCatalog);
  const smallProfile = profile({ uuid: "00000000-0000-4000-8000-000000000001", imports: [{ href: "https://example.org/small.json", "include-all": {} }] }, { title: "P", "last-modified": "2024-01-02T03:04:05Z", version: "1", "oscal-version": "1.2.3" });
  const small = run({ profile: smallProfile }, { base: "https://example.org/p/profile.json", timestamp: "2026-01-02T00:00:00Z" });
  check("PRR-026.04: the uuid of a small catalog", small.kind === "catalog" && (small.catalog as Obj).uuid === "5baeecf4-8287-5d31-8cdf-cba771b23982" ? [] : [JSON.stringify(small)]);
  const small2 = run({ profile: smallProfile }, { base: "https://example.org/p/profile.json", timestamp: "2026-01-02T00:00:00Z" });
  check("PRR-026.01: the same resolution gives the same uuid", small.kind === "catalog" && small2.kind === "catalog" && (small.catalog as Obj).uuid === (small2.catalog as Obj).uuid ? [] : [JSON.stringify(small2)]);
  const small3 = run({ profile: smallProfile }, { base: "https://example.org/p/profile.json", timestamp: "2026-01-03T00:00:00Z" });
  check("PRR-026.02: the timestamp changes the uuid", small3.kind === "catalog" && (small3.catalog as Obj).uuid !== (small.kind === "catalog" ? (small.catalog as Obj).uuid : undefined) ? [] : [JSON.stringify(small3)]);
  const otherProfile = profile({ imports: [{ href: "https://example.org/other-control.json", "include-all": {} }] });
  serve("https://example.org/other-control.json", "other-control", catalog({ controls: [{ id: "ac-2", title: "AC-2" }] }));
  const other = run({ profile: otherProfile }, { base: "https://example.org/p.json" });
  check("PRR-026.03: other content gives another uuid", other.kind === "catalog" && (other.catalog as Obj).uuid !== (basic.kind === "catalog" ? (basic.catalog as Obj).uuid : undefined) ? [] : [JSON.stringify(other)]);
  const versioned = run(profile({ imports: [{ href: "https://example.org/v110.json", "include-all": {} }] }, { ...metadata, "oscal-version": "1.2.3" }), { base: "https://example.org/p.json" });
  serve("https://example.org/v110.json", "v110", catalog({}, { ...metadata, "oscal-version": "1.1.0" }));
  const versioned2 = run(profile({ imports: [{ href: "https://example.org/v110.json", "include-all": {} }] }, { ...metadata, "oscal-version": "1.2.3" }), { base: "https://example.org/p.json" });
  check("PRR-027.01: the most recent minor version", versioned2.kind === "catalog" && asObj((versioned2.catalog as Obj).metadata)?.["oscal-version"] === "1.2.3" ? [] : [JSON.stringify(versioned2)]);
  void versioned;
  const capped = run(profile({ imports: [{ href: "https://example.org/v130.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  serve("https://example.org/v130.json", "v130", catalog({}, { ...metadata, "oscal-version": "1.3.0" }));
  const capped2 = run(profile({ imports: [{ href: "https://example.org/v130.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-027.02: a version that is more recent than the binding", capped2.kind === "catalog" && asObj((capped2.catalog as Obj).metadata)?.["oscal-version"] === RELEASE ? [] : [JSON.stringify(capped2)]);
  void capped;
  const patched = run(profile({ imports: [{ href: "https://example.org/v120.json", "include-all": {} }] }, { ...metadata, "oscal-version": "1.2.0" }), { base: "https://example.org/p.json" });
  serve("https://example.org/v120.json", "v120", catalog({}, { ...metadata, "oscal-version": "1.2.3" }));
  const patched2 = run(profile({ imports: [{ href: "https://example.org/v120.json", "include-all": {} }] }, { ...metadata, "oscal-version": "1.2.0" }), { base: "https://example.org/p.json" });
  check("PRR-027.03: a later patch version", patched2.kind === "catalog" && asObj((patched2.catalog as Obj).metadata)?.["oscal-version"] === "1.2.3" ? [] : [JSON.stringify(patched2)]);
  void patched;
  const badVersion = run(profile({ imports: [{ href: "https://example.org/vbad.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  serve("https://example.org/vbad.json", "vbad", catalog({}, { ...metadata, "oscal-version": "1.0.0-rc2" }));
  const badVersion2 = run(profile({ imports: [{ href: "https://example.org/vbad.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-027.04: a version that is not numeric", badVersion2.kind === "catalog" && asObj((badVersion2.catalog as Obj).metadata)?.["oscal-version"] === RELEASE ? [] : [JSON.stringify(badVersion2)]);
  void badVersion;
  /** The `oscal-version` of the result, or the failure, for a profile with `own` that imports a catalog with `imported`. */
  let versionCases = 0;
  const versionOf = (own: string, imported: string, options: { members?: Obj; yaml?: boolean; text?: string } = {}) => {
    const uri = `https://example.org/version-case-${versionCases++}.json`;
    serve(uri, `version-case-${versionCases}`, options.text ?? catalog(options.members, { ...metadata, "oscal-version": imported }));
    const r = run(profile({ imports: [{ href: uri, "include-all": {} }] }, { ...metadata, "oscal-version": own }), { base: "https://example.org/p.json", yaml: options.yaml });
    return r.kind === "catalog" ? asObj((r.catalog as Obj).metadata)?.["oscal-version"] : `${r.kind}: ${r.kind === "error" ? r.category : ""}`;
  };
  check("PRR-027.05: no comparable value", equal(versionOf("abc", "1.0.0-rc2"), RELEASE));
  check("PRR-027.06: a leading zero", equal(versionOf("1.1.0", "1.02.0"), "1.1.0"));
  check("PRR-027.07: numeric order", equal(versionOf("1.1.9", "1.1.10"), "1.1.10"));
  check("PRR-027: a number above the safe integer range", equal(versionOf("1.9007199254740992.0", "1.9007199254740993.0"), RELEASE));
  check("PRR-027: numbers above the safe integer range keep their order", equal(versionOf("1.1.9007199254740992", "1.1.9007199254740993"), "1.1.9007199254740993"));
  check("PRR-027: a value of more digits is larger", equal(versionOf("1.0.99999999999999999999", "1.0.100000000000000000000"), "1.0.100000000000000000000"));
  const major = run({ profile: profile({}, { ...metadata, "oscal-version": "2.0.0" }) }, { base: "https://example.org/p.json" });
  check("PRR-041.01: another major version", major.kind === "error" && major.category === "resolution-error" ? [] : [JSON.stringify(major)]);
  check("PRR-041.02: an imported document of another major version", equal(versionOf(RELEASE, "2.0.0"), "error: resolution-error"));
  check("PRR-041.03: a value that is not comparable", equal(versionOf("2.0.0-rc1", RELEASE), "error: resolution-error"));
  check("PRR-041: the own major version takes precedence over an import parse error", equal(versionOf("2.0.0-rc1", RELEASE, { members: { "unknown-field": "x" } }), "error: resolution-error"));
  check("PRR-041: the own major version takes precedence over a malformed import", equal(versionOf("2.0.0-rc1", RELEASE, { text: "x" }), "error: resolution-error"));
  check("PRR-041.04: an imported document that fails the schema, as JSON", equal(versionOf(RELEASE, "2.0.0", { members: { "unknown-field": "x" } }), "error: resolution-error"));
  const yamlText = JSON.stringify(catalog({ "unknown-field": "x" }, { ...metadata, "oscal-version": "2.0.0" }));
  check("PRR-041.04: an imported document that fails the schema, as YAML", equal(versionOf(RELEASE, "2.0.0", { yaml: true, text: `# YAML\n{"catalog": ${yamlText}}` }), "error: resolution-error"));
  check("PRR-041: an imported document of the active release that fails the schema is a parse error", equal(versionOf(RELEASE, RELEASE, { members: { "unknown-field": "x" } }), "error: parse-error"));
  const withBase = run({ profile: profile() }, { base: "https://example.org/p/profile.json" });
  check("PRR-035.01: a base URI", withBase.kind === "catalog" && JSON.stringify(asObj((withBase.catalog as Obj).metadata)?.links) === JSON.stringify([{ href: "https://example.org/p/profile.json", rel: "source-profile" }]) ? [] : [JSON.stringify(withBase)]);
  const noBase = run({ profile: profile({ uuid: "11111111-1111-4111-8111-111111111111" }) }, {});
  check("PRR-035.02: no base URI", noBase.kind === "catalog" && JSON.stringify(asObj((noBase.catalog as Obj).metadata)?.props) === JSON.stringify([{ name: "source-profile-uuid", value: "11111111-1111-4111-8111-111111111111" }]) ? [] : [JSON.stringify(noBase)]);
  const role = { id: "role", title: "Role", props: [{ name: "keep", value: "always" }] };
  serve("https://example.org/roles.json", "roles", catalog({}, { ...metadata, roles: [role] }));
  const roles = run(profile({ imports: [{ href: "https://example.org/roles.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-036.01: a role with keep always", roles.kind === "catalog" && JSON.stringify(asObj((roles.catalog as Obj).metadata)?.roles) === JSON.stringify([role]) ? [] : [JSON.stringify(roles)]);
  const metadataKeys = run(profile({ imports: [{ href: "https://example.org/c.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-028.01: the members of the metadata", metadataKeys.kind === "catalog" && Object.keys(asObj((metadataKeys.catalog as Obj).metadata) ?? {}).sort().join() === "last-modified,links,oscal-version,title,version" ? [] : [JSON.stringify(metadataKeys)]);
  const resources = [
    { uuid: "00000000-0000-4000-8000-0000000000a1", title: "A" },
    { uuid: "00000000-0000-4000-8000-0000000000a2", title: "B" },
  ];
  const resourceLinks = (uuids: string[]) => [{ id: "ac-1", title: "AC-1", links: uuids.map((uuid) => ({ href: `#${uuid}`, rel: "reference" })) }];
  serve("https://example.org/res-a.json", "res-a", catalog({ controls: resourceLinks([resources[0].uuid, resources[1].uuid]), "back-matter": { resources } }, metadata));
  serve("https://example.org/res-b.json", "res-b", catalog({ controls: resourceLinks([resources[1].uuid]), "back-matter": { resources: [resources[1]] } }, metadata));
  const resourceOrder = run(profile({ imports: [{ href: "https://example.org/res-a.json", "include-all": {} }, { href: "https://example.org/res-b.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-029.01: the order of the resources", resourceOrder.kind === "catalog" && list<Obj>(asObj((resourceOrder.catalog as Obj)["back-matter"])?.resources).map((r) => r.title).join() === "A,B" ? [] : [JSON.stringify(resourceOrder)]);
  serve("https://example.org/res-c.json", "res-c", catalog({ controls: resourceLinks([resources[1].uuid]), "back-matter": { resources: [{ uuid: resources[1].uuid, title: "C" }] } }, metadata));
  const resourceReplace = run(profile({ imports: [{ href: "https://example.org/res-a.json", "include-all": {} }, { href: "https://example.org/res-c.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-029.02: a resource with the same uuid", resourceReplace.kind === "catalog" && list<Obj>(asObj((resourceReplace.catalog as Obj)["back-matter"])?.resources).map((r) => r.title).join() === "A,C" ? [] : [JSON.stringify(resourceReplace)]);
  const keepResource = { uuid: "00000000-0000-4000-8000-0000000000a3", title: "Keep", props: [{ name: "keep", value: "always" }] };
  serve("https://example.org/res-keep.json", "res-keep", catalog({ "back-matter": { resources: [keepResource] } }, metadata));
  serve("https://example.org/res-drop.json", "res-drop", catalog({ "back-matter": { resources: [{ uuid: keepResource.uuid, title: "Drop" }] } }, metadata));
  const resourceKeep = run(profile({ imports: [{ href: "https://example.org/res-keep.json", "include-all": {} }, { href: "https://example.org/res-drop.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-029.03: a resource with keep always", resourceKeep.kind === "catalog" && list<Obj>(asObj((resourceKeep.catalog as Obj)["back-matter"])?.resources).map((r) => r.title).join() === "Keep" ? [] : [JSON.stringify(resourceKeep)]);
  const keepBoth = { uuid: keepResource.uuid, title: "Keep2", props: [{ name: "keep", value: "always" }] };
  serve("https://example.org/res-keep2.json", "res-keep2", catalog({ "back-matter": { resources: [keepBoth] } }, metadata));
  const resourceBoth = run(profile({ imports: [{ href: "https://example.org/res-keep.json", "include-all": {} }, { href: "https://example.org/res-keep2.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-029.04: both resources with keep always", resourceBoth.kind === "catalog" && list<Obj>(asObj((resourceBoth.catalog as Obj)["back-matter"])?.resources).map((r) => r.title).join() === "Keep2" ? [] : [JSON.stringify(resourceBoth)]);
  const marker = run(profile({ imports: [{ href: "https://example.org/marker.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  serve("https://example.org/marker.json", "marker", catalog({ params: [{ id: "p1", label: "P" }], controls: [{ id: "ac-1", title: "AC-1", parts: [{ name: "statement", prose: "{{ insert: param, p1 }}" }] }] }));
  const marker2 = run(profile({ imports: [{ href: "https://example.org/marker.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-038.01: an insert marker keeps a loose param", marker2.kind === "catalog" && list<Obj>((marker2.catalog as Obj).params).length === 1 ? [] : [JSON.stringify(marker2)]);
  void marker;
  // PRR-038.04: the `value` of a `prop` is not a markup value, so its insert marker keeps no param.
  serve("https://example.org/marker-prop.json", "marker-prop", catalog({ params: [{ id: "p1", label: "P1" }], controls: [{ id: "ac-1", title: "AC-1", props: [{ name: "marker", ns: "https://example.org/ns", value: "{{ insert: param, p1 }}" }] }] }));
  const markerProp = run(profile({ imports: [{ href: "https://example.org/marker-prop.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-038.04: an insert marker in a non-markup string", markerProp.kind === "catalog" && (markerProp.catalog as Obj).params === undefined ? [] : [JSON.stringify(markerProp)]);
  // PRR-038.05: the markup-typed members of the vendored schema are the eight names that the catalog model reaches.
  const markupNamesOfRelease = [...markupMembers()].sort().join();
  const wantMarkupNames = ["choice", "description", "label", "prose", "remarks", "text", "title", "usage"].join();
  check("PRR-038.05: the markup members of the vendored schema", markupNamesOfRelease === wantMarkupNames ? [] : [`want ${wantMarkupNames}, got ${markupNamesOfRelease}`]);
  const throwsWith = (action: () => unknown, text: string): string[] => {
    try {
      action();
    } catch (error) {
      return error instanceof Error && error.message.includes(text) ? [] : [`want an error that names ${text}, got ${String(error)}`];
    }
    return [`want an error that names ${text}, got none`];
  };
  const markupLine = { $ref: "#/definitions/MarkupLineDatatype" };
  check(
    "PRR-038: a member name with two types fails",
    throwsWith(
      () =>
        markupMembersOf({
          definitions: {
            [CATALOG_DEFINITION]: { type: "object", properties: { note: markupLine, other: { $ref: "#/definitions/other" } } },
            other: { type: "object", properties: { note: { type: "string" } } },
          },
        }),
      "note",
    ),
  );
  check("PRR-038: a schema without the catalog definition fails", throwsWith(() => markupMembersOf({ definitions: {} }), CATALOG_DEFINITION));
  const directStrings: PrunableString[] = [];
  stringsOf({ prose: "A", props: [{ value: "B" }] }, "other", directStrings);
  check(
    "PRR-038: a markup member and a non-markup member are distinguished in object strings",
    equal(directStrings, [
      { text: "A", markup: true },
      { text: "B", markup: false },
    ]),
  );
  serve(
    "https://example.org/marker-choice.json",
    "marker-choice",
    catalog({
      params: [{ id: "p1", label: "P1" }],
      controls: [
        {
          id: "ac-1",
          title: "AC-1",
          params: [{ id: "local", select: { choice: ["{{ insert: param, p1 }}"] } }],
        },
      ],
    }),
  );
  const markerChoice = run(profile({ imports: [{ href: "https://example.org/marker-choice.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-038: an insert marker in a markup array keeps a loose param", markerChoice.kind === "catalog" && list<Obj>((markerChoice.catalog as Obj).params).length === 1 ? [] : [JSON.stringify(markerChoice)]);
  serve(
    "https://example.org/marker-values.json",
    "marker-values",
    catalog({
      params: [{ id: "p1", label: "P1" }],
      controls: [{ id: "ac-1", title: "AC-1", params: [{ id: "local", values: ["{{ insert: param, p1 }}"] }] }],
    }),
  );
  const markerValues = run(profile({ imports: [{ href: "https://example.org/marker-values.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-038: an insert marker in a non-markup array does not keep a loose param", markerValues.kind === "catalog" && (markerValues.catalog as Obj).params === undefined ? [] : [JSON.stringify(markerValues)]);
  serve(
    "https://example.org/hash-prop.json",
    "hash-prop",
    catalog({
      params: [{ id: "p1", label: "P1" }],
      controls: [{ id: "ac-1", title: "AC-1", props: [{ name: "reference", ns: "https://example.org/ns", value: "#p1" }] }],
    }),
  );
  const hashProp = run(profile({ imports: [{ href: "https://example.org/hash-prop.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-038: a hash reference in a non-markup string keeps a loose param", hashProp.kind === "catalog" && list<Obj>((hashProp.catalog as Obj).params).length === 1 ? [] : [JSON.stringify(hashProp)]);
  check(
    "PRR-038: a schema reference without a target fails",
    throwsWith(
      () =>
        markupMembersOf({
          definitions: {
            [CATALOG_DEFINITION]: { properties: { broken: { $ref: "#/definitions/missing" } } },
          },
        }),
      "#/definitions/missing",
    ),
  );
  const combined = markupMembersOf({
    definitions: {
      [CATALOG_DEFINITION]: {
        anyOf: [
          { properties: { fromAnyOf: { $ref: "#/definitions/indirect" } } },
          { properties: { plain: { type: "string" } } },
        ],
        oneOf: [{ properties: { fromOneOf: { type: "array", items: markupLine } } }],
      },
      indirect: { allOf: [{ $ref: "#/definitions/MarkupMultilineDatatype" }] },
      MarkupMultilineDatatype: { type: "string" },
    },
  });
  check("PRR-038: the walk follows anyOf and oneOf members", equal([...combined].sort(), ["fromAnyOf", "fromOneOf"]));
  const removedRef = run(profile({ imports: [{ href: "https://example.org/removed-ref.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  serve("https://example.org/removed-ref.json", "removed-ref", catalog({ params: [{ id: "p1", label: "P" }, { id: "p2", label: "unused", props: [{ name: "ref", value: "#p1" }] }], controls: [{ id: "ac-1", title: "AC-1" }] }));
  const removedRef2 = run(profile({ imports: [{ href: "https://example.org/removed-ref.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-038.02: a reference in a removed object", removedRef2.kind === "catalog" && (removedRef2.catalog as Obj).params === undefined ? [] : [JSON.stringify(removedRef2)]);
  void removedRef;
  const longest = run(profile({ imports: [{ href: "https://example.org/longest.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  serve("https://example.org/longest.json", "longest", catalog({ params: [{ id: "ac-1", label: "P" }], controls: [{ id: "ac-1", title: "AC-1" }, { id: "ac-10", title: "AC-10", parts: [{ name: "statement", prose: "#ac-10" }] }] }));
  const longest2 = run(profile({ imports: [{ href: "https://example.org/longest.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-038.03: the longest identifier", longest2.kind === "catalog" && (longest2.catalog as Obj).params === undefined ? [] : [JSON.stringify(longest2)]);
  void longest;
  const pair = run(profile({ imports: [{ href: "https://example.org/pair.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  serve("https://example.org/pair.json", "pair", catalog({ params: [{ id: "p1", label: "P1", links: [{ href: "#p2", rel: "reference" }] }, { id: "p2", label: "P2", links: [{ href: "#p1", rel: "reference" }] }], controls: [{ id: "ac-1", title: "AC-1" }] }));
  const pair2 = run(profile({ imports: [{ href: "https://example.org/pair.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-046.01: two unused objects that reference each other", pair2.kind === "catalog" && (pair2.catalog as Obj).params === undefined ? [] : [JSON.stringify(pair2)]);
  void pair;
  const unused = run(profile({ imports: [{ href: "https://example.org/unused.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  serve("https://example.org/unused.json", "unused", catalog({ params: [{ id: "p1", label: "P" }], controls: [{ id: "ac-1", title: "AC-1", props: [{ name: "x", value: "y" }] }] }));
  const unused2 = run(profile({ imports: [{ href: "https://example.org/unused.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-030.01: an unused loose param", unused2.kind === "catalog" && (unused2.catalog as Obj).params === undefined ? [] : [JSON.stringify(unused2)]);
  check("PRR-030.03: a prop is not in the scope", unused2.kind === "catalog" && JSON.stringify((unused2.catalog as Obj).controls).includes("props") ? [] : [JSON.stringify(unused2)]);
  void unused;
  const keepGroup = run(profile({ imports: [{ href: "https://example.org/keep-group.json", "include-all": {} }], merge: { "as-is": true } }), { base: "https://example.org/p.json" });
  serve("https://example.org/keep-group.json", "keep-group", catalog({ groups: [{ id: "g", title: "G", props: [{ name: "keep", value: "always" }] }] }));
  const keepGroup2 = run(profile({ imports: [{ href: "https://example.org/keep-group.json", "include-all": {} }], merge: { "as-is": true } }), { base: "https://example.org/p.json" });
  check("PRR-030.02: a group with keep always", keepGroup2.kind === "catalog" && list<Obj>((keepGroup2.catalog as Obj).groups).map((g) => g.id).join() === "g" ? [] : [JSON.stringify(keepGroup2)]);
  void keepGroup;
  const emptied = run(profile({ imports: [{ href: "https://example.org/modify.json", "include-all": {} }], modify: { alters: [{ "control-id": "ac-2", removes: [{ "by-item-name": "prop" }] }] } }), { base: "https://example.org/p.json" });
  check("PRR-037.01: the last prop", emptied.kind === "catalog" && list<Obj>((emptied.catalog as Obj).controls)[0].props === undefined ? [] : [JSON.stringify(emptied)]);
  const emptyBack = run(profile({ imports: [{ href: "https://example.org/unused-res.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  serve("https://example.org/unused-res.json", "unused-res", catalog({ "back-matter": { resources: [{ uuid: "00000000-0000-4000-8000-0000000000b1", title: "unused" }] } }, metadata));
  const emptyBack2 = run(profile({ imports: [{ href: "https://example.org/unused-res.json", "include-all": {} }] }), { base: "https://example.org/p.json" });
  check("PRR-037.02: the last resource", emptyBack2.kind === "catalog" && (emptyBack2.catalog as Obj)["back-matter"] === undefined ? [] : [JSON.stringify(emptyBack2)]);
  void emptyBack;

  // Cases that no scenario states.
  const base = "https://example.org/p.json";
  const all = (href: string) => ({ href, "include-all": {} });
  const resultOf = (r: ProfileResolution): Obj => (r.kind === "catalog" ? (r.catalog as Obj) : {});
  const embedded = "00000000-0000-4000-8000-0000000000c1";
  const embed = (resource: Obj) => profile({ imports: [all(`#${embedded}`)], "back-matter": { resources: [{ uuid: embedded, ...resource }] } });
  const inner = { profile: profile({ uuid: "00000000-0000-4000-8000-0000000000c2", imports: [all("https://example.org/small.json")] }) };
  const fromBase64 = run(embed({ base64: { value: Buffer.from(JSON.stringify(inner)).toString("base64"), "media-type": "application/json" } }), { base });
  check("PRR-040: a base64 profile has no retrieval URI", list<Obj>(resultOf(fromBase64).controls).length === 1 ? [] : [JSON.stringify(fromBase64)]);
  const rlinkSelf = run(embed({ rlinks: [{ href: "p.json" }] }), { base });
  check("PRR-042: an rlink that gives a tracked URI", rlinkSelf.kind === "error" && rlinkSelf.category === "resolution-error" && rlinkSelf.requests.length === 0 ? [] : [JSON.stringify(rlinkSelf)]);
  serve("https://example.org/astral.json", "astral", catalog({ controls: [{ id: "\u{1D400}", title: "astral" }] }));
  serve("https://example.org/wide.json", "wide", catalog({ controls: [{ id: "Ａ", title: "wide" }] }));
  const ordered = (order: string) =>
    list<Obj>(resultOf(run(profile({ imports: [all("https://example.org/astral.json"), all("https://example.org/wide.json")], merge: { custom: { "insert-controls": [{ "include-all": {}, order }] } } }), { base })).controls).map((c) => c.title);
  check("PRR-033: ascending order across imports, by code point", equal(ordered("ascending"), ["wide", "astral"]));
  check("PRR-033: descending order across imports, by code point", equal(ordered("descending"), ["astral", "wide"]));
  // The selectors add the second `ac-1` of the document to the selection before the first one.
  serve("https://example.org/equal-late.json", "equal-late", catalog({ controls: [{ id: "ac-1", title: "First" }, { id: "p", title: "P", controls: [{ id: "ac-1", title: "Second" }] }] }));
  const lateSelected = (order: string) =>
    list<Obj>(resultOf(run(profile({ imports: [all("https://example.org/equal-late.json")], merge: { custom: { "insert-controls": [{ "include-controls": [{ "with-ids": ["p"], "with-child-controls": "yes" }, { "with-ids": ["ac-1"] }], "exclude-controls": [{ "with-ids": ["p"] }], order }] } } }), { base })).controls).map((c) => c.title);
  check("PRR-033: equal identifiers keep their keep order in ascending order", equal(lateSelected("ascending"), ["First", "Second"]));
  check("PRR-033: equal identifiers keep their keep order in descending order", equal(lateSelected("descending"), ["First", "Second"]));
  serve("https://example.org/nested-keep.json", "nested-keep", catalog({ groups: [{ id: "outer", title: "O", groups: [{ id: "inner", title: "I", props: [{ name: "keep", value: "always" }] }] }] }));
  const nestedKeep = run(profile({ imports: [all("https://example.org/nested-keep.json")], merge: { "as-is": true } }), { base });
  check("PRR-014: a nested group with keep always", list<Obj>(list<Obj>(resultOf(nestedKeep).groups)[0]?.groups)[0]?.id === "inner" ? [] : [JSON.stringify(nestedKeep)]);
  serve("https://example.org/param-prop.json", "param-prop", catalog({ controls: [{ id: "ac-1", title: "AC-1", params: [{ id: "p", label: "l", props: [{ name: "label", value: "v" }], links: [{ href: "https://example.org/x", rel: "reference" }] }] }] }));
  const paramProp = run(profile({ imports: [all("https://example.org/param-prop.json")], modify: { alters: [{ "control-id": "ac-1", removes: [{ "by-item-name": "prop" }, { "by-item-name": "link" }] }] } }), { base });
  check("PRR-025: the props and links of a param", equal(list<Obj>(list<Obj>(resultOf(paramProp).controls)[0]?.params)[0], { id: "p", label: "l" }));

  // PRR-026: the provenance of the namespace, and the spec text that states it.
  const namespaceUrl = "https://oscalregistry.org/ns/oscal/resolved-catalog";
  const urlNamespace = "6ba7b811-9dad-11d1-80b4-00c04fd430c8";
  const provenance = fs.readFileSync("docs/resolved-catalog-uuid.md", "utf8");
  const specPath = fs.existsSync("openspec/specs/profile-resolution/spec.md")
    ? "openspec/specs/profile-resolution/spec.md"
    : "openspec/changes/add-profile-resolution/specs/profile-resolution/spec.md";
  const specText = fs.readFileSync(specPath, "utf8");
  check("PRR-026: the namespace provenance", [
    uuidV5(urlNamespace, namespaceUrl) === RESOLVED_CATALOG_NAMESPACE ? undefined : `the namespace is not the UUIDv5 of ${namespaceUrl}`,
    provenance.includes(namespaceUrl) && provenance.includes(RESOLVED_CATALOG_NAMESPACE) ? undefined : "the provenance file does not name the URL and the namespace",
    specText.includes(RESOLVED_CATALOG_NAMESPACE) ? undefined : "the spec text does not name the namespace",
  ].filter((problem): problem is string => problem !== undefined));

  console.log(`\n${failed ? 1 : 0}`);
  return failed ? 1 : 0;
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.includes("--self-test");
if (invokedDirectly) process.exit(selfTest());