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
 * The document register of a corpus and the index that the contract store generates from it (STO-117 to STO-120).
 *
 * The register, `corpus/<release>/document-register.yaml`, is hand-written. It holds the use, the origin and, for a
 * faulty document, the fault of each document that a person writes, and the limits of the corpus. The index is one
 * `README.md` in each directory of `documents/` and `elements/`, generated from the register and `cases.json`.
 *
 * Every function here is pure: it takes text or in-memory data and touches no file. `scripts/check-corpus.ts` reads the
 * files, calls these functions as check 25, and writes or compares the rendered text.
 *
 * Terms:
 *
 * - A document is a file under `documents/` or `elements/` whose name is not `README.md`. Each path is relative to
 *   `corpus/<release>/`.
 * - A generated document is a document under `documents/invalid/constraints/`. `npm run corpus:cases` writes it, and
 *   it has no register entry.
 * - An invalid document is a document under `documents/invalid/`, or the `input` of a case with `expected-valid`
 *   `false`.
 * - A case uses a document as `input` when its `input` is the path, and through a resolver table when a value of its
 *   `resolver` has that `input`. A case that does both uses it as `input`.
 */
import YAML from "yaml";

/** The name of the register file in the directory of a release. */
export const REGISTER_FILE = "document-register.yaml";
/** The directory that `npm run corpus:cases` writes. A document under it is generated and has no register entry. */
export const GENERATED_DIRECTORY = "documents/invalid/constraints/";
/** The directories that hold the documents of a corpus. Each has an index, also when it holds no document. */
export const ROOT_DIRECTORIES = ["documents", "elements"];
/** The file name of the generated index of a directory. */
export const INDEX_FILE = "README.md";

/** Where a document comes from. `copy` is a byte-for-byte copy, and `extract` is a part of an upstream document. */
export type Origin = "copy" | "extract" | "written";
const ORIGINS: readonly string[] = ["copy", "extract", "written"];

/** The register entry of one document. Each text is trimmed and not empty. */
export interface RegisterEntry {
  /** What the document tests, and why it exists. */
  use: string;
  origin: Origin;
  /** For `extract` only: the upstream document, what was removed from it and why. */
  removed?: string;
  /** For an invalid document, the fault and why the other parts are valid. A document of `documents/resolution/` can state one too. */
  fault?: string;
}

/** One thing that the corpus does not cover. */
export interface Limit {
  limit: string;
  reason: string;
}

/** The parsed register. `documents` is keyed by the path of the document. */
export interface Register {
  limits: Limit[];
  documents: Map<string, RegisterEntry>;
}

/** The members of a case that the index reads. A `Case` of `scripts/check-corpus.ts` has them all. */
export interface IndexCase {
  id: string;
  input?: string;
  /** The resolver table. Only the `input` of each value is read. */
  resolver?: unknown;
  requirements: string[];
  "expected-valid"?: boolean;
  "expected-constraints"?: { id: string; location: string }[];
  source?: { repository: string; commit: string; path: string; sha256: string };
}

/** A file of the corpus that is a document, with its size in bytes. */
export interface DocumentFile {
  path: string;
  size: number;
}

const ENTRY_MEMBERS = ["use", "origin", "removed", "fault"];

const isMapping = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
/** Code-point order, the order of every list of the index. */
const byCodePoint = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Applies the rules of the register file, of `limits` and of the member types of each entry. A failure is one line that
 * starts with `document-register.yaml` or with the path of the document, as `scripts/check-corpus.ts` reports it.
 *
 * The result has a `register` only when there is no failure. When the file does not parse, or its root has another
 * shape than a mapping with `limits` and `documents` and no other member, there is one failure and no other check runs.
 * A duplicate key at any level is a parse failure.
 */
