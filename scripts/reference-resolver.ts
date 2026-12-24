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
 * The reference resolver of the store (reference-resolution capability, REF-001 to REF-011 and REF-013 to REF-016; design.md
 * of the add-reference-resolution change, D9). The corpus checker uses it to prove each `resolve-import`,
 * `resolve-link` and `resolve-document-link` case without a binding. The contract does not require a binding to resolve a reference this way, and the
 * archive does not ship this file.
 *
 * `resolveReference` takes the parsed document, the Normalized Path (RFC 9535) of the reference, the base URI or
 * `undefined`, the resolver table (design.md, D7), and the YAML flag. A path that ends with `['href']` is an import
 * reference. Another path is the location of a `link`. The function returns one of these:
 *
 * 1. For an import: the parsed target, the base URI of the target (REF-010), and the URIs that it gave to the resolver, in order.
 * 2. For a link: the resource that it names, and no URI (REF-011).
 * 3. An error category (ERR-001) with a message, and the URIs that it gave to the resolver.
 *
 * `resolveDocumentLink` takes the same arguments, with the Normalized Path of a `link`. It returns the result of an
 * import (REF-016), or an error category.
 *
 * Choices of this reference that the spec leaves open:
 *
 * 1. The resolver table maps an absolute URI to `{ input, retrieval-uri? }` (the bytes of a corpus file) or to
 *    `{ category }` (`not-found` or `read-error`). A URI that is not in the table gives not-found. The `read` argument
 *    gives the bytes of a corpus file for the `input` of an entry.
 * 2. A URI reference is split with the expression of RFC 3986, Appendix B, and resolved by RFC 3986, Section 5.2, in
 *    strict mode. The base URI and each retrieval URI must also match the production `URI` (REF-002, REF-010). An `href` is
 *    not checked for its characters, so a spelling error reaches the resolver, which reports not-found.
 * 3. The reference supports the hash algorithm SHA-256 only. It reports an integrity error for a hash of each other
 *    algorithm (REF-008).
 * 4. The reference reads the parse (REF-009) as the corpus checker does: strict JSON (`parseStrict`), the reference YAML
 *    reader, and the complete schema.
 *
 *   npm run reference-resolver:self-test     run the self-test
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import { isIPv6 } from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { DOMParser } from "@xmldom/xmldom";
import type { ValidateFunction } from "ajv";

import { parseStrict } from "./canonical-json.js";
import type { ConstraintManifest } from "./constraints-lib.js";
import { run } from "./jsonpath.js";
import { allNodes, loadDoc, parseMetapath, selectNodes, type Expr } from "./metapath.js";
import { loadModel, type Def, type Model } from "./metaschema.js";
import { declaredVersion, versionFault } from "./oscal-version.js";
import { documentValidator, readYaml } from "./yaml-reader.js";

const RELEASE = fs.readFileSync("VERSION", "utf8").trim().split("+oscal.")[1];
const CORPUS = `corpus/${RELEASE}`;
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
/** The JSON key that holds each import, and the name of the import assembly in the metaschema. */
const IMPORT_KEYS: Record<string, string> = {
  imports: "import",
  "import-profile": "import-profile",
  "import-ssp": "import-ssp",
  "import-ap": "import-ap",
  "import-component-definitions": "import-component-definition",
};

/** One entry of the resolver table of a case (design.md, D7). */
export type TableEntry = { input: string; "retrieval-uri"?: string } | { category: "not-found" | "read-error" };
export type ResolverTable = Record<string, TableEntry>;

export type Category = "reference-error" | "integrity-error" | "not-found" | "read-error" | "access-error" | "parse-error" | "document-type-mismatch";

export type Resolution =
  | { kind: "import"; target: unknown; /** The JSON text of the target. For YAML, it is the text that YML-005 reads. */ json: string; baseUri: string | null; requests: string[] }
  | { kind: "link"; resource: unknown; requests: string[] }
  | {
      kind: "error";
      category: Category;
      message: string;
      requests: string[];
      /** PRS-027: the declared version of the target, for a `parse-error` of a target whose declared version is not the active release. */
      version?: string;
    };

// ---------------------------------------------------------------------------------------------------------------
// RFC 3986

interface Reference {
  scheme?: string;
  authority?: string;
  path: string;
  query?: string;
  fragment?: string;
}