export function parseRegister(text: string): { register?: Register; failures: string[] } {
  let root: unknown;
  try {
    root = YAML.parse(text);
  } catch (error) {
    return { failures: [`${REGISTER_FILE}: ${(error as Error).message}`] };
  }
  if (!isMapping(root)) return { failures: [`${REGISTER_FILE}: the root is not a mapping`] };
  const rootProblems = [
    ...["limits", "documents"].filter((member) => !(member in root)).map((member) => `${REGISTER_FILE}: the member ${member} is missing`),
    ...Object.keys(root)
      .filter((member) => member !== "limits" && member !== "documents")
      .map((member) => `${REGISTER_FILE}: the member ${member} is not allowed`),
  ];
  if (rootProblems.length > 0) return { failures: rootProblems };

  const failures: string[] = [];
  const limits: Limit[] = [];
  if (!Array.isArray(root.limits)) failures.push(`${REGISTER_FILE}: limits is not a list`);
  else
    root.limits.forEach((item: unknown, position) => {
      const where = `${REGISTER_FILE}: limits item ${position + 1}`;
      if (!isMapping(item)) return failures.push(`${where} is not a mapping`);
      const extra = Object.keys(item).filter((member) => member !== "limit" && member !== "reason");
      for (const member of extra) failures.push(`${where} has the member ${member}, which is not allowed`);
      for (const member of ["limit", "reason"]) if (!isText(item[member])) failures.push(`${where} has no text in ${member}`);
      if (extra.length === 0 && isText(item.limit) && isText(item.reason)) limits.push({ limit: item.limit.trim(), reason: item.reason.trim() });
    });

  const documents = new Map<string, RegisterEntry>();
  if (!isMapping(root.documents)) failures.push(`${REGISTER_FILE}: documents is not a mapping`);
  else
    for (const [path, entry] of Object.entries(root.documents)) {
      const problems = entryProblems(entry);
      for (const problem of problems) failures.push(`${path}: ${problem}`);
      if (problems.length === 0) {
        const e = entry as Record<string, string>;
        documents.set(path, {
          use: e.use.trim(),
          origin: e.origin as Origin,
          ...(e.removed === undefined ? {} : { removed: e.removed.trim() }),
          ...(e.fault === undefined ? {} : { fault: e.fault.trim() }),
        });
      }
    }
  return failures.length > 0 ? { failures } : { register: { limits, documents }, failures };
}

/** The problems of the member types of one entry: a missing or empty text, a bad origin, a member that is not allowed. */
function entryProblems(entry: unknown): string[] {
  if (!isMapping(entry)) return ["the entry is not a mapping"];
  const problems = Object.keys(entry)
    .filter((member) => !ENTRY_MEMBERS.includes(member))
    .map((member) => `the member ${member} is not allowed`);
  if (!isText(entry.use)) problems.push("use is missing or has no text");
  if (typeof entry.origin !== "string" || !ORIGINS.includes(entry.origin)) problems.push(`origin ${JSON.stringify(entry.origin)} is not copy, extract or written`);
  for (const member of ["removed", "fault"]) if (member in entry && !isText(entry[member])) problems.push(`${member} has no text`);
  return problems;
}

/** The files that a case uses as `input`, and the files that only its resolver table names. */
function tableInputs(resolver: unknown): string[] {
  if (!isMapping(resolver)) return [];
  return Object.values(resolver).flatMap((entry) => (isMapping(entry) && typeof entry.input === "string" ? [entry.input] : []));
}

/** True when a file with this name is a document. The generated index of a directory is not (STO-117). */
export const isDocumentName = (name: string): boolean => name !== INDEX_FILE;

/** True when `path` is a generated document. */
export const isGenerated = (path: string): boolean => path.startsWith(GENERATED_DIRECTORY);

/**
 * Applies STO-117 and STO-118 to a parsed register. `documents` holds the path of each document of the corpus, with the
 * generated ones. Each failure starts with the path that it names.
 *
 * - A document that is not generated and has no entry fails, and so does an entry of a path that is not in `documents`
 *   or that is generated (STO-117).
 * - An entry has the origin `copy` when, and only when, its document is the `input` of a case with `source`.
 * - An `extract` entry states `removed`, and an entry of another origin does not.
 * - An invalid document states a `fault`. A document under `documents/valid/` that is not invalid does not. A document
 *   elsewhere can state one (STO-118).
 */
export function checkRegister(register: Register, documents: string[], cases: IndexCase[]): string[] {
  const failures: string[] = [];
  const present = new Set(documents);
  for (const path of documents) {
    if (!isGenerated(path) && !register.documents.has(path)) failures.push(`${path}: the document has no entry in ${REGISTER_FILE} (STO-117)`);
  }
  const withSource = new Set(cases.filter((c) => c.source !== undefined && c.input !== undefined).map((c) => c.input));
  const expectedInvalid = new Set(cases.filter((c) => c["expected-valid"] === false && c.input !== undefined).map((c) => c.input));
  for (const [path, entry] of register.documents) {
    if (isGenerated(path)) {
      failures.push(`${path}: the document is generated by npm run corpus:cases and has no entry (STO-117)`);
      continue;
    }
    if (!present.has(path)) {
      failures.push(`${path}: the entry names no document of the corpus (STO-117)`);
      continue;
    }
    const isCopy = withSource.has(path);
    if (entry.origin === "copy" && !isCopy) failures.push(`${path}: the origin is copy, and no case with this input has source (STO-118)`);
    if (entry.origin !== "copy" && isCopy) failures.push(`${path}: a case with this input has source, so the origin must be copy (STO-118)`);
    if (entry.origin === "extract" && entry.removed === undefined) failures.push(`${path}: the origin is extract, and the entry does not state what was removed (STO-118)`);
    if (entry.origin !== "extract" && entry.removed !== undefined) failures.push(`${path}: removed is allowed only for the origin extract (STO-118)`);
    const invalid = path.startsWith("documents/invalid/") || expectedInvalid.has(path);
    if (invalid && entry.fault === undefined) failures.push(`${path}: the document is invalid, and the entry does not state its fault (STO-118)`);
    if (!invalid && path.startsWith("documents/valid/") && entry.fault !== undefined) failures.push(`${path}: the document is valid, and the entry states a fault (STO-118)`);
  }
  return failures;
}

/** The cases that use `path`, in code-point order of `id`. `resolverOnly` is true for a case that names it only in a resolver table. */
function casesOf(path: string, cases: IndexCase[]): { id: string; resolverOnly: boolean; requirements: string[] }[] {
  return cases
    .flatMap((c) => {
      if (c.input === path) return [{ id: c.id, resolverOnly: false, requirements: c.requirements }];
      return tableInputs(c.resolver).includes(path) ? [{ id: c.id, resolverOnly: true, requirements: c.requirements }] : [];
    })
    .sort((a, b) => byCodePoint(a.id, b.id));
}

/** One sentence for each distinct `source` of the cases that have `path` as `input`. */
function copySentences(path: string, cases: IndexCase[]): string {
  const seen = new Set<string>();
  const sentences: string[] = [];
  for (const c of cases) {
    if (c.input !== path || c.source === undefined) continue;
    const { repository, commit, path: upstream, sha256 } = c.source;
    const sentence = `A copy of \`${upstream}\` in ${repository} at commit \`${commit}\`. The SHA-256 of the file is \`${sha256}\`.`;
    if (!seen.has(sentence)) {
      seen.add(sentence);
      sentences.push(sentence);
    }
  }
  return sentences.length > 0 ? sentences.join(" ") : "A copy of an upstream document.";
}

/** The text of the section of one document, with the heading of its file name. */
function renderDocument(path: string, name: string, register: Register, cases: IndexCase[]): string {
  const lines = [`## \`${name}\``, ""];
  const entry = register.documents.get(path);
  const used = casesOf(path, cases);
  if (isGenerated(path)) {
    lines.push("**Use.** The document conforms to the schema and fails the constraint manifest entries that its fault lists.", "");
    lines.push("**Origin.** Written by `npm run corpus:cases` for the manifest entry in its file name.", "");
    // The fault comes from the first case, in `id` order, that lists expected constraints.
    const faulty = cases
      .filter((c) => c.input === path && c["expected-constraints"] !== undefined)
      .sort((a, b) => byCodePoint(a.id, b.id))[0];
    if (faulty !== undefined) {
      lines.push("**Fault.**", "");
      (faulty["expected-constraints"] ?? []).forEach((item, position) => lines.push(`${position + 1}. \`${item.id}\` at \`${item.location}\``));
      lines.push("");
    }
  } else if (entry !== undefined) {
    lines.push(`**Use.** ${entry.use}`, "");
    const origin =
      entry.origin === "copy"
        ? copySentences(path, cases)
        : entry.origin === "extract"
          ? `An extract of an upstream document. ${entry.removed ?? ""}`.trim()
          : "Written for the corpus.";
    lines.push(`**Origin.** ${origin}`, "");
    if (entry.fault !== undefined) lines.push(`**Fault.** ${entry.fault}`, "");
  }
  if (used.length > 0) {
    lines.push(`**Cases.** ${used.map((c) => `\`${c.id}\`${c.resolverOnly ? " (resolver)" : ""}`).join(", ")}`, "");
    const requirements = [...new Set(used.flatMap((c) => c.requirements))].sort(byCodePoint);
    if (requirements.length > 0) lines.push(`**Requirements.** ${requirements.map((id) => `\`${id}\``).join(", ")}`, "");
  }
  return lines.join("\n");
}

/** The numbered list of the limits section: the generated size item, then each limit of the register with its reason. */
function renderLimits(register: Register, documents: DocumentFile[]): string {
  const items: string[] = [];
  const largest = [...documents].sort((a, b) => b.size - a.size || byCodePoint(a.path, b.path))[0];
  if (largest !== undefined) items.push(`The largest document is \`${largest.path}\`, with ${largest.size} bytes.`);
  for (const { limit, reason } of register.limits) items.push(`${limit}\n\n   **Reason.** ${reason}`);
  return ["## Limits of the corpus", "", ...items.map((item, position) => `${position + 1}. ${item}`), ""].join("\n");
}