/** RFC 3986, Appendix B. A group that the text does not match is undefined, and one that it matches empty is "". */
const APPENDIX_B = /^(?:([^:/?#]+):)?(?:\/\/([^/?#]*))?([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/s;

function split(text: string): Reference {
  const m = APPENDIX_B.exec(text)!;
  return { scheme: m[1], authority: m[2], path: m[3], query: m[4], fragment: m[5] };
}

const PCT = "%[0-9A-Fa-f]{2}";
const PCHAR = `(?:[A-Za-z0-9\\-._~!$&'()*+,;=:@]|${PCT})`;
const SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*$/;
const PATH = new RegExp(`^(?:${PCHAR}|/)*$`);
const QUERY = new RegExp(`^(?:${PCHAR}|[/?])*$`);
const USERINFO = new RegExp(`^(?:[A-Za-z0-9\\-._~!$&'()*+,;=:]|${PCT})*$`);
const REG_NAME = new RegExp(`^(?:[A-Za-z0-9\\-._~!$&'()*+,;=]|${PCT})*$`);
const IP_FUTURE = /^v[0-9A-Fa-f]+\.[A-Za-z0-9\-._~!$&'()*+,;=:]+$/;

function validAuthority(authority: string): boolean {
  const at = authority.indexOf("@");
  if (at >= 0 && !USERINFO.test(authority.slice(0, at))) return false;
  const rest = authority.slice(at + 1);
  const port = /:([0-9]*)$/.exec(rest);
  const host = port ? rest.slice(0, port.index) : rest;
  if (host.startsWith("[")) return host.endsWith("]") && ((inner) => (!inner.includes("%") && isIPv6(inner)) || IP_FUTURE.test(inner))(host.slice(1, -1));
  return REG_NAME.test(host);
}

/** True when the text matches the production `URI` of RFC 3986, Section 3, which has a scheme. */
export function isUri(text: string): boolean {
  const r = split(text);
  return (
    r.scheme !== undefined &&
    SCHEME.test(r.scheme) &&
    (r.authority === undefined || validAuthority(r.authority)) &&
    PATH.test(r.path) &&
    (r.query === undefined || QUERY.test(r.query)) &&
    (r.fragment === undefined || QUERY.test(r.fragment))
  );
}

/** RFC 3986, Section 5.2.4. */
function removeDotSegments(input: string): string {
  let output = "";
  while (input.length > 0) {
    if (input.startsWith("../")) input = input.slice(3);
    else if (input.startsWith("./")) input = input.slice(2);
    else if (input.startsWith("/./")) input = input.slice(2);
    else if (input === "/.") input = "/";
    else if (input.startsWith("/../")) {
      input = input.slice(3);
      output = output.replace(/\/?[^/]*$/, "");
    } else if (input === "/..") {
      input = "/";
      output = output.replace(/\/?[^/]*$/, "");
    } else if (input === "." || input === "..") input = "";
    else {
      const segment = /^\/?[^/]*/.exec(input)![0];
      output += segment;
      input = input.slice(segment.length);
    }
  }
  return output;
}

/**
 * RFC 3986, Section 5.2.2 with a strict parser, then Section 5.3, and REF-003: the result has no fragment. `base` is
 * an absolute URI that `isUri` accepts, or undefined. It returns undefined for a relative reference with no base.
 */
export function resolveUri(base: string | undefined, href: string): string | undefined {
  const r = split(href);
  const b = base === undefined ? undefined : split(base);
  const t: Reference = { path: "" };
  if (r.scheme !== undefined) {
    Object.assign(t, { scheme: r.scheme, authority: r.authority, path: removeDotSegments(r.path), query: r.query });
  } else {
    if (b === undefined) return undefined;
    if (r.authority !== undefined) Object.assign(t, { authority: r.authority, path: removeDotSegments(r.path), query: r.query });
    else {
      if (r.path === "") Object.assign(t, { path: b.path, query: r.query ?? b.query });
      else {
        let merged = r.path;
        if (!r.path.startsWith("/")) merged = (b.authority !== undefined && b.path === "" ? "/" : b.path.slice(0, b.path.lastIndexOf("/") + 1)) + r.path;
        Object.assign(t, { path: removeDotSegments(merged), query: r.query });
      }
      t.authority = b.authority;
    }
    t.scheme = b.scheme;
  }
  return `${t.scheme === undefined ? "" : `${t.scheme}:`}${t.authority === undefined ? "" : `//${t.authority}`}${t.path}${t.query === undefined ? "" : `?${t.query}`}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Content of a resource

/** REF-014: the kind of a media type. `none` is no media type. The comparison ignores case and parameters. */
export function mediaKind(mediaType: string | undefined): "none" | "json" | "yaml" | "other" {
  if (mediaType === undefined) return "none";
  const type = mediaType.split(";")[0].trim().toLowerCase();
  if (type === "application/json" || type.endsWith("+json")) return "json";
  if (type === "application/yaml" || type.endsWith("+yaml")) return "yaml";
  return "other";
}

const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** REF-007: the bytes that RFC 4648, Section 4, gives for the text, or undefined when it is not a valid encoding. */
export function decodeBase64(text: string): Buffer | undefined {
  if (!BASE64.test(text)) return undefined;
  // The pad bits of the last character must be zero: four bits before "==" and two bits before "=".
  const pad = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
  if (pad > 0 && (ALPHABET.indexOf(text[text.length - pad - 1]) & (pad === 2 ? 0x0f : 0x03)) !== 0) return undefined;
  return Buffer.from(text, "base64");
}

/** REF-009: JSON when the first byte that is not a UTF-8 byte order mark, a space, a tab, a line feed or a carriage return is `{`. */
export function selectFormat(bytes: Uint8Array): "json" | "yaml" {
  let i = 0;
  while (i < bytes.length) {
    if (bytes[i] === 0xef && bytes[i + 1] === 0xbb && bytes[i + 2] === 0xbf) i += 3;
    else if (bytes[i] === 0x20 || bytes[i] === 0x09 || bytes[i] === 0x0a || bytes[i] === 0x0d) i += 1;
    else break;
  }
  return bytes[i] === 0x7b ? "json" : "yaml";
}

/**
 * REF-008: the message of the first hash of the list that fails, or undefined when every hash passes or `hashes` is not
 * a list. The hashes are checked in document order.
 *
 * A SHA-256 hash passes when its value is a string that equals the digest, ignoring case. Any other algorithm, also
 * one that is not a string, fails: the reference supports SHA-256 only, and REF-008 reports an integrity error for a
 * hash that the binding cannot check. A corpus case uses `SHA-999`, which names no digest method, so no binding
 * supports it and the case has one result for every binding (STO-003).
 */
export function hashFailure(bytes: Uint8Array, hashes: unknown): string | undefined {
  if (!Array.isArray(hashes)) return undefined;
  const digest = createHash("sha256").update(bytes).digest("hex");
  for (const { algorithm, value } of hashes as { algorithm?: unknown; value?: unknown }[]) {
    if (algorithm !== "SHA-256") return `the reference resolver does not support the hash algorithm ${JSON.stringify(algorithm)}`;
    if (typeof value !== "string" || value.toLowerCase() !== digest) return "the bytes differ from the SHA-256 hash of the rlink";
  }
  return undefined;
}

/** The failure with `version` set, or the failure as it is when `version` is undefined. */
function withVersion(failure: { ok: false; message: string }, version: string | undefined): Parsed {
  return version === undefined ? failure : { ...failure, version };
}

let validator: ValidateFunction | undefined;
type Parsed = { ok: true; value: unknown; json: string; type: string } | { ok: false; message: string; version?: string };

/**
 * The declared version of a document that failed the schema, when PRS-027 gives the failure the version property: the
 * document has a declared version, and it is not the active release.
 */
function versionOfFailure(value: unknown): string | undefined {
  const declared = declaredVersion(value, DOCUMENT_TYPES);
  return declared !== undefined && declared.value !== RELEASE ? declared.value : undefined;
}

/**
 * REF-009: parses the bytes of a target as JSON, or as YAML when the binding offers it. A failure carries `version`
 * when PRS-027 gives the parse error the version property: the input is a JSON text with no fault of PRS-020 or
 * PRS-023, it has a declared version, and that version is not the active release. A target of another major version
 * fails here too (PRS-026), after the schema check.
 */
function parseTarget(bytes: Uint8Array, yaml: boolean): Parsed {
  validator ??= documentValidator(`schemas/${RELEASE}/oscal_complete_schema.json`);
  let value: unknown;
  let json: string;
  if (selectFormat(bytes) === "json") {
    try {
      json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
      value = parseStrict(json);
    } catch (error) {
      return { ok: false, message: `the target is not valid JSON: ${(error as Error).message}` };
    }
    if (!validator(value)) return withVersion({ ok: false, message: "the target is not valid against the schema" }, versionOfFailure(value));
  } else {
    if (!yaml) return { ok: false, message: "the target is not JSON, and the binding offers no YAML" };
    const result = readYaml(bytes, validator);
    if (!result.ok) return withVersion({ ok: false, message: `the target is not valid YAML: ${result.detail}` }, versionOfFailure(result.value));
    value = result.value;
    json = result.json;
  }
  if (versionFault(value, DOCUMENT_TYPES, RELEASE) !== undefined)
    return withVersion({ ok: false, message: "the target has another major version than the active release" }, versionOfFailure(value));
  const type = Object.keys(value as object).find((key) => DOCUMENT_TYPES.includes(key));
  return type === undefined ? { ok: false, message: "the target has no document type" } : { ok: true, value, json, type };
}

// ---------------------------------------------------------------------------------------------------------------
// Import references

const allowedMemo = new Map<string, string[]>();

/**
 * REF-004: the document types that the description of the `href` flag of an import assembly names in the vendored
 * metaschema. `import-component-definition` names none, so it allows a component definition.
 */
export function allowedTypes(name: string): string[] {
  const known = allowedMemo.get(name);
  if (known) return known;
  const dir = `metaschema/${RELEASE}`;
  let text: string | undefined;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith("_metaschema_RESOLVED.xml") && !f.includes("complete"))) {
    const doc = new DOMParser().parseFromString(fs.readFileSync(path.join(dir, file), "utf8"), "text/xml");
    for (const assembly of Array.from(doc.getElementsByTagName("define-assembly")).filter((a) => a.getAttribute("name") === name))
      for (const flag of Array.from(assembly.getElementsByTagName("define-flag")).filter((f) => f.getAttribute("name") === "href"))
        text = flag.getElementsByTagName("description")[0]?.textContent ?? undefined;
  }
  if (text === undefined) throw new Error(`the vendored metaschema has no href description for ${name}`);
  let types = DOCUMENT_TYPES.filter((type) => new RegExp(`\\b${type.replaceAll("-", " ")}\\b`, "i").test(text));
  if (types.length === 0 && name === "import-component-definition") types = ["component-definition"];
  if (types.length === 0) throw new Error(`the href description of ${name} names no document type`);
  allowedMemo.set(name, types);
  return types;
}

interface Outcome {
  ok: boolean;
}
type Failure = Outcome & { ok: false; category: Category; message: string; version?: string };
type Loaded = Outcome & { ok: true; target: unknown; json: string; baseUri: string | null };
const fail = (category: Category, message: string, version?: string): Failure => ({ ok: false, category, message, ...(version === undefined ? {} : { version }) });

interface Context {
  document: Record<string, unknown>;
  baseUri: string | undefined;
  table: ResolverTable;
  yaml: boolean;
  read: (input: string) => Uint8Array;
  requests: string[];
  /** REF-013: the outcome of each earlier import that the search reached, by index. */
  memo: Map<number, Failure | Loaded>;
}

interface ImportRef {
  /** The name of the import assembly: `import`, `import-profile`, `import-ssp`, `import-ap` or `import-component-definition`. */
  name: string;
  /** The position of the import in its array, for `import` and `import-component-definition`. */
  index?: number;
  /** The segments of the path of the array that holds the import. */
  list?: Array<string | number>;
  node: Record<string, unknown>;
  /** The document types that the target may have, when the metaschema does not name them by `name` (REF-015). */
  allowed?: string[];
}

type Resource = { uuid?: string; rlinks?: Array<{ href: string; "media-type"?: string; hashes?: unknown }>; base64?: { value?: string; "media-type"?: string } };

const resourcesOf = (document: unknown): Resource[] => {
  const root = document as Record<string, Record<string, Record<string, Resource[]>> | undefined>;
  const type = Object.keys(root).find((key) => DOCUMENT_TYPES.includes(key));
  return (type && root[type]?.["back-matter"]?.resources) || [];
};

/** The URI that the binding gives to the resolver for an `href` (REF-003), or a failure for a relative `href` with no base URI. */
function requestUri(base: string | undefined, href: string): string | Failure {
  return resolveUri(base, href) ?? fail("reference-error", `the href ${JSON.stringify(href)} is relative and there is no base URI`);
}

/** REF-001, REF-008, REF-010, REF-004: reads, checks and parses the target at an absolute URI. */
function fetchTarget(ctx: Context, imp: ImportRef, uri: string, hashes: unknown): Failure | Loaded {
  ctx.requests.push(uri);
  const entry = Object.hasOwn(ctx.table, uri) ? ctx.table[uri] : { category: "not-found" as const };
  if ("category" in entry) return fail(entry.category, `the resolver reports ${entry.category} for ${uri}`);
  const retrieval = entry["retrieval-uri"] ?? uri;
  if (!isUri(retrieval)) return fail("read-error", `the retrieval URI ${JSON.stringify(retrieval)} is not a URI`);
  const bytes = ctx.read(entry.input);
  const hashMessage = hashFailure(bytes, hashes);
  if (hashMessage !== undefined) return fail("integrity-error", `${hashMessage} (${uri})`);
  return typed(imp, parseTarget(bytes, ctx.yaml), retrieval);
}

/** REF-004: the target is of a document type that the import allows. */
function typed(imp: ImportRef, parsed: Parsed, baseUri: string | null): Failure | Loaded {
  if (!parsed.ok) return fail("parse-error", parsed.message, parsed.version);
  const allowed = imp.allowed ?? allowedTypes(imp.name);
  if (!allowed.includes(parsed.type)) return fail("document-type-mismatch", `the target is a ${parsed.type}, and ${imp.name} allows ${allowed.join(", ")}`);
  return { ok: true, target: parsed.value, json: parsed.json, baseUri };
}

/** REF-005, REF-013: the first resource whose `uuid` is the fragment, with the base URI of the document that holds it. */
function findResource(ctx: Context, imp: ImportRef, uuid: string): { resource: Resource; baseUri: string | undefined } | Failure {
  const own = resourcesOf(ctx.document).find((r) => r.uuid === uuid);
  if (own) return { resource: own, baseUri: ctx.baseUri };
  if (imp.name === "import-component-definition")
    for (let j = 0; j < imp.index!; j++) {
      const earlier = resolveEarlier(ctx, imp, j);
      if (!earlier.ok) return earlier;
      const hit = resourcesOf(earlier.target).find((r) => r.uuid === uuid);
      if (hit) return { resource: hit, baseUri: earlier.baseUri ?? undefined };
    }
  return fail("not-found", `no resource has the uuid ${JSON.stringify(uuid)}`);
}

/** REF-013: an earlier import of the same list resolves at most once in one resolution. */
function resolveEarlier(ctx: Context, imp: ImportRef, j: number): Failure | Loaded {
  const known = ctx.memo.get(j);
  if (known) return known;
  const node = (imp.list!.reduce<unknown>((n, key) => (n as Record<string | number, unknown>)[key], ctx.document) as Array<Record<string, unknown>>)[j];
  const outcome = resolveImport(ctx, { name: imp.name, index: j, list: imp.list, node });
  ctx.memo.set(j, outcome);
  return outcome;
}

/** REF-006: the first candidate of a resource, or undefined. */
function firstCandidate(resource: Resource, yaml: boolean): { rlink: NonNullable<Resource["rlinks"]>[number] } | { base64: NonNullable<Resource["base64"]> } | undefined {
  const rlinks = resource.rlinks ?? [];
  const rlink = [...rlinks.filter((r) => ["none", "json"].includes(mediaKind(r["media-type"]))), ...(yaml ? rlinks.filter((r) => mediaKind(r["media-type"]) === "yaml") : [])][0];
  if (rlink) return { rlink };
  const b = resource.base64;
  return b && ["none", "json", ...(yaml ? ["yaml"] : [])].includes(mediaKind(b["media-type"])) ? { base64: b } : undefined;
}

/** REF-010: resolves one import reference. */
function resolveImport(ctx: Context, imp: ImportRef): Failure | Loaded {
  const href = imp.node.href as string;
  if (!href.startsWith("#")) {
    const uri = requestUri(ctx.baseUri, href);
    return typeof uri === "string" ? fetchTarget(ctx, imp, uri, undefined) : uri;
  }
  const found = findResource(ctx, imp, href.slice(1));
  if ("ok" in found) return found;
  const candidate = firstCandidate(found.resource, ctx.yaml);
  if (candidate === undefined) return fail("reference-error", "the resource has no candidate to read");
  if ("rlink" in candidate) {
    const uri = requestUri(found.baseUri, candidate.rlink.href);
    return typeof uri === "string" ? fetchTarget(ctx, imp, uri, candidate.rlink.hashes) : uri;
  }
  const bytes = decodeBase64(candidate.base64.value ?? "");
  if (bytes === undefined) return fail("reference-error", "the value of the base64 object is not a valid encoding");
  return typed(imp, parseTarget(bytes, ctx.yaml), found.baseUri ?? null);
}

// ---------------------------------------------------------------------------------------------------------------
// Links

/** The segments of a Normalized Path (RFC 9535, Section 2.7). It throws for text that is not one. */
export function pathSegments(normalized: string): Array<string | number> {
  const escapes: Record<string, string> = { b: "\b", f: "\f", n: "\n", r: "\r", t: "\t", "'": "'", "\\": "\\" };
  if (!normalized.startsWith("$")) throw new Error(`${normalized} is not a Normalized Path`);
  const segments: Array<string | number> = [];
  const token = /\[(0|[1-9][0-9]*)\]|\['((?:[^'\\]|\\.)*)'\]/gy;
  token.lastIndex = 1;
  let end = 1;
  for (let m = token.exec(normalized); m; m = token.exec(normalized)) {
    end = token.lastIndex;
    segments.push(m[1] !== undefined ? Number(m[1]) : m[2].replace(/\\(?:u([0-9a-f]{4})|(.))/g, (_, hex: string | undefined, e: string | undefined) => {
          if (hex !== undefined) return String.fromCharCode(parseInt(hex, 16));
          if (e === undefined || !Object.hasOwn(escapes, e)) throw new Error(`${normalized} is not a Normalized Path`);
          return escapes[e];
        }));
  }
  if (end !== normalized.length) throw new Error(`${normalized} is not a Normalized Path`);
  return segments;
}

const nodeAt = (document: unknown, segments: Array<string | number>) => segments.reduce<unknown>((n, key) => (n as Record<string | number, unknown> | undefined)?.[key], document);

let manifest: ConstraintManifest | undefined;

/** REF-011: true when an `index-has-key` entry for `index-back-matter-resource` selects the node at `location`. */
function selectedForBackMatter(document: unknown, location: string): boolean {
  manifest ??= JSON.parse(fs.readFileSync(`manifest/${RELEASE}/constraints.json`, "utf8")) as ConstraintManifest;
  return manifest.entries.some(
    (e) =>
      e.kind === "index-has-key" &&
      e["index-name"] === "index-back-matter-resource" &&
      e.context.document.flatMap((q) => run(q, document)).some((ctx) => e.target.flatMap((q) => run(q, [ctx.value]).map((h) => ctx.path + h.path.slice(4))).includes(location)),
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Document links

/** One kind of document link (REF-015): a `doc()` call in a constraint target of the metaschema whose argument selects the `href` of a `link`. */
export interface DocumentLinkPattern {
  /** The definition that declares the constraint. The argument runs from each node of this definition. */
  def: Def;
  /** The argument of the `doc()` call. */
  argument: Expr;
  /** The document type that the path after the `doc()` call names. */
  allowed: string;
}

let model: Model | undefined;
let patterns: DocumentLinkPattern[] | undefined;

/**
 * REF-015, design D5: the document links of the vendored metaschema. A part of a constraint target is a pattern when it
 * starts with a `doc()` call whose argument ends with the `href` flag of a `link`, and the next step names a document
 * type. A `doc()` call on the `href` of an import, such as `import-ssp/@href`, gives no pattern.
 */
export function documentLinkPatterns(): DocumentLinkPattern[] {
  if (patterns) return patterns;
  model ??= loadModel(RELEASE);
  patterns = model.constraints.flatMap((c) => patternsOfTarget(c.def, c.target));
  return patterns;
}

/** The patterns in the target of one constraint. */
export function patternsOfTarget(def: Def, targetText: string): DocumentLinkPattern[] {
  const target = parseMetapath(targetText);
  const found: DocumentLinkPattern[] = [];
  for (const part of target.t === "union" ? target.parts : [target]) {
    if (part.t !== "path") continue;
    const call = part.steps[0]?.primary;
    if (call?.t !== "call" || call.name !== "doc" || call.args.length !== 1) continue;
    const argument = call.args[0];
    if (argument.t !== "path" || argument.steps.length < 2) continue;
    const [last, before] = [...argument.steps].reverse();
    if (last.axis !== "attr" || last.name !== "href" || before.axis !== "child" || before.name !== "link") continue;
    const next = part.steps[1];
    if (next?.axis !== "child" || next.name === undefined || !DOCUMENT_TYPES.includes(next.name)) continue;
    found.push({ def, argument, allowed: next.name });
  }
  return found;
}

/** REF-015: the pattern whose argument selects the `href` of the `link` at `location` in `document`, or undefined when the `link` is not a document link. */
function documentLinkPattern(document: unknown, location: string): DocumentLinkPattern | undefined {
  const all = documentLinkPatterns();
  const tree = loadDoc(document, model!.roots);
  const nodes = allNodes(tree);
  return all.find((p) => nodes.some((n) => n.def === p.def && n.kind !== "doc" && selectNodes(p.argument, n).some((h) => h.path === `${location}['href']`)));
}

/**
 * REF-016: resolves the document link at `reference`, the Normalized Path of a `link`. REF-002 runs first. A `link` that is
 * not a document link gives an access error and no request. The target of an absolute `href` or of a fragment `href`
 * follows REF-003 and REF-005 to REF-010, and its type is the type that the `doc()` call names (REF-015).
 */
export function resolveDocumentLink(
  document: unknown,
  reference: string,
  baseUri: string | undefined,
  table: ResolverTable,
  yaml: boolean,
  read: (input: string) => Uint8Array = (input) => fs.readFileSync(path.join(CORPUS, input)),
): Resolution {
  const segments = pathSegments(reference);
  const link = nodeAt(document, segments) as { href?: unknown } | undefined;
  if (typeof link?.href !== "string") throw new Error(`${reference} is not a link`);
  const ctx: Context = { document: document as Record<string, unknown>, baseUri: undefined, table, yaml, read, requests: [], memo: new Map() };
  const error = (f: Failure): Resolution => ({ kind: "error", category: f.category, message: f.message, requests: ctx.requests, ...(f.version === undefined ? {} : { version: f.version }) });
  if (baseUri !== undefined) {
    if (!isUri(baseUri)) return error(fail("reference-error", `the base URI ${JSON.stringify(baseUri)} is not a URI`));
    ctx.baseUri = baseUri.replace(/#.*$/s, "");
  }
  const pattern = documentLinkPattern(document, reference);
  if (pattern === undefined) return error(fail("access-error", "the link is not a document link"));
  const outcome = resolveImport(ctx, { name: "document-link", node: link as Record<string, unknown>, allowed: [pattern.allowed] });
  return outcome.ok ? { kind: "import", target: outcome.target, json: outcome.json, baseUri: outcome.baseUri, requests: ctx.requests } : error(outcome);
}

// ---------------------------------------------------------------------------------------------------------------

/**
 * Resolves the reference at `reference` in `document`. `table` is the resolver, `baseUri` the base URI of the document or
 * undefined, and `yaml` is true for a binding that offers YAML. `read` gives the bytes of a corpus file.
 */
export function resolveReference(
  document: unknown,
  reference: string,
  baseUri: string | undefined,
  table: ResolverTable,
  yaml: boolean,
  read: (input: string) => Uint8Array = (input) => fs.readFileSync(path.join(CORPUS, input)),
): Resolution {
  const segments = pathSegments(reference);
  const ctx: Context = { document: document as Record<string, unknown>, baseUri: undefined, table, yaml, read, requests: [], memo: new Map() };
  const error = (f: Failure): Resolution => ({ kind: "error", category: f.category, message: f.message, requests: ctx.requests, ...(f.version === undefined ? {} : { version: f.version }) });

  if (segments[segments.length - 1] !== "href") {
    const link = nodeAt(document, segments) as { href?: string } | undefined;
    if (typeof link?.href !== "string") throw new Error(`${reference} is not a link`);
    if (!selectedForBackMatter(document, reference)) return error(fail("access-error", "no constraint entry ties this link to a back-matter resource"));
    const hit = resourcesOf(document).find((r) => r.uuid === link.href!.slice(1));
    return hit ? { kind: "link", resource: hit, requests: ctx.requests } : error(fail("not-found", `no resource has the uuid ${JSON.stringify(link.href.slice(1))}`));
  }

  // REF-002: before any other step.
  if (baseUri !== undefined) {
    if (!isUri(baseUri)) return error(fail("reference-error", `the base URI ${JSON.stringify(baseUri)} is not a URI`));
    ctx.baseUri = baseUri.replace(/#.*$/s, "");
  }
  const parent = segments.slice(0, -1);
  const indexed = typeof parent[parent.length - 1] === "number";
  const key = String(parent[parent.length - (indexed ? 2 : 1)]);
  const name = IMPORT_KEYS[key];
  if (name === undefined) throw new Error(`${reference} is not the href of an import`);
  const imp: ImportRef = { name, node: nodeAt(document, parent) as Record<string, unknown> };
  if (indexed) {
    imp.index = parent[parent.length - 1] as number;
    imp.list = parent.slice(0, -1);
  }
  const outcome = resolveImport(ctx, imp);
  return outcome.ok ? { kind: "import", target: outcome.target, json: outcome.json, baseUri: outcome.baseUri, requests: ctx.requests } : error(outcome);
}

// ---------------------------------------------------------------------------------------------------------------
// Self-test

function selfTest(): number {
  let failed = 0;
  const check = (name: string, problems: string[]) => {
    if (problems.length) failed++;
    console.log(`${problems.length ? "FAIL" : "PASS"}  ${name}${problems.map((p) => `\n      ${p}`).join("")}`);
  };
  const equal = (got: unknown, want: unknown): string[] => (Object.is(got, want) || JSON.stringify(got) === JSON.stringify(want) ? [] : [`want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`]);

  // RFC 3986, Sections 5.4.1 and 5.4.2. The result has no fragment (REF-003), so the expected text stops before `#`.
  const base = "http://a/b/c/d;p?q";
  const rfc: Array<[string, string]> = [
    ["g:h", "g:h"], ["g", "http://a/b/c/g"], ["./g", "http://a/b/c/g"], ["g/", "http://a/b/c/g/"], ["/g", "http://a/g"],
    ["//g", "http://g"], ["?y", "http://a/b/c/d;p?y"], ["g?y", "http://a/b/c/g?y"], ["#s", "http://a/b/c/d;p?q#s"],
    ["g#s", "http://a/b/c/g#s"], ["g?y#s", "http://a/b/c/g?y#s"], [";x", "http://a/b/c/;x"], ["g;x", "http://a/b/c/g;x"],
    ["g;x?y#s", "http://a/b/c/g;x?y#s"], ["", "http://a/b/c/d;p?q"], [".", "http://a/b/c/"], ["./", "http://a/b/c/"],
    ["..", "http://a/b/"], ["../", "http://a/b/"], ["../g", "http://a/b/g"], ["../..", "http://a/"], ["../../", "http://a/"],
    ["../../g", "http://a/g"],
  ];
  for (const [ref, want] of rfc) check(`RFC 3986, 5.4.1: ${JSON.stringify(ref)}`, equal(resolveUri(base, ref), want.replace(/#.*$/s, "")));
  const abnormal: Array<[string, string]> = [
    ["../../../g", "http://a/g"], ["../../../../g", "http://a/g"], ["/./g", "http://a/g"], ["/../g", "http://a/g"],
    ["g.", "http://a/b/c/g."], [".g", "http://a/b/c/.g"], ["g..", "http://a/b/c/g.."], ["..g", "http://a/b/c/..g"],
    ["./../g", "http://a/b/g"], ["./g/.", "http://a/b/c/g/"], ["g/./h", "http://a/b/c/g/h"], ["g/../h", "http://a/b/c/h"],
    ["g;x=1/./y", "http://a/b/c/g;x=1/y"], ["g;x=1/../y", "http://a/b/c/y"], ["g?y/./x", "http://a/b/c/g?y/./x"],
    ["g?y/../x", "http://a/b/c/g?y/../x"], ["g#s/./x", "http://a/b/c/g#s/./x"], ["g#s/../x", "http://a/b/c/g#s/../x"],
    ["http:g", "http:g"],
  ];
  for (const [ref, want] of abnormal) check(`RFC 3986, 5.4.2: ${JSON.stringify(ref)}`, equal(resolveUri(base, ref), want.replace(/#.*$/s, "")));
  check("a relative reference with no base URI has no result", equal(resolveUri(undefined, "catalog.json"), undefined));
  check("an absolute reference with no base URI keeps the host case", equal(resolveUri(undefined, "https://EXAMPLE.org/a/../c/catalog.json"), "https://EXAMPLE.org/c/catalog.json"));

  // REF-002 and REF-010: the production URI has a scheme.
  for (const [text, want] of [["https://example.org/p/profile.json#top", true], ["p/profile.json", false], ["catalog.json", false], ["", false], ["urn:uuid:1", true], ["https://exa mple.org/", false], ["https://example.org/%zz", false], ["https://[::1]:8080/a", true], ["1http://x", false]] as const)
    check(`REF-002: isUri(${JSON.stringify(text)})`, equal(isUri(text), want));

  // REF-014
  for (const [type, want] of [["Application/JSON; charset=utf-8", "json"], ["application/oscal.catalog+yaml", "yaml"], ["application/oscal.catalog+JSON", "json"], ["application/yaml", "yaml"], ["application/xml", "other"], [undefined, "none"]] as const)
    check(`REF-014: ${type}`, equal(mediaKind(type), want));

  // REF-007
  check("REF-007: a base64 value with its padding", equal(decodeBase64("QQ==")?.toString("utf8"), "A"));
  check("REF-007: a base64 value without padding", equal(decodeBase64("QQ"), undefined));
  check("REF-007: a base64 value with pad bits that are not zero", equal(decodeBase64("QR=="), undefined));
  check("REF-007: a base64 value with one pad bit group that is not zero", equal(decodeBase64("QUF="), undefined));
  check("REF-007: a base64 value with a character outside the alphabet", equal(decodeBase64("QQ=\n="), undefined));

  // REF-009
  check("REF-009.05: a byte order mark before `{`", equal(selectFormat(Buffer.from("﻿{}")), "json"));
  check("REF-009: a line feed before `{`", equal(selectFormat(Buffer.from("\n{}")), "json"));
  check("REF-009: a key", equal(selectFormat(Buffer.from("catalog:")), "yaml"));
  check("REF-009: XML", equal(selectFormat(Buffer.from("<?xml")), "yaml"));

  // REF-008
  const digest = createHash("sha256").update("x").digest("hex");
  check("REF-008: a SHA-256 hash in lowercase digits", equal(hashFailure(Buffer.from("x"), [{ algorithm: "SHA-256", value: digest }]), undefined));
  check("REF-008: a SHA-256 hash in uppercase digits", equal(hashFailure(Buffer.from("x"), [{ algorithm: "SHA-256", value: digest.toUpperCase() }]), undefined));
  check("REF-008: a SHA-256 hash that differs", equal(typeof hashFailure(Buffer.from("y"), [{ algorithm: "SHA-256", value: digest }]), "string"));
  check("REF-008: a hashes value that is not a list is not checked", [
    ...equal(hashFailure(Buffer.from("x"), undefined), undefined),
    ...equal(hashFailure(Buffer.from("x"), { algorithm: "SHA-256", value: digest }), undefined),
  ]);
  check("REF-008: an empty hash list passes", equal(hashFailure(Buffer.from("x"), []), undefined));

  // The resolution of an import, on documents that the test builds in memory.
  const catalogBytes = fs.readFileSync(path.join(CORPUS, "documents/valid/minimal-catalog.json"));
  const files: Record<string, Uint8Array> = { "catalog.json": catalogBytes, "x.json": Buffer.from("x") };
  const read = (input: string) => files[input];
  const metadata = { title: "t", "last-modified": "2024-01-02T03:04:05Z", version: "1", "oscal-version": "1.2.3" };
  const profile = (href: string, resources: unknown[] = []) => ({
    profile: { uuid: "2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a10", metadata, imports: [{ href }], "back-matter": { resources } },
  });
  const importAt = "$['profile']['imports'][0]['href']";
  const summary = (r: Resolution) => (r.kind === "error" ? [r.category, r.requests] : r.kind === "import" ? ["import", r.baseUri, r.requests] : ["link", r.requests]);
  const catalogTable: ResolverTable = { "https://example.org/c/catalog.json": { input: "catalog.json" } };
  check("REF-001: the resolver reads the target", equal(summary(resolveReference(profile("https://example.org/c/catalog.json"), importAt, undefined, catalogTable, false, read)), ["import", "https://example.org/c/catalog.json", ["https://example.org/c/catalog.json"]]));
  check("REF-003: a relative href with no base URI", equal(summary(resolveReference(profile("catalog.json"), importAt, undefined, catalogTable, false, read)), ["reference-error", []]));
  check("REF-002: a relative base URI and an absolute href", equal(summary(resolveReference(profile("https://example.org/c/catalog.json"), importAt, "p/profile.json", catalogTable, false, read)), ["reference-error", []]));
  check("REF-004: a profile imports a catalog and gets a type", equal(summary(resolveReference(profile("https://example.org/c/catalog.json"), importAt, undefined, { "https://example.org/c/catalog.json": { input: "x.json" } }, false, read)), ["parse-error", ["https://example.org/c/catalog.json"]]));
  const resource = (rlink: object) => ({ uuid: "11111111-1111-4111-8111-111111111111", rlinks: [rlink] });
  const rlinkHash = (value: string) => ({ href: "https://example.org/c/catalog.json", "media-type": "application/json", hashes: [{ algorithm: "SHA-256", value }] });
  const sha = createHash("sha256").update(catalogBytes).digest("hex");
  const byFragment = (rlink: object) => resolveReference(profile("#11111111-1111-4111-8111-111111111111", [resource(rlink)]), importAt, "https://example.org/p/profile.json", catalogTable, false, read);
  check("REF-008: an rlink hash that matches", equal(summary(byFragment(rlinkHash(sha.toUpperCase()))), ["import", "https://example.org/c/catalog.json", ["https://example.org/c/catalog.json"]]));
  check("REF-008: an rlink hash that differs", equal(summary(byFragment(rlinkHash("0".repeat(64)))), ["integrity-error", ["https://example.org/c/catalog.json"]]));
  check("REF-008: a hash value that is not a string is an integrity error", [
    ...equal(hashFailure(Buffer.from("x"), [{ algorithm: "SHA-256", value: 42 }]), "the bytes differ from the SHA-256 hash of the rlink"),
    ...equal(hashFailure(Buffer.from("x"), [{ algorithm: "SHA-256", value: undefined }]), "the bytes differ from the SHA-256 hash of the rlink"),
    ...equal(summary(byFragment({ ...rlinkHash(sha), hashes: [{ algorithm: "SHA-256", value: 42 }] })), ["integrity-error", ["https://example.org/c/catalog.json"]]),
  ]);
  check("REF-008: an algorithm that is not a string is an integrity error and the message names it", [
    ...equal(hashFailure(Buffer.from("x"), [{ algorithm: 42, value: digest }])?.includes("42"), true),
    ...equal(hashFailure(Buffer.from("x"), [{ value: digest }])?.includes("undefined"), true),
    ...equal(summary(byFragment({ ...rlinkHash(sha), hashes: [{ algorithm: null, value: sha }] })), ["integrity-error", ["https://example.org/c/catalog.json"]]),
  ]);
  for (const algorithm of ["SHA-512", "SHA3-256", "SHA-1"]) {
    const message = hashFailure(Buffer.from("x"), [{ algorithm, value: "00" }]);
    check(`REF-008: the message names ${algorithm}`, [
      ...equal(typeof message, "string"),
      ...equal(message?.includes(JSON.stringify(algorithm)), true),
    ]);
  }
  const unsupportedResult = byFragment({ ...rlinkHash(sha), hashes: [{ algorithm: "SHA-999", value: sha }] });
  check("REF-008.04: a hash of an algorithm that the reference does not support", [
    ...equal(summary(unsupportedResult), ["integrity-error", ["https://example.org/c/catalog.json"]]),
    ...equal(unsupportedResult.kind === "error" && unsupportedResult.message.includes('"SHA-999"'), true),
  ]);
  check("REF-008.05: a hash that matches and a hash of SHA-999", equal(summary(byFragment({ ...rlinkHash(sha), hashes: [{ algorithm: "SHA-256", value: sha }, { algorithm: "SHA-999", value: sha }] })), ["integrity-error", ["https://example.org/c/catalog.json"]]));
  check("REF-008: a hash that matches and a SHA-256 hash that differs", equal(summary(byFragment({ ...rlinkHash(sha), hashes: [{ algorithm: "SHA-256", value: sha }, { algorithm: "SHA-256", value: "0".repeat(64) }] })), ["integrity-error", ["https://example.org/c/catalog.json"]]));
  const badTargetTable: ResolverTable = { "https://example.org/c/catalog.json": { input: "x.json" } };
  const badTarget = (rlink: object) => resolveReference(profile("#11111111-1111-4111-8111-111111111111", [resource(rlink)]), importAt, "https://example.org/p/profile.json", badTargetTable, false, read);
  check("REF-008: the hash is checked before the bytes are parsed", [
    ...equal(summary(badTarget(rlinkHash("0".repeat(64)))), ["integrity-error", ["https://example.org/c/catalog.json"]]),
    ...equal(summary(badTarget({ ...rlinkHash(sha), hashes: [{ algorithm: "SHA-999", value: sha }] })), ["integrity-error", ["https://example.org/c/catalog.json"]]),
  ]);
  check("REF-007: a base64 object that does not decode", equal(summary(resolveReference(profile("#11111111-1111-4111-8111-111111111111", [{ uuid: "11111111-1111-4111-8111-111111111111", base64: { value: "QQ" } }]), importAt, undefined, {}, false, read)), ["reference-error", []]));

  // PRS-026, PRS-027: a target of another major version is a parse error that carries the declared version.
  const catalogOf = (version: string, extra: object = {}) => {
    const copy = JSON.parse(catalogBytes.toString("utf8"));
    copy.catalog.metadata["oscal-version"] = version;
    Object.assign(copy.catalog, extra);
    return copy;
  };
  files["v2.json"] = Buffer.from(JSON.stringify(catalogOf("2.0.0")));
  files["v2-field.json"] = Buffer.from(JSON.stringify(catalogOf("2.0.0", { "unknown-field": "x" })));
  files["v2-field.yaml"] = Buffer.from(`# YAML\n${JSON.stringify(catalogOf("2.0.0", { "unknown-field": "x" }))}`);
  files["v1-2-3-field.json"] = Buffer.from(JSON.stringify(catalogOf("1.2.3", { "unknown-field": "x" })));
  files["v1-2-2-field.json"] = Buffer.from(JSON.stringify(catalogOf("1.2.2", { "unknown-field": "x" })));
  files["v2.yaml"] = Buffer.from(`# YAML\n${JSON.stringify(catalogOf("2.0.0"))}`);
  files["v1-2-3-field.yaml"] = Buffer.from(`# YAML\n${JSON.stringify(catalogOf("1.2.3", { "unknown-field": "x" }))}`);
  const noDeclared = catalogOf(RELEASE);
  delete noDeclared.catalog.metadata["oscal-version"];
  files["no-declared.json"] = Buffer.from(JSON.stringify(noDeclared));
  files["v2-duplicate.json"] = Buffer.from(JSON.stringify(catalogOf("2.0.0")).replace('"oscal-version":"2.0.0"', '"oscal-version":"1.2.3","oscal-version":"2.0.0"'));
  files["v2-lone-surrogate.json"] = Buffer.from(JSON.stringify(catalogOf("2.0.0")).replace('"oscal-version":"2.0.0"', '"oscal-version":"2.0.0","remarks":"\\ud800"'));
  files["v2-lone-surrogate.yaml"] = Buffer.from(`# YAML\n${files["v2-lone-surrogate.json"].toString()}`);
  files["abc-field.json"] = Buffer.from(JSON.stringify(catalogOf("abc", { "unknown-field": "x" })));
  const versionTable = (input: string): ResolverTable => ({ "https://example.org/c/catalog.json": { input } });
  const versionOf = (input: string, yaml = false) => {
    const r = resolveReference(profile("https://example.org/c/catalog.json"), importAt, undefined, versionTable(input), yaml, read);
    return r.kind === "error" ? [r.category, r.version] : [r.kind];
  };
  check("PRS-027: a target of another major version", equal(versionOf("v2.json"), ["parse-error", "2.0.0"]));
  check("PRS-027: a YAML target of another major version", equal(versionOf("v2.yaml", true), ["parse-error", "2.0.0"]));
  check("PRS-027: a target of another major version with an unknown field, as JSON", equal(versionOf("v2-field.json"), ["parse-error", "2.0.0"]));
  check("PRS-027: a target of another major version with an unknown field, as YAML", equal(versionOf("v2-field.yaml", true), ["parse-error", "2.0.0"]));
  check("PRS-027: a YAML target of the active release that fails the schema has no version", equal(versionOf("v1-2-3-field.yaml", true), ["parse-error", undefined]));
  check("PRS-027: a target of an earlier release with an unknown field", equal(versionOf("v1-2-2-field.json"), ["parse-error", "1.2.2"]));
  check("PRS-027: a target of the active release with an unknown field", equal(versionOf("v1-2-3-field.json"), ["parse-error", undefined]));
  check("PRS-027: a target with no declared version that fails the schema has no version", equal(versionOf("no-declared.json"), ["parse-error", undefined]));
  check("PRS-027: a target with no major number that fails the schema carries its declared version", equal(versionOf("abc-field.json"), ["parse-error", "abc"]));
  check("PRS-027: a target that is not JSON", equal(versionOf("x.json"), ["parse-error", undefined]));
  check("PRS-027: a target with a duplicate key has no version", equal(versionOf("v2-duplicate.json"), ["parse-error", undefined]));
  check("PRS-027: a target with a lone surrogate escape has no version", equal(versionOf("v2-lone-surrogate.json"), ["parse-error", undefined]));
  check("PRS-027: a YAML target with a lone surrogate escape has no version", equal(versionOf("v2-lone-surrogate.yaml", true), ["parse-error", undefined]));

  // REF-005, REF-013: the imports of a component definition. The second import names a resource of the first target.
  const cdoc = (uuid: string, imports: string[], resources: unknown[] = []) => ({
    "component-definition": { uuid, metadata, "import-component-definitions": imports.map((href) => ({ href })), ...(resources.length ? { "back-matter": { resources } } : {}) },
  });
  const first = cdoc("2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a21", [], [{ uuid: "11111111-1111-4111-8111-111111111111", rlinks: [{ href: "second.json" }] }]);
  delete (first["component-definition"] as Record<string, unknown>)["import-component-definitions"];
  files["first.json"] = Buffer.from(JSON.stringify(first));
  files["second.json"] = Buffer.from(JSON.stringify(cdoc("2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a22", ["https://example.org/d/x.json"])));
  const second = cdoc("2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a23", ["https://example.org/d/first.json", "#11111111-1111-4111-8111-111111111111"]);
  const cdTable: ResolverTable = { "https://example.org/d/first.json": { input: "first.json" }, "https://example.org/d/second.json": { input: "second.json" } };
  check("REF-013: an import of a component definition names a resource of an earlier import", equal(summary(resolveReference(second, "$['component-definition']['import-component-definitions'][1]['href']", undefined, cdTable, false, read)), ["import", "https://example.org/d/second.json", ["https://example.org/d/first.json", "https://example.org/d/second.json"]]));
  check("REF-005: a profile import does not search an earlier import", equal(summary(resolveReference(profile("#11111111-1111-4111-8111-111111111112"), importAt, undefined, cdTable, false, read)), ["not-found", []]));

  // REF-011.02: a corpus case cannot hold a document that fails the constraint manifest, so the document is in memory.
  const catalog = (href: string) => ({ catalog: { uuid: "2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a10", metadata: { ...metadata, links: [{ href, rel: "reference" }] } } });
  const linkAt = "$['catalog']['metadata']['links'][0]";
  check("REF-011.02 a reference link with no resource", equal(summary(resolveReference(catalog("#no-such-resource"), linkAt, undefined, {}, false)), ["not-found", []]));
  check("a reference link to another document is an access error", equal(summary(resolveReference(catalog("https://example.org/policy.pdf"), linkAt, undefined, {}, false)), ["access-error", []]));

  // REF-015, REF-016: the document links of the vendored metaschema, and the resolution of one.
  const found = documentLinkPatterns();
  const stepNames = (e: Expr) => (e.t === "path" ? e.steps.map((st) => st.name) : []);
  check("REF-015: the metaschema gives one document link pattern, on a leveraged authorization, with the type system-security-plan", equal(found.map((f) => [f.def.name, stepNames(f.argument), f.allowed]), [["system-security-plan", ["system-implementation", "leveraged-authorization", "link", "href"], "system-security-plan"]]));
  check("REF-015: the doc() call on import-ssp/@href gives no document link", equal(patternsOfTarget(found[0].def, "metadata/role|doc(import-ssp/@href)/metadata/role"), []));
  const leveraged = (links: unknown[], resources: unknown[] = []) => ({
    "system-security-plan": {
      uuid: "2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a30",
      metadata,
      "system-implementation": {
        "leveraged-authorizations": [{ uuid: "2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a31", title: "t", "party-uuid": "2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a32", "date-authorized": "2024-01-02", links }],
        components: [{ uuid: "2f6e5c2a-6b0e-4b8e-9a3e-1c7d0b5f4a33", type: "this-system", title: "t", description: "d", status: { state: "operational" }, links: [{ href: "https://example.org/policy.json", rel: "implements-policy" }] }],
      },
      "back-matter": { resources },
    },
  });
  const sspBytes = fs.readFileSync(path.join(CORPUS, "documents/valid/system-security-plan.json"));
  files["ssp.json"] = sspBytes;
  const leveragedAt = (i: number) => `$['system-security-plan']['system-implementation']['leveraged-authorizations'][0]['links'][${i}]`;
  const sspLink = { href: "https://example.org/l/ssp.json", rel: "system-security-plan" };
  const sspTable: ResolverTable = { "https://example.org/l/ssp.json": { input: "ssp.json" }, "https://example.org/l/catalog.json": { input: "catalog.json" }, "https://example.org/s/leveraged.json": { input: "ssp.json" } };
  check("REF-016.01: an absolute href", equal(summary(resolveDocumentLink(leveraged([sspLink]), leveragedAt(0), undefined, sspTable, false, read)), ["import", "https://example.org/l/ssp.json", ["https://example.org/l/ssp.json"]]));
  check("REF-015.02: a leveraged authorization links a catalog", equal(summary(resolveDocumentLink(leveraged([{ ...sspLink, href: "https://example.org/l/catalog.json" }]), leveragedAt(0), undefined, sspTable, false, read)), ["document-type-mismatch", ["https://example.org/l/catalog.json"]]));
  const mismatch = resolveDocumentLink(leveraged([{ ...sspLink, href: "https://example.org/l/catalog.json" }]), leveragedAt(0), undefined, sspTable, false, read);
  check("REF-015.02: the message names the allowed type", equal(mismatch.kind === "error" && mismatch.message.includes("system-security-plan"), true));
  const byResource = leveraged([{ href: "#11111111-1111-4111-8111-111111111111", rel: "system-security-plan" }], [{ uuid: "11111111-1111-4111-8111-111111111111", rlinks: [{ href: "leveraged.json" }] }]);
  check("REF-016.02: a fragment href", equal(summary(resolveDocumentLink(byResource, leveragedAt(0), "https://example.org/s/ssp.json", sspTable, false, read)), ["import", "https://example.org/s/leveraged.json", ["https://example.org/s/leveraged.json"]]));
  const notDocument = leveraged([sspLink, { href: "https://example.org/l/ssp.json", rel: "reference" }]);
  check("REF-016.03: a link of a leveraged authorization with another rel", equal(summary(resolveDocumentLink(notDocument, leveragedAt(1), undefined, sspTable, false, read)), ["access-error", []]));
  check("REF-016.04: a link of a component", equal(summary(resolveDocumentLink(notDocument, "$['system-security-plan']['system-implementation']['components'][0]['links'][0]", undefined, sspTable, false, read)), ["access-error", []]));
  check("REF-016.05: a relative base URI and a link that is not a document link", equal(summary(resolveDocumentLink(notDocument, leveragedAt(1), "p/ssp.json", sspTable, false, read)), ["reference-error", []]));
  check("REF-002: a relative base URI and a document link", equal(summary(resolveDocumentLink(notDocument, leveragedAt(0), "p/ssp.json", sspTable, false, read)), ["reference-error", []]));
  check("REF-003: a relative href with no base URI", equal(summary(resolveDocumentLink(leveraged([{ ...sspLink, href: "ssp.json" }]), leveragedAt(0), undefined, sspTable, false, read)), ["reference-error", []]));

  // A Normalized Path takes only the escapes of RFC 9535, Section 2.7.
  const throws = (path: string) => {
    try {
      pathSegments(path);
      return false;
    } catch {
      return true;
    }
  };
  check("pathSegments: the escapes of RFC 9535 decode", equal(pathSegments("$['a\\u000ab\\'c\\\\']"), ["a\nb'c\\"]));
  check("pathSegments: a malformed or unknown escape throws", equal(['a\\u00zzb', 'a\\u00Ab', 'a\\/b', 'a\\xb'].map((x) => throws(`$['${x}']`)), [true, true, true, true]));
  check("REF-008: a SHA-512 hash is an integrity error in the reference", equal(typeof hashFailure(Buffer.from("x"), [{ algorithm: "SHA-512", value: "00" }]), "string"));

  console.log(failed ? `\n${failed} FAILED` : "\nall reference-resolver cases pass");
  return failed ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href && process.argv.includes("--self-test")) {
  process.exit(selfTest());
}