/**
 * The text of each `README.md` of the index, by its path relative to `corpus/<release>/` (STO-119, STO-120). There is one
 * file for `documents/`, one for `elements/` and one for each directory that holds a document, with its ancestors.
 *
 * `documents` lists every document with its size in bytes, the generated ones too. The register text goes into the
 * Markdown as it is. The register is a file of this repository that code owners review, so the text is trusted.
 * Each file ends with one line feed. The result does not depend on the order of `documents` or `cases`.
 */
export function renderIndex(register: Register, documents: DocumentFile[], cases: IndexCase[]): Map<string, string> {
  const directories = new Set<string>(ROOT_DIRECTORIES);
  for (const { path } of documents) {
    const parts = path.split("/").slice(0, -1);
    for (let n = 1; n <= parts.length; n++) directories.add(parts.slice(0, n).join("/"));
  }
  const out = new Map<string, string>();
  for (const directory of [...directories].sort(byCodePoint)) {
    const here = documents.filter(({ path }) => path.slice(0, path.lastIndexOf("/")) === directory).sort((a, b) => byCodePoint(a.path, b.path));
    const children = [...directories].filter((other) => other.slice(0, other.lastIndexOf("/")) === directory && other.includes("/")).sort(byCodePoint);
    const isDocuments = directory === "documents";
    const depth = directory.split("/").length - 1;
    const lines = [
      `# Documents in \`${directory}/\``,
      "",
      "<!-- Generated by `npm run corpus:write` from document-register.yaml and cases.json. -->",
      "<!-- Do not edit. -->",
      "",
    ];
    if (isDocuments) lines.push("This file states the limits of the corpus and links the index of each directory.", "");
    else if (directory === "elements") lines.push("This file describes each document in this directory.", "");
    else lines.push(`This file describes each document in this directory. [The corpus index](${"../".repeat(depth)}README.md) states the limits of the corpus.`, "");
    if (children.length > 0 || isDocuments) {
      lines.push("## Directories", "");
      for (const child of children) lines.push(`- [\`${child.slice(directory.length + 1)}/\`](${child.slice(directory.length + 1)}/${INDEX_FILE})`);
      if (isDocuments) lines.push(`- [\`elements/\`](../elements/${INDEX_FILE})`);
      lines.push("");
    }
    if (isDocuments) lines.push(renderLimits(register, documents));
    for (const { path } of here) lines.push(renderDocument(path, path.slice(directory.length + 1), register, cases));
    out.set(`${directory}/${INDEX_FILE}`, `${lines.join("\n").replace(/\n+$/, "")}\n`);
  }
  return out;
}

/**
 * The failures of the committed index (STO-119): one for each rendered file that `committed` does not have or that
 * differs from the rendered text. `committed` returns the text of a file by its path relative to `corpus/<release>/`, or
 * undefined when the file does not exist. Each failure starts with the path of the file.
 */
export function indexFailures(rendered: Map<string, string>, committed: (file: string) => string | undefined): string[] {
  const failures: string[] = [];
  for (const [file, text] of [...rendered].sort(([a], [b]) => byCodePoint(a, b))) {
    const actual = committed(file);
    if (actual === undefined) failures.push(`${file}: the index file does not exist. Run \`npm run corpus:write\`. (STO-119)`);
    else if (actual !== text) failures.push(`${file}: the file differs from the generated index. Run \`npm run corpus:write\`. (STO-119)`);
  }
  return failures;
}
